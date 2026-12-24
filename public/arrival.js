(() => {
  const key = 'rcm-arcade-started';
  const page = document.documentElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const url = new URL(location.href);
  const standbyRequested = url.searchParams.get('boot') === '1';
  const resumeRequested = url.searchParams.get('resume') === '1';
  const signalRequested = url.hash === page.dataset.arcadeSignal;
  const returningToReader = Boolean(history.state?.arcadeReader);
  let hasBoarded = false;
  try {
    hasBoarded = sessionStorage.getItem(key) === 'yes';
  } catch {
    /* The entrance still works in this document without storage. */
  }
  const cameFromLanguageSwitch = url.searchParams.get('switch') === '1';
  if (
    standbyRequested ||
    (!hasBoarded &&
      !cameFromLanguageSwitch &&
      !resumeRequested &&
      !returningToReader &&
      !signalRequested)
  )
    page.dataset.boarding = 'waiting';

  // Controls can be painted before the deferred cabinet scripts are ready.
  // Keep only the latest action, then use the regular handlers once.
  let queued;
  function queueClick(event) {
    if (
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    queued?.removeAttribute('aria-busy');
    queued = event.target.closest(
      '[data-boot-start-prompt], [data-board], [data-pc-shortcut], [data-pc-action], [data-pc-direction], [data-character-action]',
    );
    if (!queued) return;
    event.preventDefault();
    event.stopPropagation();
    queued.setAttribute('aria-busy', 'true');
  }
  document.addEventListener('click', queueClick, true);

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      document.removeEventListener('click', queueClick, true);
      const entry = document.querySelector('[data-terminal-entry]');
      const main = document.querySelector('#main');
      const board = document.querySelector('[data-board]');
      const power = document.querySelector('[data-arcade-power]');
      const taskbar = document.querySelector('[data-arcade-taskbar]');
      const workspace = document.querySelector('[data-pc-workspace]');
      const desktopInput = document.querySelectorAll('.pc-dpad, .pc-buttons');
      const startMenu = document.querySelector('[data-terminal-index]');
      const audio = entry.querySelector('[data-boot-audio]');
      const language = document.querySelector('.pc-taskbar .language-link');
      const normalLanguageUrl = language?.getAttribute('href');
      const sequence = entry.querySelector('[data-boot-sequence]');
      const blocks = [...sequence.querySelectorAll('[data-boot-block]')];
      const progress = sequence.querySelector('[data-boot-progress]');
      const status = entry.querySelector('[data-boot-status]');
      const beats = blocks.map((block) => Number(block.dataset.bootBlock));
      const cue = Number(audio.dataset.desktopCue);
      const handoffDuration =
        cue * 1000 - beats.reduce((sum, beat) => sum + beat, 0);
      const maxCueRetries = 18;
      // Leave the display dark after the 450 ms CRT animation ends.
      const shutdownDuration = 1300;
      let cueRetries = 0;
      let timer;
      let step = 0;

      function sound(cue) {
        document.dispatchEvent(
          new CustomEvent('terminal:sound', { detail: cue }),
        );
      }

      function syncWorkspace() {
        const boarding = Boolean(page.dataset.boarding);
        const shuttingDown = page.hasAttribute('data-powering-off');
        const powered = page.dataset.boarding !== 'waiting' && !shuttingDown;
        const label = powered ? power.dataset.off : power.dataset.on;
        workspace.inert = boarding || shuttingDown;
        entry.inert = !boarding || shuttingDown;
        taskbar.inert = shuttingDown;
        for (const controls of desktopInput) controls.inert = workspace.inert;
        power.toggleAttribute('data-powered', powered);
        power.setAttribute('aria-label', label);
        power.setAttribute('title', label);
        if (shuttingDown) power.setAttribute('aria-disabled', 'true');
        else power.removeAttribute('aria-disabled');
        if (normalLanguageUrl)
          language.setAttribute(
            'href',
            boarding ? `${normalLanguageUrl}?boot=1` : normalLanguageUrl,
          );
      }
      power.hidden = false;
      syncWorkspace();
      workspace.addEventListener('animationend', (event) => {
        if (
          event.target === workspace &&
          event.animationName === 'phosphor-rise'
        )
          delete main.dataset.bootComplete;
      });

      function rememberRunning() {
        try {
          sessionStorage.setItem(key, 'yes');
        } catch {
          /* Optional persistence. */
        }
      }

      if (
        !page.dataset.boarding &&
        (resumeRequested || returningToReader || signalRequested)
      )
        rememberRunning();
      if (resumeRequested) {
        const clean = new URL(location.href);
        clean.searchParams.delete('resume');
        history.replaceState(history.state, '', clean.href);
      }

      function finish(animate = false) {
        if (!page.dataset.boarding || page.hasAttribute('data-powering-off'))
          return;
        clearTimeout(timer);
        status.textContent = '';
        board.removeAttribute('aria-disabled');
        delete page.dataset.boarding;
        if (animate) main.dataset.bootComplete = '';
        syncWorkspace();
        rememberRunning();
        if (standbyRequested) {
          const clean = new URL(location.href);
          clean.searchParams.delete('boot');
          history.replaceState(history.state, '', clean.href);
        }
        const heading = main.querySelector('h1');
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
        document.dispatchEvent(new Event('terminal:boarded'));
      }

      function revealOnCue() {
        if (
          !audio.paused &&
          audio.currentTime < cue - 0.015 &&
          cueRetries < maxCueRetries
        ) {
          cueRetries++;
          timer = window.setTimeout(revealOnCue, 16);
          return;
        }
        finish(true);
      }

      function advance() {
        const block = blocks[step];
        if (!block) {
          page.dataset.boarding = 'handoff';
          timer = window.setTimeout(revealOnCue, handoffDuration);
          return;
        }
        block.setAttribute('data-ready', '');
        progress.value = step + 1;
        timer = window.setTimeout(advance, beats[step]);
        step++;
      }

      function start() {
        if (
          page.dataset.boarding !== 'waiting' ||
          page.hasAttribute('data-powering-off')
        )
          return;
        delete main.dataset.standbyReveal;
        sound('boot');
        if (motion.matches) {
          finish();
          return;
        }
        page.dataset.boarding = 'booting';
        syncWorkspace();
        board.setAttribute('aria-disabled', 'true');
        sequence.hidden = false;
        status.textContent = status.dataset.opening;
        advance();
      }
      entry
        .querySelector('[data-boot-start-prompt]')
        .addEventListener('click', start);
      board.addEventListener('click', () => {
        if (page.hasAttribute('data-powering-off')) return;
        if (page.dataset.boarding) start();
        else startMenu?.click();
      });

      function skip() {
        sound('boot-stop');
        finish();
      }
      document
        .querySelector('[data-skip-arrival]')
        .addEventListener('click', skip);
      document.querySelector('.skip-link').addEventListener('click', () => {
        if (page.dataset.boarding) skip();
      });
      document.addEventListener('keydown', (event) => {
        if (
          !page.dataset.boarding ||
          page.hasAttribute('data-powering-off') ||
          event.defaultPrevented ||
          event.repeat
        )
          return;
        if (event.key === 'Escape') skip();
        if (event.key === 'Enter' && event.target === document.body) start();
      });

      function enterStandby() {
        delete page.dataset.poweringOff;
        if (!motion.matches) main.dataset.standbyReveal = '';
        step = 0;
        progress.value = 0;
        cueRetries = 0;
        status.textContent = '';
        board.removeAttribute('aria-disabled');
        sequence.hidden = true;
        for (const block of blocks) block.removeAttribute('data-ready');
        page.dataset.boarding = 'waiting';
        syncWorkspace();
        try {
          sessionStorage.removeItem(key);
        } catch {
          /* The current cabinet is already off. */
        }
        document.dispatchEvent(new Event('terminal:powered-off'));
        power.focus({ preventScroll: true });
      }

      power.addEventListener('click', () => {
        if (page.hasAttribute('data-powering-off')) return;
        if (page.dataset.boarding === 'waiting') {
          start();
          return;
        }
        clearTimeout(timer);
        delete main.dataset.bootComplete;
        page.dataset.poweringOff = '';
        syncWorkspace();
        sound('boot-stop');
        sound('power-off');
        document.dispatchEvent(new Event('terminal:powering-off'));
        if (motion.matches) enterStandby();
        else timer = window.setTimeout(enterStandby, shutdownDuration);
      });

      if (queued) {
        queued.removeAttribute('aria-busy');
        if (!queued.closest('[inert]')) queued.click();
      }
    },
    { once: true },
  );
})();
