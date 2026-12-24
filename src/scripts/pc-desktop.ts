import { blogPaths } from '../data/reader-routes';
import { signalFragment } from '../data/terminal';
import { mountCharacter } from './arcade-character';
import { mountFrame } from './pc-frame';
import {
  linkToTranslatedPanel,
  panelFromLocation,
  relativePanelRoute,
  type PanelState,
} from './pc-navigation';
import { isReaderPage, mountReader } from './pc-reader';
import { mountSignal } from './pc-signal';

type ReaderRestoration = {
  spot: string | null;
  scrollTop?: number;
};
type Panel = {
  node: HTMLElement;
  url: URL;
  signal?: ReturnType<typeof mountSignal>;
  reader?: ReturnType<typeof mountReader>;
  frame?: ReturnType<typeof mountFrame>;
  dispose?: () => void;
};

export function mountDesktop(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-arcade-stage]')!;
  const stops = [
    ...stage.querySelectorAll<HTMLAnchorElement>('[data-pc-shortcut]'),
  ];
  const workspace = root.querySelector<HTMLElement>('[data-pc-workspace]')!;
  const panels = root.querySelector<HTMLElement>('[data-pc-windows]')!;
  const transitionTemplate = root.querySelector<HTMLTemplateElement>(
    '[data-stage-transition]',
  )!;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let transition: HTMLElement | undefined;
  const template = root.querySelector<HTMLTemplateElement>(
    '[data-pc-window-template]',
  )!;
  const back = root.querySelector<HTMLButtonElement>(
    '[data-pc-action="back"]',
  )!;
  const launch = root.querySelector<HTMLButtonElement>(
    '[data-pc-action="open"]',
  )!;
  const launchLabel = launch.querySelector<HTMLElement>(
    '[data-pc-open-label]',
  )!;
  const index = root.querySelector<HTMLDialogElement>('[data-pc-start-menu]')!;
  const indexButton = root.querySelector<HTMLButtonElement>(
    '[data-terminal-index]',
  )!;
  const language = root.querySelector<HTMLAnchorElement>('.language-link')!;
  const home = new URL('./', location.href);
  const profile = stage.querySelector<HTMLAnchorElement>(
    '[data-arcade-character]',
  )!;
  const character = profile.closest<HTMLElement>('[data-character-station]')!;
  const firstStop =
    stops.find((stop) => stop.hasAttribute('data-selected')) ?? stops[0];
  let selected = firstStop;
  let panel: Panel | undefined;
  let suspended: { panel: Panel; focus?: HTMLAnchorElement } | undefined;
  let profileGreeting: number | undefined;
  let panelSave: number | undefined;

  function sound(cue: string) {
    document.dispatchEvent(new CustomEvent('terminal:sound', { detail: cue }));
  }

  function wipeTo(title: string, returning = false) {
    transition?.remove();
    if (!motion.matches) return;
    const layer = transitionTemplate.content.firstElementChild!.cloneNode(
      true,
    ) as HTMLElement;
    layer.querySelector('.arcade-transition-caption')!.textContent = title;
    layer.toggleAttribute('data-returning', returning);
    layer.addEventListener('animationend', (event) => {
      if (event.target === layer) layer.remove();
    });
    layer.addEventListener('animationcancel', (event) => {
      if (event.target === layer) layer.remove();
    });
    workspace.append(layer);
    transition = layer;
  }

  function syncControls() {
    const action = panel?.signal
      ? launch.dataset.rotate!
      : launch.dataset.open!;
    launchLabel.textContent = action;
    launch.disabled = Boolean(
      panel && !panel.signal && !panel.reader?.canOpen && !panel.frame?.canOpen,
    );
    back.disabled = !panel && !index.open && profileGreeting === undefined;
  }

  function cancelProfileGreeting() {
    if (profileGreeting === undefined) return;
    window.clearTimeout(profileGreeting);
    profileGreeting = undefined;
    delete character.dataset.reaction;
    syncControls();
  }

  function select(stop: HTMLAnchorElement) {
    if (stop === selected) return;
    cancelProfileGreeting();
    selected.removeAttribute('data-selected');
    selected = stop;
    selected.setAttribute('data-selected', '');
  }

  function disposePanel(app: Panel) {
    app.dispose?.();
    app.node.remove();
  }

  function clearPanelState() {
    window.clearTimeout(panelSave);
    const clearSignal = panel?.signal && location.hash === signalFragment;
    if (clearSignal || history.state?.arcadeReader) {
      const url = new URL(location.href);
      if (clearSignal) url.hash = '';
      const state = { ...history.state };
      delete state.arcadeReader;
      history.replaceState(state, '', url.href);
    }
  }

  function dismissPanel() {
    if (panel) {
      clearPanelState();
      disposePanel(panel);
    }
    if (suspended) disposePanel(suspended.panel);
    suspended = undefined;
    panel = undefined;
    stage.inert = false;
    syncControls();
  }

  function goBack() {
    if (profileGreeting !== undefined) {
      cancelProfileGreeting();
      profile.focus({ preventScroll: true });
      return;
    }
    if (index.open) {
      index.close();
      return;
    }
    if (!panel) return;
    if (panel.frame?.back()) return;
    if (panel.reader?.back(!suspended)) {
      sound('page');
      return;
    }
    const parent = suspended;
    suspended = undefined;
    if (parent) {
      clearPanelState();
      disposePanel(panel);
      panel = parent.panel;
      panel.node.hidden = false;
      panel.node.inert = false;
      const focus = parent.focus?.isConnected ? parent.focus : panel.node;
      focus.focus({ preventScroll: true });
      syncControls();
    } else {
      dismissPanel();
      selected.focus({ preventScroll: true });
    }
    wipeTo(
      parent?.panel.node.getAttribute('aria-label') ??
        transitionTemplate.dataset.stageSelect!,
      true,
    );
    sound('stage-back');
  }

  function move(direction: string) {
    if (panel?.signal) {
      panel.signal.move(direction);
      return;
    }
    if (panel) {
      if (panel.frame) panel.frame.move(direction);
      else panel.reader?.move(direction);
      return;
    }
    if (index.open) return;
    const from = selected.getBoundingClientRect();
    const horizontal = direction === 'left' || direction === 'right';
    const sign = direction === 'left' || direction === 'up' ? -1 : 1;
    let next = selected;
    let best = Infinity;
    for (const stop of stops) {
      const rect = stop.getBoundingClientRect();
      const dx = rect.left + rect.width / 2 - from.left - from.width / 2;
      const dy = rect.top + rect.height / 2 - from.top - from.height / 2;
      const along = sign * (horizontal ? dx : dy);
      const across = Math.abs(horizontal ? dy : dx);
      const score = along + across * 3;
      if (along > 8 && score < best) {
        next = stop;
        best = score;
      }
    }
    if (next === selected) return;
    next.focus();
    sound('select');
  }

  function open(
    link: HTMLAnchorElement,
    url = new URL(link.href),
    {
      restoration,
      suspend,
    }: {
      restoration?: ReaderRestoration;
      suspend?: { focus?: HTMLAnchorElement };
    } = {},
  ) {
    const id = link.dataset.pcApp!;
    if (url.origin !== location.origin) return;
    cancelProfileGreeting();
    if (suspend && panel) {
      panel.node.hidden = true;
      panel.node.inert = true;
      suspended = { panel, focus: suspend.focus };
    } else {
      dismissPanel();
    }
    const node = template.content.firstElementChild!.cloneNode(
      true,
    ) as HTMLElement;
    const title = link.dataset.pcName!;
    const heading = node.querySelector<HTMLElement>('[data-pc-window-name]')!;
    const frame = node.querySelector<HTMLIFrameElement>('iframe')!;
    const reader = node.querySelector<HTMLElement>('[data-pc-reader]')!;
    const signal = node.querySelector<HTMLElement>('[data-pc-signal]')!;
    const app: Panel = { node, url };
    panel = app;
    node.dataset.appId = id;
    node.setAttribute('aria-label', title);
    node.setAttribute('data-active', '');
    heading.textContent = title;
    node
      .querySelector('.desk-icon')!
      .setAttribute('data-app', link.dataset.pcIcon!);
    node.querySelector('[data-pc-close]')!.addEventListener('click', goBack);
    stage.inert = true;

    // Remove or configure the iframe before connecting it to avoid an about:blank load.
    if (id === 'signal') {
      frame.remove();
      reader.remove();
      panels.append(node);
      app.signal = mountSignal(signal, sound);
      app.dispose = app.signal.dispose;
    } else if (isReaderPage(url)) {
      signal.remove();
      frame.remove();
      panels.append(node);
      app.reader = mountReader(
        reader,
        url,
        (name, library) => {
          heading.textContent = name;
          node.setAttribute('aria-label', name);
          node.dataset.appId = library;
          node.querySelector('.desk-icon')!.setAttribute('data-app', library);
        },
        sound,
        syncControls,
        restoration,
      );
      app.dispose = app.reader.dispose;
    } else {
      signal.remove();
      reader.remove();
      app.frame = mountFrame(frame, url, {
        title,
        syncControls,
        setTitle(name) {
          heading.textContent = name;
          node.setAttribute('aria-label', name);
        },
        openPanel(opener, destination) {
          if (panel === app)
            open(opener, destination, { suspend: { focus: opener } });
        },
        returnToMenu: goBack,
        openIndex: () => indexButton.click(),
        turnPage: (cue = 'page') => sound(cue),
      });
      panels.append(node);
      app.dispose = app.frame.dispose;
    }
    syncControls();
    node.focus({ preventScroll: true });
    if (!restoration) {
      wipeTo(title);
      sound('stage-enter');
    }
  }

  function panelState(): PanelState | undefined {
    if (!panel) return;
    const page = panel.reader?.url ?? panel.frame?.url ?? panel.url;
    const route =
      relativePanelRoute(home, page) ?? relativePanelRoute(home, panel.url);
    if (!route) return;
    const parent = suspended?.panel;
    return {
      route,
      ...(panel.reader?.position ?? { spot: null }),
      parent: parent
        ? relativePanelRoute(home, parent.frame?.url ?? parent.url)
        : undefined,
    };
  }

  function savePanel(state: PanelState) {
    history.replaceState({ ...history.state, arcadeReader: state }, '');
  }

  language.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const destination = new URL(language.href);
    linkToTranslatedPanel(destination, panelState());
    language.href = destination.href;
  });

  function findPanel(route: string) {
    const [path, fragment] = route.split('#', 2);
    // Both filtered archives belong to the one Blog shortcut.
    const shortcut =
      path === blogPaths.articles || path === blogPaths.journal
        ? blogPaths.blog
        : path;
    const entry = [
      ...root.querySelectorAll<HTMLAnchorElement>('a[data-pc-app]'),
    ].find((link) => {
      // Signal Relay belongs to the cabinet itself, outside the content routes.
      if (route === signalFragment) return link.dataset.pcApp === 'signal';
      const candidate = new URL(link.href);
      return (
        candidate.pathname === home.pathname + shortcut &&
        (path !== '' || candidate.hash === '#' + fragment)
      );
    });
    if (!entry) return;
    const destination = new URL(entry.href);
    if (shortcut !== path) destination.pathname = home.pathname + path;
    destination.hash = fragment ?? '';
    return { entry, destination };
  }

  function restorePanel() {
    if (document.documentElement.dataset.boarding) return;
    const { state, translated } = panelFromLocation(
      new URL(location.href),
      history.state?.arcadeReader,
    );
    if (!state) return;
    const current = findPanel(state.route);
    if (!current) return;
    const parent = state.parent && findPanel(state.parent);
    const resumeParent =
      parent &&
      (isReaderPage(current.destination) ||
        current.entry.dataset.pcApp === 'life') &&
      !isReaderPage(parent.destination) &&
      parent.destination.pathname !== home.pathname
        ? parent
        : undefined;
    const icon = (resumeParent ?? current).entry.dataset.pcIcon;
    const stop = stops.find((item) => item.dataset.pcIcon === icon);
    if (stop) select(stop);
    if (resumeParent) {
      open(resumeParent.entry, resumeParent.destination, {
        restoration: { spot: null },
      });
    }
    open(current.entry, current.destination, {
      restoration: state,
      suspend: resumeParent ? {} : undefined,
    });
    if (translated) savePanel(state);
  }

  function saveActivePanel() {
    if (!history.state?.arcadeReader) return;
    const state = panelState();
    if (state) savePanel(state);
  }

  panels.addEventListener(
    'scroll',
    (event) => {
      if (
        !history.state?.arcadeReader ||
        !panel?.reader ||
        event.target !== panel.node.querySelector('[data-reader-viewport]')
      )
        return;
      // Some browsers snapshot the history entry before pagehide.
      window.clearTimeout(panelSave);
      panelSave = window.setTimeout(saveActivePanel, 350);
    },
    { capture: true, passive: true },
  );
  window.addEventListener('pagehide', () => {
    window.clearTimeout(panelSave);
    saveActivePanel();
  });

  function activate() {
    if (index.open) return;
    if (panel?.signal) panel.signal.turn();
    else if (panel?.reader) panel.reader.activate();
    else if (panel?.frame) panel.frame.activate();
    else if (!panel) open(selected);
  }

  for (const stop of stops) {
    stop.addEventListener('focus', () => select(stop));
    // Only actual movement takes over from the keyboard. A stationary pointer
    // can re-enter a stop when a window closes or the layout changes.
    stop.addEventListener('pointerenter', (event) => {
      if (
        event.pointerType !== 'touch' &&
        !workspace.inert &&
        !stage.inert &&
        !index.open
      )
        sound('hover');
    });
    stop.addEventListener('pointermove', (event) => {
      if (
        event.pointerType !== 'touch' &&
        !workspace.inert &&
        !stage.inert &&
        !index.open
      )
        select(stop);
    });
  }
  root.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const target = event.target as Element;
    const standalone = target.closest<HTMLAnchorElement>(
      '[data-reader-direct], [data-reader-fallback]',
    );
    if (standalone && panel?.reader && event.button === 0) {
      const destination = new URL(standalone.href);
      const current = panelState();
      if (current) {
        savePanel(current);
        destination.searchParams.set('arcadeReturn', '1');
        if (
          current.spot &&
          relativePanelRoute(home, destination) === current.route
        )
          destination.searchParams.set('spot', current.spot);
      }
      standalone.href = destination.href;
      return;
    }
    const link = target.closest<HTMLAnchorElement>('a[data-pc-app]');
    if (!link) return;
    event.preventDefault();
    if (stops.includes(link)) select(link);
    link.closest('dialog')?.close('application');
    if (link === profile && event.detail > 0 && motion.matches) {
      if (profileGreeting !== undefined) return;
      if (!character.dataset.reaction) {
        character.dataset.reaction = 'nod';
        sound('select');
        profileGreeting = window.setTimeout(() => open(link), 320);
        syncControls();
        return;
      }
    }
    open(link);
  });
  launch.addEventListener('click', activate);
  back.addEventListener('click', goBack);
  for (const direction of root.querySelectorAll<HTMLButtonElement>(
    '[data-pc-direction]',
  )) {
    direction.addEventListener('click', () =>
      move(direction.dataset.pcDirection!),
    );
  }

  document.addEventListener('keydown', (event) => {
    const target = event.target as Element;
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      document.documentElement.hasAttribute('data-boarding') ||
      document.documentElement.hasAttribute('data-powering-off') ||
      target.closest('dialog, input, textarea, select, [contenteditable]')
    )
      return;

    const key = event.key.toLowerCase();
    if ((key === 'escape' || key === 'b') && !back.disabled) {
      event.preventDefault();
      goBack();
    } else if (
      key === 'a' ||
      (key === 'enter' && target.matches('#pc-title, body'))
    ) {
      event.preventDefault();
      activate();
    } else if (key.startsWith('arrow') && !index.open) {
      event.preventDefault();
      move(key.slice(5));
    }
  });

  document.addEventListener('terminal:powering-off', () => {
    cancelProfileGreeting();
    if (index.open) index.close('application');
    transition?.remove();
  });
  document.addEventListener('terminal:powered-off', () => {
    dismissPanel();
    select(firstStop);
  });
  const titleCharacter = root.querySelector<HTMLElement>(
    '.console-character[data-character-station]',
  );
  if (titleCharacter) mountCharacter(titleCharacter, sound);
  const dialogs = new MutationObserver(() => {
    if (root.querySelector('dialog[open]')) cancelProfileGreeting();
    syncControls();
  });
  for (const dialog of root.querySelectorAll('dialog')) {
    dialogs.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  }
  document.addEventListener('terminal:boarded', () => {
    if (location.hash === signalFragment) restorePanel();
  });
  window.addEventListener('hashchange', (event) => {
    if (location.hash === signalFragment) {
      if (!panel?.signal) restorePanel();
    } else if (panel?.signal && new URL(event.oldURL).hash === signalFragment) {
      goBack();
    }
  });
  restorePanel();
}
