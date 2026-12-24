import { readerPath } from '../src/data/reader-routes.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

function element(textContent = '') {
  const attributes = new Map();
  const events = new Map();
  const target = {
    textContent,
    focused: false,
    dataset: {},
    style: {},
    hidden: true,
    value: 0,
    getAttribute: (name) => attributes.get(name),
    hasAttribute: (name) =>
      name === 'data-powering-off'
        ? Object.hasOwn(target.dataset, 'poweringOff')
        : attributes.has(name),
    setAttribute: (name, value) => attributes.set(name, value),
    toggleAttribute: (name, on) =>
      on ? attributes.set(name, '') : attributes.delete(name),
    removeAttribute: (name) => attributes.delete(name),
    addEventListener: (name, handler) => events.set(name, handler),
    click: () => events.get('click')(),
    focus() {
      this.focused = true;
    },
  };
  return target;
}

async function startup({
  started = false,
  replay = false,
  resume = false,
  reduced = false,
  playing = false,
} = {}) {
  const source = await readFile(
    new URL('../public/arrival.js', import.meta.url),
    'utf8',
  );
  const page = element();
  const board = element();
  const prompt = element();
  const skip = element();
  const power = element();
  power.dataset.on = 'Power on';
  power.dataset.off = 'Power off';
  const taskbar = element();
  const status = element();
  status.dataset.opening = 'Opening the arcade…';
  const audio = {
    paused: !playing,
    currentTime: 0,
    dataset: { desktopCue: '3.6' },
  };
  const workspace = element();
  const controller = element();
  const heading = element();
  const progress = element();
  const blocks = [250, 280, 410, 360, 365, 390].map((duration) => {
    const block = element();
    block.dataset.bootBlock = String(duration);
    return block;
  });
  const sequence = Object.assign(element(), {
    querySelector: () => progress,
    querySelectorAll: () => blocks,
  });
  const main = Object.assign(element(), { querySelector: () => heading });
  const entry = {
    querySelector: (name) =>
      ({
        '[data-boot-audio]': audio,
        '[data-boot-start-prompt]': prompt,
        '[data-boot-sequence]': sequence,
        '[data-boot-status]': status,
      })[name],
  };
  const home = new URL('http://example.test/');
  if (replay) home.searchParams.set('boot', '1');
  if (resume) home.searchParams.set('resume', '1');
  const location = { href: home.href };
  const document = {
    documentElement: page,
    querySelectorAll: () => [controller],
    addEventListener: (event, handler) => {
      if (event === 'DOMContentLoaded') handler();
    },
    removeEventListener() {},
    dispatchEvent: ({ type, detail }) => emitted.push(detail ?? type),
    querySelector: (name) =>
      ({
        '[data-terminal-entry]': entry,
        '[data-board]': board,
        '[data-skip-arrival]': skip,
        '[data-pc-workspace]': workspace,
        '[data-pc-controller]': controller,
        '[data-arcade-power]': power,
        '[data-arcade-taskbar]': taskbar,
        '#main': main,
        '.skip-link': element(),
      })[name],
  };
  const storage = new Map(started ? [['rcm-arcade-started', 'yes']] : []);
  const emitted = [];
  const timers = new Map();
  const delays = [];
  let nextTimer = 0;
  runInNewContext(source, {
    document,
    URL,
    location,
    history: {
      replaceState: (_state, _title, href) => {
        location.href = href;
      },
    },
    sessionStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    Event: class {
      constructor(type) {
        this.type = type;
      }
    },
    CustomEvent: class {
      constructor(type, { detail }) {
        Object.assign(this, { type, detail });
      }
    },
    window: {
      matchMedia: (query) => ({
        matches: reduced && query.includes('reduced-motion'),
      }),
      scrollTo: () => {},
      setTimeout: (callback, delay) => {
        delays.push(delay);
        timers.set(++nextTimer, callback);
        return nextTimer;
      },
    },
    clearTimeout: (id) => timers.delete(id),
  });
  return {
    page,
    main,
    board,
    prompt,
    skip,
    power,
    taskbar,
    storage,
    sequence,
    delays,
    status,
    blocks,
    progress,
    emitted,
    timers,
    audio,
    workspace,
    controller,
    heading,
    location,
    tick() {
      const [id, callback] = timers.entries().next().value;
      timers.delete(id);
      callback();
    },
  };
}

