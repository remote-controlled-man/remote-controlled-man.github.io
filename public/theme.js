(() => {
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = null;
  try {
    const stored = window.localStorage.getItem('steven-theme');
    if (stored === 'light' || stored === 'dark') preference = stored;
  } catch {
    /* Theme controls also work when browser storage is unavailable. */
  }

  let theme = preference || (system.matches ? 'dark' : 'light');
  let requested = theme;
  let button;
  const sceneData = document.currentScript?.dataset;
  const sceneAssets = {
    light: sceneData?.arcadeLight?.split(' ') ?? [],
    dark: sceneData?.arcadeDark?.split(' ') ?? [],
  };
  const sceneReady = new Map();
  const apply = (value) => {
    theme = value;
    root.setAttribute('data-theme', theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#100e22' : '#eeeaf9');
    if (!button) return;
    button.setAttribute('data-crossing', theme);
    button.setAttribute('aria-pressed', String(theme === 'dark'));
    button.setAttribute(
      'aria-label',
      root.lang === 'zh-CN'
        ? theme === 'dark'
          ? '深色 · 切换到浅色主题'
          : '浅色 · 切换到深色主题'
        : theme === 'dark'
          ? 'Dark · Switch to light theme'
          : 'Light · Switch to dark theme',
    );
  };
  apply(theme);

  const sceneWaitMs = 1500;

  async function preloadScene(value) {
    let timer;
    const deadline = new Promise((resolve) => {
      timer = window.setTimeout(() => resolve(false), sceneWaitMs);
    });
    const artwork = sceneAssets[value].map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
    });
    const decoded = Promise.all(artwork).then(
      () => true,
      () => false,
    );
    try {
      return await Promise.race([decoded, deadline]);
    } finally {
      window.clearTimeout(timer);
    }
  }

  function change(value) {
    requested = value;
    if (value === theme) return;
    if (document.body?.dataset.desktopView !== 'home') {
      apply(value);
      return;
    }

    // Hold the current lighting briefly while the new scene loads.
    if (!sceneReady.has(value)) sceneReady.set(value, preloadScene(value));
    const pending = sceneReady.get(value);
    return pending.then((ready) => {
      if (!ready && sceneReady.get(value) === pending) sceneReady.delete(value);
      if (requested !== value) return;
      root.toggleAttribute('data-arcade-theme-blend', ready);
      apply(value);
    });
  }

  const connect = () => {
    button = document.querySelector('.theme-toggle');
    if (!button) return;
    button.hidden = false;
    apply(theme);
    button.addEventListener('click', () => {
      preference = requested === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem('steven-theme', preference);
      } catch {
        /* Optional persistence. */
      }
      return change(preference);
    });
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', connect, { once: true });
  else connect();
  system.addEventListener('change', (event) => {
    if (!preference) change(event.matches ? 'dark' : 'light');
  });
})();
