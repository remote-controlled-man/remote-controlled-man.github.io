import { readerPath } from '../data/reader-routes';
import { mountReadingHud } from './reading-hud';
import {
  captureReadingPosition,
  restoreReadingPosition,
} from './reading-position';

const readingDeadlineMs = 6_000;

export function isReaderPage(url: URL) {
  return url.origin === location.origin && readerPath.test(url.pathname);
}

function readDocument(html: string, url: URL) {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const content = document.querySelector<HTMLElement>('[data-reader-app]');
  const toolbar = content?.querySelector<HTMLElement>('[data-reader-library]');
  const { readerDirectory, readerTitle, readerLibrary } =
    toolbar?.dataset ?? {};
  if (
    !content?.querySelector('a[data-reader-direct]') ||
    !readerDirectory ||
    !readerTitle ||
    !readerLibrary
  )
    return;

  try {
    const directory = new URL(readerDirectory, url);
    if (isReaderPage(directory))
      return { content, directory, title: readerTitle, library: readerLibrary };
  } catch {
    // An unusable document is treated like any other failed load.
  }
}

function carriedReaderPage(path: string) {
  if (document.documentElement.dataset.languageChange !== 'in') return;
  try {
    const payload = sessionStorage.getItem('rcm-language-panel');
    sessionStorage.removeItem('rcm-language-panel');
    if (!payload) return;
    const saved = JSON.parse(payload);
    if (saved.path === path && typeof saved.html === 'string')
      return saved.html;
  } catch {
    // A missing or inaccessible handoff can be fetched as usual.
  }
}