test('power starts one boot, reveals the stages in order, then focuses the desktop', async () => {
  const terminal = await startup({ started: true, replay: true });
  assert.equal(terminal.page.dataset.boarding, 'waiting');
  assert.equal(terminal.workspace.inert, true);
  assert.equal(terminal.controller.inert, true);
  terminal.board.click();
  terminal.board.click();
  assert.equal(terminal.page.dataset.boarding, 'booting');
  assert.equal(terminal.timers.size, 1);
  assert.equal(terminal.status.textContent, 'Opening the arcade…');
  for (const value of [1, 2, 3, 4, 5, 6]) {
    assert.equal(terminal.progress.value, value);
    assert.equal(
      terminal.blocks.filter((block) => block.getAttribute('data-ready') === '')
        .length,
      value,
    );
    terminal.tick();
  }
  assert.equal(terminal.page.dataset.boarding, 'handoff');
  assert.equal(terminal.sequence.hidden, false);
  assert.equal(
    terminal.delays.reduce((total, delay) => total + delay, 0),
    3600,
  );
  assert.deepEqual(terminal.emitted, ['boot']);
  terminal.tick();
  assert.deepEqual(terminal.emitted, ['boot', 'terminal:boarded']);
  assert.equal(terminal.page.dataset.boarding, undefined);
  assert.equal(terminal.main.dataset.bootComplete, '');
  assert.equal(terminal.location.href, 'http://example.test/');
  assert.equal(terminal.heading.focused, true);
  assert.equal(terminal.workspace.inert, false);
  assert.equal(terminal.controller.inert, false);
});

test('the title screen START prompt runs the same boot as the cabinet button', async () => {
  const terminal = await startup();
  terminal.prompt.click();
  terminal.board.click();
  assert.equal(terminal.page.dataset.boarding, 'booting');
  assert.deepEqual(terminal.emitted, ['boot']);
  assert.equal(terminal.progress.value, 1);
});

test('the last boot note cues the reveal when playback starts late', async () => {
  const terminal = await startup({ playing: true });
  terminal.board.click();
  for (let step = 0; step < 6; step++) terminal.tick();
  terminal.audio.currentTime = 3.5;
  terminal.tick();
  assert.equal(terminal.page.dataset.boarding, 'handoff');
  assert.equal(terminal.workspace.inert, true);
  terminal.audio.currentTime = 3.6;
  terminal.tick();
  assert.equal(terminal.main.dataset.bootComplete, '');
  assert.equal(terminal.workspace.inert, false);
});

test('a stalled boot track cannot hold the screen indefinitely', async () => {
  const terminal = await startup({ playing: true });
  terminal.board.click();
  for (let step = 0; step < 6; step++) terminal.tick();
  for (let frame = 0; frame < 24 && terminal.timers.size; frame++)
    terminal.tick();
  assert.equal(terminal.main.dataset.bootComplete, '');
});

test('skipping or reducing motion enters directly, and shut down clears the previous boot', async () => {
  const terminal = await startup();
  terminal.board.click();
  terminal.tick();
  terminal.skip.click();
  assert.equal(terminal.timers.size, 0);
  assert.equal(terminal.main.dataset.bootComplete, undefined);
  assert.deepEqual(terminal.emitted, ['boot', 'boot-stop', 'terminal:boarded']);
  terminal.power.click();
  assert.equal(terminal.page.dataset.poweringOff, '');
  assert.equal(terminal.page.dataset.boarding, undefined);
  assert.equal(terminal.workspace.inert, true);
  assert.equal(terminal.taskbar.inert, true);
  assert.ok(
    terminal.delays.at(-1) >= 1200,
    'hold the black screen after the CRT shuts down',
  );
  terminal.power.click();
  assert.equal(terminal.timers.size, 1);
  terminal.tick();
  assert.equal(terminal.page.dataset.poweringOff, undefined);
  assert.equal(terminal.page.dataset.boarding, 'waiting');
  assert.equal(terminal.power.getAttribute('aria-label'), 'Power on');
  assert.equal(terminal.storage.has('rcm-arcade-started'), false);
  assert.deepEqual(terminal.emitted.slice(-4), [
    'boot-stop',
    'power-off',
    'terminal:powering-off',
    'terminal:powered-off',
  ]);
  assert.equal(terminal.sequence.hidden, true);
  assert.ok(
    terminal.blocks.every(
      (block) => block.getAttribute('data-ready') === undefined,
    ),
  );
  assert.equal(terminal.progress.value, 0);
  terminal.power.click();
  assert.equal(terminal.progress.value, 1);

  const quietMotion = await startup({ reduced: true });
  quietMotion.board.click();
  assert.equal(quietMotion.timers.size, 0);
  assert.equal(quietMotion.main.dataset.bootComplete, undefined);
  assert.deepEqual(quietMotion.emitted, ['boot', 'terminal:boarded']);
});

