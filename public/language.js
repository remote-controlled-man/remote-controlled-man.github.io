(() => {
  const root = document.documentElement;
  const page = new URL(location.href);
  const readerPath =
    root.dataset.readerPath && new RegExp(root.dataset.readerPath);
  const arriving = page.searchParams.get('switch') === '1';
  let leaving = false;

  if (arriving) {
    root.dataset.languageChange = 'in';
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        const current = new URL(location.href);
        for (const key of ['switch', 'panel', 'spot', 'parent'])
          current.searchParams.delete(key);
        history.replaceState(history.state, '', current.href);
        window.setTimeout(() => delete root.dataset.languageChange, 280);
      },
      { once: true },
    );
  }

  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    leaving = false;
    delete root.dataset.languageChange;
  });

  async function prepareReader(destination) {
    const route = destination.searchParams.get('panel')?.split('#', 1)[0];
    if (!route) return;
    const path = destination.pathname + route;
    if (!readerPath?.test(path)) return;
    const request = new AbortController();
    const timeout = window.setTimeout(() => request.abort(), 650);
    try {
      const response = await fetch(path, {
        redirect: 'error',
        signal: request.signal,
      });
      if (!response.ok) return;
      const html = await response.text();
      sessionStorage.setItem(
        'rcm-language-panel',
        JSON.stringify({ path, html }),
      );
    } catch {
      // The destination can still load its reader normally.
    } finally {
      window.clearTimeout(timeout);
    }
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('.language-link');
    if (
      !link ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;

    // The article link can be clicked before ReaderBar attaches a paragraph
    // position. The reader also understands a plain fraction of the page.
    if (
      !destination.searchParams.has('spot') &&
      link.matches('.reader-language')
    ) {
      const scroller = document.scrollingElement;
      if (scroller && scroller.scrollTop > 0) {
        const travel = scroller.scrollHeight - scroller.clientHeight;
        if (travel > 0)
          destination.searchParams.set(
            'spot',
            String(scroller.scrollTop / travel),
          );
      }
    }

    // The other page scripts may not have updated the language link yet.
    // Only carry fragments shared by both translations, not heading slugs.
    if (root.dataset.boarding) destination.searchParams.set('boot', '1');
    const { hash } = new URL(location.href);
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (
      hash === root.dataset.arcadeSignal ||
      target?.matches(
        '[data-note-document], [data-profile-sheet] #resume, .life-explorer [data-feature], .life-explorer [data-pc-choice]',
      )
    )
      destination.hash = hash;
    const returnDepth = window.history?.state?.arcadeReturn;
    if (returnDepth)
      destination.searchParams.set('arcadeReturn', String(returnDepth));
    root.dataset.languageChange = 'out';
    destination.searchParams.set('switch', '1');
    if (root.dataset.boarding && root.dataset.boarding !== 'waiting')
      document.dispatchEvent(
        new CustomEvent('terminal:sound', { detail: 'boot-stop' }),
      );
    document.dispatchEvent(
      new CustomEvent('terminal:sound', { detail: 'language' }),
    );
    void Promise.all([
      prepareReader(destination),
      new Promise((resolve) => window.setTimeout(resolve, 180)),
    ]).then(() => {
      if (returnDepth) location.replace(destination.href);
      else location.assign(destination.href);
    });
  });
})();