export function mountReader(
  host: HTMLElement,
  initial: URL,
  setTitle: (title: string, library: string) => void,
  sound: (cue: string) => void,
  syncControls: () => void,
  restoration?: { spot: string | null; scrollTop?: number },
) {
  const viewport = host.querySelector<HTMLElement>('[data-reader-viewport]')!;
  const status = host.querySelector<HTMLElement>('[data-reader-status]')!;
  const fallback = host.querySelector<HTMLAnchorElement>(
    '[data-reader-fallback]',
  )!;
  const pageKey = (url: URL) => url.pathname + url.search;
  const pages = new Map<string, NonNullable<ReturnType<typeof readDocument>>>();
  const positions = new Map<string, number>();
  // A full article and a note in the same feed can link to the same URL.
  const history: { url: URL; noteId?: string }[] = [];
  let pending:
    | { controller: AbortController; opener?: HTMLAnchorElement; url: URL }
    | undefined;
  let current: URL | undefined;
  let directory: URL | undefined;
  let hud: ReturnType<typeof mountReadingHud>;

  const rowSelector = '.reader-directory a[href]';
  let selected: HTMLAnchorElement | undefined;

  function setPending(request?: typeof pending) {
    pending = request;
    if (request) viewport.setAttribute('aria-busy', 'true');
    else viewport.removeAttribute('aria-busy');

    // The previous toolbar remains clickable while the next page is loading.
    const link = viewport.querySelector<HTMLAnchorElement>(
      '[data-reader-direct]',
    );
    const target = request?.url ?? current;
    if (link && target) {
      link.href = target.href;
      link.hidden = false;
    }
  }

  function cancelPending(focus?: HTMLAnchorElement) {
    pending?.controller.abort();
    setPending();
    status.hidden = true;
    focus?.focus({ preventScroll: true });
  }

  function select(row?: HTMLAnchorElement) {
    if (selected === row) return;
    selected?.removeAttribute('data-selected');
    selected = row;
    selected?.setAttribute('data-selected', '');
    syncControls();
  }
  viewport.addEventListener('focusin', (event) => {
    select(
      (event.target as Element).closest<HTMLAnchorElement>(rowSelector) ??
        undefined,
    );
  });
  viewport.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const row = (event.target as Element).closest<HTMLAnchorElement>(
      rowSelector,
    );
    if (row) select(row);
  });
  viewport.addEventListener(
    'scroll',
    () => {
      if (!selected) return;
      const row = selected.getBoundingClientRect();
      const bounds = viewport.getBoundingClientRect();
      if (row.bottom <= bounds.top || row.top >= bounds.bottom) select();
    },
    { passive: true },
  );

  function move(direction: string) {
    const step = direction === 'left' || direction === 'up' ? -1 : 1;
    if (direction === 'left' || direction === 'right') {
      const filters = [
        ...viewport.querySelectorAll<HTMLAnchorElement>('[data-reader-filter]'),
      ];
      // Keep moving from the last choice even while the old list is visible.
      const index = pending?.opener?.hasAttribute('data-reader-filter')
        ? filters.indexOf(pending.opener)
        : filters.findIndex((item) => item.hasAttribute('aria-current'));
      if (index >= 0) filters[index + step]?.click();
      return;
    }
    const rows = [
      ...viewport.querySelectorAll<HTMLAnchorElement>(rowSelector),
    ].filter((row) => row.getClientRects().length > 0);
    if (!rows.length) {
      viewport.scrollBy(0, step * 120);
      return;
    }
    let index = step > 0 ? 0 : rows.length - 1;
    if (selected) index = rows.indexOf(selected) + step;
    const next = rows[index];
    if (!next) return;
    select(next);
    next.focus({ preventScroll: true });
    (next.closest('[data-note-document]') ?? next).scrollIntoView({
      block: 'nearest',
    });
    sound('select');
  }

  async function show(
    url: URL,
    direction:
      'initial' | 'forward' | 'back' | 'directory' | 'filter' = 'initial',
    opener?: HTMLAnchorElement,
  ) {
    if (current) positions.set(current.href, viewport.scrollTop);
    pending?.controller.abort();
    const controller = new AbortController();
    const request = { controller, opener, url };
    setPending(request);
    const key = pageKey(url);
    const initialPosition = direction === 'initial' && restoration;
    status.hidden = false;
    status.textContent = host.dataset.loading!;
    fallback.hidden = true;
    const showFailure = () => {
      if (pending !== request) return;
      status.textContent = host.dataset.unavailable!;
      fallback.href = url.href;
      fallback.hidden = false;
    };
    const deadline = window.setTimeout(() => {
      showFailure();
      controller.abort();
    }, readingDeadlineMs);
    try {
      let source = pages.get(key);
      if (!source) {
        const carriedHtml = initialPosition
          ? carriedReaderPage(key)
          : undefined;
        source = carriedHtml ? readDocument(carriedHtml, url) : undefined;
        if (!source) {
          const response = await fetch(key, {
            signal: controller.signal,
            redirect: 'error',
          });
          if (!response.ok) throw new Error('Reading page failed to load');
          source = readDocument(await response.text(), url);
        }
        if (!source) throw new Error('Reading page is unavailable');
        pages.set(key, source);
      }
      if (controller.signal.aborted) return;
      const page = document.importNode(source.content, true);
      page.toggleAttribute(
        'data-reader-paint',
        !initialPosition && direction !== 'filter',
      );
      const heading = page.querySelector<HTMLElement>(
        '.reader-paper h1, .reader-heading h1',
      );
      const previous = current;
      const back = page.querySelector<HTMLAnchorElement>('[data-reader-back]');
      const returning = direction === 'back' ? history.pop() : undefined;
      if (direction === 'forward' && previous && previous.href !== url.href)
        history.push({
          url: previous,
          noteId: opener?.closest('[data-note-document]')?.id,
        });
      if (direction === 'directory' || direction === 'filter')
        history.length = 0;
      // After popping a related project, the parent is still the filtered list.
      const parent = history.at(-1)?.url;
      if (back && parent) {
        const origin = pages.get(pageKey(parent));
        if (
          origin?.library === source.library &&
          origin.directory.pathname === parent.pathname
        )
          back.href = parent.href;
      }
      hud?.dispose();
      select();
      viewport.replaceChildren(page);
      viewport.scrollTop =
        direction === 'filter' ? 0 : (positions.get(url.href) ?? 0);
      current = url;
      directory = source.directory;
      hud = mountReadingHud(page, url, viewport);
      if (initialPosition) {
        if (initialPosition.spot)
          restoreReadingPosition(page, initialPosition.spot, viewport);
        else if (typeof initialPosition.scrollTop === 'number')
          viewport.scrollTop = initialPosition.scrollTop;
      }
      if (url.hash && !viewport.scrollTop) {
        const note = [...page.querySelectorAll('[data-note-document]')].find(
          (item) => '#' + item.id === url.hash,
        );
        note?.scrollIntoView({ block: 'start' });
      }
      setTitle(source.title, source.library);
      if (direction !== 'initial' && host.closest('[data-active]')) {
        const row = [
          ...page.querySelectorAll<HTMLAnchorElement>(rowSelector),
        ].find(
          (link) =>
            link.href === previous?.href &&
            link.closest('[data-note-document]')?.id === returning?.noteId,
        );
        let focus = heading;
        if (direction === 'filter')
          focus = page.querySelector('[data-reader-filter][aria-current]');
        if (direction === 'back' || direction === 'directory')
          focus = row ?? heading;
        if (focus === heading) heading?.setAttribute('tabindex', '-1');
        focus?.focus({ preventScroll: true });
        if (row && focus === row) row.scrollIntoView({ block: 'nearest' });
      }
      status.hidden = true;
    } catch {
      if (!controller.signal.aborted) showFailure();
    } finally {
      window.clearTimeout(deadline);
      if (pending === request) setPending();
    }
  }

  host.addEventListener('click', (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      'a[href]',
    );
    if (
      !link ||
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const url = new URL(link.href);
    if (link.matches('[data-reader-direct], [data-reader-fallback]')) return;
    if (link.target === '_blank') return;
    if (isReaderPage(url)) {
      event.preventDefault();
      if (pending?.url.href === url.href) return;
      if (link.hasAttribute('data-reader-filter')) {
        if (link.hasAttribute('aria-current')) {
          if (pending) cancelPending(link);
        } else {
          sound('select');
          void show(url, 'filter', link);
        }
        return;
      }
      sound('page');
      const direction = link.hasAttribute('data-reader-back')
        ? history.at(-1)?.url.href === url.href
          ? 'back'
          : 'directory'
        : 'forward';
      void show(url, direction, link);
    } else if (
      /^https?:$/.test(url.protocol) &&
      url.origin !== location.origin
    ) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      sound('page');
    }
  });
  void show(initial);

  return {
    move,
    get canOpen() {
      return Boolean(selected);
    },
    activate() {
      selected?.click();
    },
    get url() {
      return pending?.url ?? current ?? initial;
    },
    get position() {
      // A new destination must never inherit the outgoing page's scroll offset.
      if (pending)
        return !current && restoration ? restoration : { spot: null };
      return {
        spot: captureReadingPosition(viewport, viewport) ?? null,
        scrollTop: viewport.scrollTop,
      };
    },
    back(toDirectory = true) {
      if (hud?.closeChapters()) return true;
      if (pending && current) {
        cancelPending(pending.opener);
        return true;
      }
      const previous = history.at(-1)?.url;
      if (previous) {
        void show(previous, 'back');
        return true;
      }
      if (
        toDirectory &&
        current &&
        directory &&
        current.href !== directory.href
      ) {
        void show(directory, 'directory');
        return true;
      }
      return false;
    },
    dispose() {
      pending?.controller.abort();
      hud?.dispose();
    },
  };
}
