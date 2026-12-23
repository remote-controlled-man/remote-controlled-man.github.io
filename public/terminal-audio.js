(() => {
  const hoverLinks = [
    '[data-reader-app] a:is(.reader-row, .contribution, .resource-link, .reader-note-source, [data-reader-filter])',
    '.reader-sources a.reader-row',
    '.life-folders a',
    '.life-entry a',
  ].join(', ');

  function listenForHover(playHover) {
    document.addEventListener('pointerover', (event) => {
      if (event.pointerType !== 'mouse') return;
      const row = event.target.closest?.(hoverLinks);
      if (row && !row.contains(event.relatedTarget)) playHover();
    });
  }

  if (document.documentElement?.hasAttribute('data-pc-frame')) {
    const cabinet = window.frameElement?.ownerDocument;
    if (cabinet)
      listenForHover(() => {
        cabinet.dispatchEvent(
          new CustomEvent('terminal:sound', { detail: 'hover' }),
        );
      });
    return;
  }

  const Audio =
    window.AudioContext ||
    /** @type {typeof AudioContext | undefined} */ (
      Reflect.get(window, 'webkitAudioContext')
    );
  const boot = document.querySelector('[data-boot-audio]');
  const hasHoverItems = Boolean(boot || document.querySelector(hoverLinks));
  if (!Audio && !boot) return;

  const key = 'steven-ferry-sound';
  const cues = {
    start: {
      clicks: [0],
      tones: [
        [0.021, 294, 0.12, 'triangle'],
        [0.085, 523, 0.16, 'triangle'],
      ],
    },
    select: { tones: [[0, 690, 0.055, 'triangle']] },
    hover: { tones: [[0, 760, 0.04, 'sine']], level: 0.075 },
    miss: { tones: [[0, 220, 0.13, 'triangle']] },
    signal: { tones: [[0, 520, 0.1, 'sine']] },
    'stage-enter': {
      tones: [
        [0, 329.63, 0.11, 'triangle'],
        [0.067, 493.88, 0.13, 'triangle'],
        [0.151, 659.25, 0.19, 'triangle'],
      ],
    },
    'stage-back': {
      tones: [
        [0, 493.88, 0.09, 'triangle'],
        [0.074, 293.66, 0.13, 'triangle'],
      ],
    },
    'power-off': {
      clicks: [0],
      cutoff: 720,
      tones: [
        [0.015, 392, 0.13, 'triangle'],
        [0.093, 220, 0.17, 'sine'],
        [0.181, 110, 0.22, 'sine'],
      ],
    },
    drive: { clicks: [0, 0.046, 0.106], cutoff: 630 },
    ready: {
      tones: [
        [0, 329.63, 0.26, 'sine'],
        [0.108, 440, 0.27, 'sine'],
        [0.218, 587.33, 0.38, 'triangle'],
      ],
    },
    open: {
      tones: [
        [0, 440, 0.08, 'sine'],
        [0.033, 610, 0.1, 'sine'],
      ],
    },
    close: {
      tones: [
        [0, 440, 0.075, 'sine'],
        [0.027, 290, 0.08, 'sine'],
      ],
    },
    switch: { clicks: [0, 0.051], cutoff: 1150 },
    language: {
      tones: [
        [0, 587.33, 0.075, 'triangle'],
        [0.057, 783.99, 0.105, 'sine'],
      ],
    },
    minimize: {
      tones: [
        [0, 310, 0.09, 'triangle'],
        [0.03, 220, 0.08, 'sine'],
      ],
    },
    restore: {
      tones: [
        [0, 330, 0.06, 'triangle'],
        [0.04, 460, 0.085, 'sine'],
      ],
    },
    projector: {
      clicks: [
        0, 0.075, 0.31, 0.4, 0.48, 0.55, 0.62, 0.69, 0.76, 0.83, 0.9, 0.97,
      ],
      cutoff: 890,
      length: 0.047,
      level: 0.052,
      tones: [[0.29, 88, 0.93, 'triangle']],
    },
    insert: {
      clicks: [0, 0.48, 0.54],
      cutoff: 680,
      length: 0.076,
      level: 0.112,
      tones: [
        [0.65, 392, 0.09, 'triangle'],
        [0.73, 587.33, 0.1, 'triangle'],
        [0.82, 783.99, 0.19, 'triangle'],
      ],
    },
    eject: {
      clicks: [0, 0.084, 0.39],
      cutoff: 1030,
      length: 0.064,
      level: 0.09,
      tones: [
        [0.04, 392, 0.09, 'triangle'],
        [0.11, 261.63, 0.12, 'triangle'],
      ],
    },
    page: { clicks: [0, 0.044], cutoff: 1620, length: 0.065 },
  };

  let enabled = true;
  try {
    enabled = window.localStorage.getItem(key) !== 'off';
  } catch {
    /* The preference can also live just in this page. */
  }

  let context;
  let volume;
  let noise;
  let shelfOutput;
  let shelfGeneration = 0;
  let bootAttempt = 0;
  let bootStartTimer;
  let needsGesture = false;
  let nextHover = 0;

  function decay(source, start, duration, level, output) {
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.exponentialRampToValueAtTime(level, start + 0.007);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(envelope);
    envelope.connect(output);
    return envelope;
  }

  function click(start, cutoff, duration, output) {
    // Each burst uses the same short noise texture, shaped for its object.
    if (!noise) {
      noise = context.createBuffer(
        1,
        Math.ceil(context.sampleRate * 0.14),
        context.sampleRate,
      );
      const samples = noise.getChannelData(0);
      for (let index = 0; index < samples.length; index++)
        samples[index] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource();
    source.buffer = noise;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;
    source.connect(filter);
    const envelope = decay(filter, start, duration, 0.24, output);
    source.onended = () => envelope.disconnect();
    source.start(start, 0, duration);
  }

  function prepareAudio() {
    if (!context) {
      context = new Audio();
      volume = context.createGain();
      volume.gain.value = 0.34;
      volume.connect(context.destination);
    }
    if (context.state === 'suspended' || context.state === 'interrupted')
      return context.resume();
  }

  async function unlockHover(event) {
    if (!event.isTrusted || !enabled || !Audio || context?.state === 'running')
      return;
    try {
      await prepareAudio();
    } catch {
      /* A later gesture can try again if sound is blocked. */
    }
  }

  function stopShelfSound() {
    shelfGeneration++;
    shelfOutput?.disconnect();
    shelfOutput = undefined;
  }

  async function play(name) {
    if (!enabled || !Audio || !Object.hasOwn(cues, name)) return;
    try {
      const shelfCue =
        name === 'projector' || name === 'insert' || name === 'eject';
      if (name === 'hover') {
        if (context?.state !== 'running' || context.currentTime < nextHover)
          return;
        nextHover = context.currentTime + 0.055;
      } else {
        stopShelfSound();
        const current = shelfGeneration;
        const waking = prepareAudio();
        if (waking) await waking;
        if (shelfCue && current !== shelfGeneration) return;
      }
      if (!enabled || context.state !== 'running') return;

      // The motor and startup notes can outlive the view if B is pressed early.
      let output = volume;
      if (shelfCue) {
        shelfOutput = context.createGain();
        shelfOutput.connect(volume);
        output = shelfOutput;
      }
      const start = context.currentTime + 0.01;
      const {
        clicks = [],
        tones = [],
        cutoff = 1250,
        length = 0.04,
        level = 0.16,
      } = cues[name];
      for (const delay of clicks) click(start + delay, cutoff, length, output);
      for (const [delay, pitch, duration, type] of tones) {
        const voice = context.createOscillator();
        voice.type = type;
        voice.frequency.value = pitch;
        const envelope = decay(voice, start + delay, duration, level, output);
        voice.onended = () => envelope.disconnect();
        voice.start(start + delay);
        voice.stop(start + delay + duration);
      }
    } catch {
      /* Unavailable audio never interrupts the interface. */
    }
  }

  const buttons = [...document.querySelectorAll('[data-sound-toggle]')];
  function renderPreference() {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(enabled));
      button.toggleAttribute('data-audio-blocked', enabled && needsGesture);
    }
    if (volume) volume.gain.value = enabled ? 0.34 : 0;
  }

  function clearBootDeadline() {
    if (bootStartTimer === undefined) return;
    window.clearTimeout(bootStartTimer);
    bootStartTimer = undefined;
  }

  function stopBoot() {
    bootAttempt++;
    clearBootDeadline();
    if (!boot) return;
    boot.pause();
    if (boot.currentTime > 0) boot.currentTime = 0;
  }

  function playBoot() {
    if (!enabled) return;
    if (!boot) {
      void play('ready');
      return;
    }
    const attempt = ++bootAttempt;
    clearBootDeadline();
    if (boot.currentTime > 0) boot.currentTime = 0;
    // Some browsers fetch a declared src even with preload="none".
    if (!boot.src) boot.src = boot.dataset.bootAudio;
    boot.volume = 0.85;

    function fallback(error) {
      if (attempt !== bootAttempt) return;
      stopBoot();
      needsGesture = error?.name === 'NotAllowedError';
      renderPreference();
      void play('start');
    }

    // Leave a stalled stream behind and use the short synthesized cue.
    bootStartTimer = window.setTimeout(fallback, 1500);
    // Call play in the START click's activation, before any await.
    void boot.play().then(() => {
      if (attempt !== bootAttempt) return;
      clearBootDeadline();
      needsGesture = false;
      renderPreference();
    }, fallback);
  }
  renderPreference();
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click', () => {
      if (enabled && needsGesture) {
        if (document.documentElement?.dataset.boarding === 'waiting') {
          needsGesture = false;
          renderPreference();
          document.querySelector('[data-board]')?.click();
        } else {
          needsGesture = false;
          renderPreference();
          void play('signal');
        }
        return;
      }
      enabled = !enabled;
      try {
        window.localStorage.setItem(key, enabled ? 'on' : 'off');
      } catch {
        /* The current page still honors the switch. */
      }
      renderPreference();
      if (enabled) void play('signal');
      else {
        stopShelfSound();
        stopBoot();
      }
    });
  }

  document.addEventListener('terminal:sound', (event) => {
    if (event.detail === 'boot') playBoot();
    else if (event.detail === 'boot-stop') stopBoot();
    else void play(event.detail);
  });
  document.addEventListener('click', (event) => {
    const cue = event.target.closest?.('[data-sound-cue]')?.dataset.soundCue;
    if (cue) void play(cue);
    else if (hasHoverItems) void unlockHover(event);
  });
  if (hasHoverItems) {
    document.addEventListener('keydown', unlockHover);
    // Reader pages are swapped into the window, so listen above the rows.
    listenForHover(() => void play('hover'));
  }
})();