test('returning from a shared article enters the powered-on cabinet in a fresh tab', async () => {
  const terminal = await startup({ resume: true });
  assert.equal(terminal.page.dataset.boarding, undefined);
  assert.equal(terminal.power.getAttribute('aria-label'), 'Power off');
  assert.equal(terminal.location.href, 'http://example.test/');
  assert.equal(terminal.storage.get('rcm-arcade-started'), 'yes');
});

test('powering off interrupts an in-progress boot without leaving a pending reveal', async () => {
  const terminal = await startup();
  terminal.power.click();
  terminal.tick();
  terminal.power.click();
  assert.equal(terminal.timers.size, 1);
  terminal.tick();
  assert.equal(terminal.page.dataset.boarding, 'waiting');
  assert.equal(terminal.timers.size, 0);
  assert.ok(!terminal.emitted.includes('terminal:boarded'));
  assert.equal(terminal.progress.value, 0);
});

test('standalone reading returns to the original cabinet entry after browsing the archive', async () => {
  const source = await readFile(
    new URL('../public/reader-navigation.js', import.meta.url),
    'utf8',
  );
  const location = new URL(
    'http://example.test/blog/agent-rsi/?arcadeReturn=1',
  );
  const handlers = new Map();
  const traversals = [];
  const history = {
    length: 4,
    state: null,
    replaceState(state, _title, href) {
      this.state = state;
      if (href) location.href = href;
    },
    go: (steps) => traversals.push(steps),
  };
  runInNewContext(source, {
    URL,
    history,
    location,
    window: {
      addEventListener: (type, handler) => handlers.set(type, handler),
    },
    document: {
      referrer: 'http://example.test/',
      documentElement: {
        hasAttribute: () => false,
        dataset: { readerPath: readerPath.source },
      },
      addEventListener: (type, handler) => handlers.set(type, handler),
    },
  });
  assert.equal(location.search, '');
  const click = (href, isArcadeReturn = false) => {
    const link = {
      href,
      matches: (selector) =>
        selector === '[data-arcade-return]' && isArcadeReturn,
    };
    let prevented = false;
    handlers.get('click')({
      button: 0,
      target: { closest: () => link },
      preventDefault: () => {
        prevented = true;
      },
    });
    return { href: link.href, prevented };
  };
  const directory = click('http://example.test/blog/');
  assert.equal(directory.href, 'http://example.test/blog/?arcadeReturn=2');
  assert.equal(directory.prevented, false);
  assert.equal(click('http://example.test/?resume=1', true).prevented, true);
  assert.deepEqual(traversals, [-1]);
  const chapter = click('http://example.test/blog/agent-rsi/#experiment');
  assert.equal(chapter.prevented, false);
  assert.equal(chapter.href, 'http://example.test/blog/agent-rsi/#experiment');
  history.state = null;
  location.href = chapter.href;
  handlers.get('hashchange')();
  assert.equal(click('http://example.test/?resume=1', true).prevented, true);
  assert.deepEqual(traversals, [-1, -2]);
});

