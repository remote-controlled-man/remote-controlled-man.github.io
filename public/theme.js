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
  let scene = sceneData?.arcadeLight ? theme : null;
  if (scene) root.setAttribute('data-arcade-scene', scene);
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

  function preloadScene(value) {
    if (sceneReady.has(value)) return sceneReady.get(value);
    const artwork = sceneAssets[value].map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
    });
    const decoded = Promise.all(artwork).then(
      () => true,
      () => {
        sceneReady.delete(value);
        return false;
      },
    );
    sceneReady.set(value, decoded);
    return decoded;
  }

  async function change(value) {
    requested = value;
    if (value === theme) return;
    if (!scene || value === scene) {
      apply(value);
      return;
    }

    // Keep the last complete scene visible until all new layers can fade together.
    const pending = preloadScene(value).then((ready) => {
      if (!ready || requested !== value) return;
      scene = value;
      root.toggleAttribute('data-arcade-theme-blend', true);
      root.setAttribute('data-arcade-scene', value);
    });

    // The controls can change even while the images are still arriving.
    let timer;
    const deadline = new Promise((resolve) => {
      timer = window.setTimeout(resolve, sceneWaitMs);
    });
    await Promise.race([pending, deadline]);
    window.clearTimeout(timer);
    if (value === requested) apply(value);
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
