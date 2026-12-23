(() => {
  const root = document.documentElement;
  if (root.hasAttribute('data-pc-frame')) return;

  const readerPath =
    root.dataset.readerPath && new RegExp(root.dataset.readerPath);
  const page = new URL(location.href);
  const entry = page.searchParams.get('arcadeReturn');
  if (entry) {
    const depth = Number(entry);
    const referrer = document.referrer && new URL(document.referrer);
    const valid =
      referrer &&
      referrer.origin === page.origin &&
      Number.isSafeInteger(depth) &&
      depth > 0 &&
      depth < history.length;
    page.searchParams.delete('arcadeReturn');
    const state = valid
      ? { ...history.state, arcadeReturn: depth }
      : history.state;
    history.replaceState(state, '', page.href);

    if (page.searchParams.has('spot') && !page.searchParams.has('switch')) {
      document.addEventListener(
        'DOMContentLoaded',
        () => {
          const clean = new URL(location.href);
          clean.searchParams.delete('spot');
          history.replaceState(history.state, '', clean.href);
        },
        { once: true },
      );
    }
  }

  let fragmentReturn;
  window.addEventListener('hashchange', () => {
    if (fragmentReturn?.href === location.href) {
      history.replaceState(
        { ...history.state, arcadeReturn: fragmentReturn.depth },
        '',
      );
    }
    fragmentReturn = undefined;
  });

  document.addEventListener('click', (event) => {
    const depth = history.state?.arcadeReturn;
    const link = event.target.closest?.('a[href]');
    if (
      !depth ||
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey ||
      link.matches('.language-link, [download], [target]:not([target="_self"])')
    )
      return;

    if (link.matches('[data-arcade-return]')) {
      event.preventDefault();
      history.go(-depth);
      return;
    }

    const destination = new URL(link.href);
    if (
      destination.origin !== page.origin ||
      !readerPath?.test(destination.pathname)
    )
      return;
    const current = new URL(location.href);
    if (
      current.pathname === destination.pathname &&
      current.search === destination.search &&
      destination.hash
    ) {
      // Let native fragment navigation update :target and the browser's Back entry.
      if (destination.hash !== current.hash)
        fragmentReturn = { href: destination.href, depth: depth + 1 };
      return;
    }
    destination.searchParams.set('arcadeReturn', String(depth + 1));
    link.href = destination.href;
  });
})();