test('sound starts on a cue and both controls share the persisted mute preference', async () => {
  const source = await readFile(
    new URL('../public/terminal-audio.js', import.meta.url),
    'utf8',
  );
  const controls = [element(), element()];
  const handlers = new Map();
  const sounds = [];
  const param = () => ({
    value: 0,
    setValueAtTime: () => {},
    exponentialRampToValueAtTime: () => {},
  });
  const node = () => ({ connect: () => {}, disconnect: () => {} });
  let created = 0;
  let stored = 'on';
  let audio;
  class AudioContext {
    state = 'running';
    currentTime = 0;
    destination = node();
    constructor() {
      created++;
      audio = this;
    }
    createGain() {
      return { ...node(), gain: param() };
    }
    createOscillator() {
      return {
        ...node(),
        frequency: param(),
        start() {
          sounds.push(this.frequency.value);
        },
        stop() {},
      };
    }
  }
  runInNewContext(source, {
    window: {
      AudioContext,
      localStorage: {
        getItem: () => stored,
        setItem: (_key, value) => {
          stored = value;
        },
      },
    },
    document: {
      querySelector: (selector) =>
        selector.includes('a.reader-row') ? {} : null,
      querySelectorAll: () => controls,
      addEventListener: (type, handler) => handlers.set(type, handler),
    },
  });
  assert.equal(created, 0);
  const cue = (detail) => handlers.get('terminal:sound')({ detail });
  cue('hover');
  assert.equal(created, 0, 'hover waits until the sound engine is ready');
  handlers.get('click')({ target: {}, isTrusted: true });
  assert.equal(
    created,
    1,
    'an interaction in the standalone reader unlocks hover',
  );
  assert.deepEqual(sounds, []);
  cue('ready');
  assert.deepEqual(sounds, [329.63, 440, 587.33]);
  cue('hover');
  cue('hover');
  assert.deepEqual(sounds.slice(3), [760], 'fast sweeps play one short cue');
  audio.currentTime = 0.08;
  cue('hover');
  assert.deepEqual(sounds.slice(3), [760, 760]);
  controls[0].click();
  audio.currentTime = 0.16;
  cue('hover');
  cue('open');
  cue('language');
  assert.equal(sounds.length, 5);
  assert.equal(controls[1].getAttribute('aria-pressed'), 'false');
  assert.equal(stored, 'off');
  controls[1].click();
  cue('open');
  assert.deepEqual(sounds.slice(5), [520, 440, 610]);
  assert.equal(controls[0].getAttribute('aria-pressed'), 'true');
  assert.equal(stored, 'on');
  assert.equal(created, 1);
  cue('language');
  assert.deepEqual(sounds.slice(-2), [587.33, 783.99]);

  const child = {};
  const row = { contains: (target) => target === child };
  const hover = (pointerType, relatedTarget) =>
    handlers.get('pointerover')({
      pointerType,
      relatedTarget,
      target: { closest: () => row },
    });
  audio.currentTime = 0.24;
  const before = sounds.length;
  hover('touch', null);
  hover('mouse', child);
  assert.equal(sounds.length, before);
  hover('mouse', null);
  assert.deepEqual(sounds.slice(before), [760]);
});

test('the Life and Reading windows relay mouse hover to the cabinet audio', async () => {
  const source = await readFile(
    new URL('../public/terminal-audio.js', import.meta.url),
    'utf8',
  );
  const handlers = new Map();
  const events = [];
  const parent = { dispatchEvent: (event) => events.push(event) };
  const row = { contains: () => false };
  for (const kind of [
    '.life-folders a',
    '.life-entry a',
    '.reader-sources a.reader-row',
  ]) {
    runInNewContext(source, {
      window: { frameElement: { ownerDocument: parent } },
      document: {
        documentElement: { hasAttribute: (name) => name === 'data-pc-frame' },
        addEventListener: (type, handler) => handlers.set(type, handler),
      },
      CustomEvent: class {
        constructor(type, { detail }) {
          Object.assign(this, { type, detail });
        }
      },
    });
    const hover = handlers.get('pointerover');
    assert.ok(hover, 'each reader frame listens for pointer movement');
    hover({
      pointerType: 'touch',
      target: { closest: () => row },
      relatedTarget: null,
    });
    hover({
      pointerType: 'mouse',
      target: { closest: (selector) => (selector.includes(kind) ? row : null) },
      relatedTarget: null,
    });
  }
  assert.deepEqual(
    events.map(({ type, detail }) => [type, detail]),
    [
      ['terminal:sound', 'hover'],
      ['terminal:sound', 'hover'],
      ['terminal:sound', 'hover'],
    ],
  );
});

