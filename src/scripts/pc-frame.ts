type FrameActions = {
  title: string;
  setTitle: (title: string) => void;
  openPanel: (link: HTMLAnchorElement, url: URL) => void;
  returnToMenu: () => void;
  openIndex: () => void;
  turnPage: (cue?: string) => void;
  syncControls: () => void;
};

export function mountFrame(
  frame: HTMLIFrameElement,
  url: URL,
  actions: FrameActions,
) {
  const lifetime = new AbortController();
  let pageEvents: AbortController | undefined;

  function syncTheme() {
    const page = frame.contentDocument?.documentElement;
    if (page)
      page.dataset.theme = document.documentElement.dataset.theme ?? 'light';
  }

  const theme = new MutationObserver(syncTheme);
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  frame.title = actions.title;

  frame.addEventListener(
    'pc:content-ready',
    () => {
      pageEvents?.abort();
      const page = frame.contentDocument;
      if (!page) return;
      pageEvents = new AbortController();
      const { signal } = pageEvents;
      syncTheme();
      const title = page.querySelector('main h1')?.textContent?.trim();
      actions.setTitle(title || actions.title);
      actions.syncControls();
      page.defaultView?.addEventListener('hashchange', actions.syncControls, {
        signal,
      });

      page.addEventListener(
        'keydown',
        (event) => {
          if (event.defaultPrevented || event.isComposing) return;
          const key = event.key.toLowerCase();
          if ((event.metaKey || event.ctrlKey) && key === 'k') {
            event.preventDefault();
            actions.openIndex();
            return;
          }
          const editing = (event.target as Element | null)?.closest?.(
            'input, textarea, select, [contenteditable]',
          );
          if (
            key === 'escape' ||
            (key === 'b' &&
              !editing &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.altKey)
          ) {
            event.preventDefault();
            actions.returnToMenu();
          }
        },
        { signal },
      );

      page.addEventListener(
        'click',
        (event) => {
          const link = (
            event.target as Element | null
          )?.closest?.<HTMLAnchorElement>('a[href]');
          if (!link || event.defaultPrevented) return;
          const target = new URL(link.href);
          if (
            event.button === 0 &&
            !event.metaKey &&
            !event.ctrlKey &&
            !event.shiftKey &&
            !event.altKey &&
            !link.hasAttribute('download') &&
            (!link.target || link.target === '_self') &&
            link.hasAttribute('data-pc-app') &&
            target.origin === url.origin
          ) {
            event.preventDefault();
            actions.openPanel(link, target);
            return;
          }
          if (
            /^https?:$/.test(target.protocol) &&
            target.origin !== url.origin
          ) {
            link.target = '_blank';
            link.relList.add('noopener', 'noreferrer');
          }
          actions.turnPage(link.dataset.soundCue);
        },
        { signal },
      );
    },
    { signal: lifetime.signal },
  );
  // A restored fragment can change the visible controls after the initial render.
  frame.addEventListener('load', actions.syncControls, {
    signal: lifetime.signal,
  });
  frame.src = url.href;

  function choice() {
    const link = frame.contentDocument?.querySelector<HTMLAnchorElement>(
      'a[data-pc-choice][data-selected]',
    );
    return link?.getClientRects().length && !link.closest('[inert]')
      ? link
      : undefined;
  }

  return {
    get url() {
      const current = frame.contentDocument?.URL;
      return current && current !== 'about:blank' ? new URL(current) : url;
    },
    get canOpen() {
      return Boolean(choice());
    },
    activate() {
      choice()?.click();
    },
    move(direction: string) {
      const page = frame.contentDocument;
      if (!page) return;
      const move = new CustomEvent('pc:move', {
        detail: direction,
        cancelable: true,
      });
      if (choice()) frame.focus({ preventScroll: true });
      if (!page.dispatchEvent(move)) return;
      if (direction === 'up' || direction === 'down')
        page.scrollingElement?.scrollBy(0, direction === 'up' ? -120 : 120);
    },
    back() {
      const page = frame.contentDocument;
      const shelf = page?.querySelector<HTMLAnchorElement>(
        ':target [data-shelf-return]',
      );
      if (shelf && page) {
        // In WebKit the iframe element can still be active while its document
        // has lost focus to the cabinet's B button.
        page.defaultView?.focus();
        actions.turnPage(shelf.dataset.soundCue);
        page.location.replace(shelf.href);
        return true;
      }
      if (
        page?.location.hash !== '#resume' ||
        !page.querySelector('[data-profile-sheet]')
      )
        return false;
      actions.turnPage();
      page.location.hash = 'intro';
      return true;
    },
    dispose() {
      lifetime.abort();
      pageEvents?.abort();
      theme.disconnect();
    },
  };
}