test('language selection prepares the reader without interrupting the confirmation sound', async () => {
  const source = await readFile(
    new URL('../public/language.js', import.meta.url),
    'utf8',
  );
  const root = { dataset: { readerPath: readerPath.source } };
  const handlers = new Map();
  const cues = [];
  const timers = new Map();
  const opened = [];
  const stored = new Map();
  const requests = [];
  let finishFetch;
  runInNewContext(source, {
    URL,
    AbortController,
    sessionStorage: { setItem: (key, value) => stored.set(key, value) },
    fetch: (path) => {
      requests.push(path);
      return new Promise((resolve) => {
        finishFetch = resolve;
      });
    },
    CustomEvent: class {
      constructor(type, { detail }) {
        Object.assign(this, { type, detail });
      }
    },
    location: {
      href: 'http://example.test/',
      origin: 'http://example.test',
      assign: (href) => opened.push(href),
    },
    window: {
      setTimeout: (run, delay) => timers.set(delay, run),
      clearTimeout: () => {},
      addEventListener: () => {},
    },
    document: {
      documentElement: root,
      body: { dataset: { desktopView: 'home' } },
      addEventListener: (type, handler) => handlers.set(type, handler),
      dispatchEvent: (event) => cues.push(event.detail),
    },
  });
  const link = {
    href: 'http://example.test/zh/?panel=blog%2Fagent-rsi%2F&spot=0.45',
  };
  const event = {
    button: 0,
    target: { closest: () => link },
    preventDefault() {
      this.defaultPrevented = true;
    },
  };
  handlers.get('click')(event);
  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(cues, ['language']);
  assert.equal(root.dataset.languageChange, 'out');
  assert.equal(opened.length, 0);
  assert.deepEqual(requests, ['/zh/blog/agent-rsi/']);
  timers.get(180)();
  assert.equal(opened.length, 0);
  finishFetch({
    ok: true,
    text: async () => '<article>Translated article</article>',
  });
  await new Promise(setImmediate);
  const destination = new URL(opened[0]);
  assert.equal(destination.pathname, '/zh/');
  assert.equal(destination.searchParams.get('panel'), 'blog/agent-rsi/');
  assert.equal(destination.searchParams.get('spot'), '0.45');
  assert.equal(destination.searchParams.get('switch'), '1');
  assert.equal(
    JSON.parse(stored.get('rcm-language-panel')).path,
    '/zh/blog/agent-rsi/',
  );
});

test('the boot cue starts the local media track and mute stops it', async () => {
  const source = await readFile(
    new URL('../public/terminal-audio.js', import.meta.url),
    'utf8',
  );
  const media = {
    dataset: { bootAudio: '/rcm-startup.wav' },
    paused: true,
    currentTime: 0,
    plays: 0,
    play() {
      this.paused = false;
      this.plays++;
      return Promise.resolve();
    },
    pause() {
      this.paused = true;
    },
  };
  const toggle = element();
  const handlers = new Map();
  runInNewContext(source, {
    window: {
      localStorage: { getItem: () => 'on', setItem: () => {} },
      setTimeout,
      clearTimeout,
    },
    document: {
      querySelector: () => media,
      querySelectorAll: () => [toggle],
      addEventListener: (type, handler) => handlers.set(type, handler),
    },
  });
  const cue = (detail) => handlers.get('terminal:sound')({ detail });
  assert.equal(media.plays, 0);
  assert.equal(media.src, undefined);
  cue('boot');
  assert.equal(media.src, media.dataset.bootAudio);
  assert.equal(media.plays, 1);
  assert.equal(media.paused, false);
  media.currentTime = 1;
  cue('boot-stop');
  assert.equal(media.currentTime, 0);
  assert.equal(media.paused, true);
  cue('boot');
  toggle.click();
  assert.equal(media.paused, true);
  cue('boot');
  assert.equal(media.plays, 2);
});
