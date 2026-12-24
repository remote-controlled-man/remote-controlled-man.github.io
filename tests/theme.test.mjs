import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

async function browser({
  saved = null,
  systemDark = false,
  blocked = false,
  lang = 'en',
  cabinet = false,
} = {}) {
  const source = await readFile(
    new URL('../public/theme.js', import.meta.url),
    'utf8',
  );
  const attributes = new Map();
  const buttonAttributes = new Map();
  const browserChrome = new Map();
  const events = {};
  const artRequests = [];
  const timers = new Set();
  const button = {
    hidden: true,
    setAttribute: (key, value) => buttonAttributes.set(key, value),
    addEventListener: (name, handler) => {
      events[name] = handler;
    },
  };
  const document = {
    documentElement: {
      lang,
      setAttribute: (key, value) => attributes.set(key, value),
      toggleAttribute: (key, present) =>
        present ? attributes.set(key, '') : attributes.delete(key),
    },
    currentScript: {
      dataset: cabinet
        ? {
            arcadeLight:
              '/signal-room-day.jpg /arcade-waterfront-day.webp /arcade-room-foreground-day.webp /arcade-passenger-ferry-day.webp',
            arcadeDark:
              '/signal-room-dusk.jpg /arcade-waterfront-night.webp /arcade-room-foreground-night.webp /arcade-passenger-ferry-night.webp',
          }
        : {},
    },
    readyState: 'complete',
    querySelector: (selector) =>
      selector === '.theme-toggle'
        ? button
        : {
            setAttribute: (key, value) => browserChrome.set(key, value),
          },
  };
  const storage = {
    getItem: () => {
      if (blocked) throw new Error('Storage unavailable');
      return saved;
    },
    setItem: (_key, value) => {
      if (blocked) throw new Error('Storage unavailable');
      saved = value;
    },
  };
  runInNewContext(source, {
    document,
    Image: class {
      decode() {
        return new Promise((resolve, reject) => {
          artRequests.push({ src: this.src, resolve, reject });
        });
      }
    },
    window: {
      localStorage: storage,
      setTimeout: (callback) => {
        timers.add(callback);
        return callback;
      },
      clearTimeout: (callback) => timers.delete(callback),
      matchMedia: () => ({ matches: systemDark, addEventListener: () => {} }),
    },
  });
  return {
    attributes,
    buttonAttributes,
    browserChrome,
    button,
    events,
    artRequests,
    timers,
    stored: () => saved,
  };
}

test('a saved theme overrides the system preference and the button persists the next choice', async () => {
  const page = await browser({ saved: 'light', systemDark: true });
  assert.equal(page.attributes.get('data-theme'), 'light');
  assert.equal(page.button.hidden, false);
  assert.equal(page.buttonAttributes.get('data-crossing'), 'light');
  assert.equal(page.browserChrome.get('content'), '#eeeaf9');
  page.events.click();
  assert.equal(page.attributes.get('data-theme'), 'dark');
  assert.equal(page.stored(), 'dark');
  assert.equal(page.buttonAttributes.get('data-crossing'), 'dark');
  assert.equal(page.browserChrome.get('content'), '#100e22');
  assert.equal(page.buttonAttributes.get('aria-pressed'), 'true');
  assert.equal(
    page.buttonAttributes.get('aria-label'),
    'Dark · Switch to light theme',
  );
});

test('the cabinet switches the theme only when its destination artwork is ready', async () => {
  const page = await browser({ cabinet: true, saved: 'light' });
  assert.equal(page.attributes.has('data-arcade-theme-blend'), false);
  const switching = page.events.click();
  assert.equal(page.attributes.get('data-theme'), 'light');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), false);
  assert.deepEqual(
    page.artRequests.map(({ src }) => src),
    [
      '/signal-room-dusk.jpg',
      '/arcade-waterfront-night.webp',
      '/arcade-room-foreground-night.webp',
      '/arcade-passenger-ferry-night.webp',
    ],
  );
  page.artRequests[0].resolve();
  await Promise.resolve();
  assert.equal(page.attributes.get('data-theme'), 'light');
  page.artRequests[1].resolve();
  await Promise.resolve();
  assert.equal(page.attributes.get('data-theme'), 'light');
  page.artRequests[2].resolve();
  await Promise.resolve();
  assert.equal(page.attributes.get('data-theme'), 'light');
  page.artRequests[3].resolve();
  await switching;
  assert.equal(page.attributes.get('data-theme'), 'dark');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), true);
  assert.equal(page.stored(), 'dark');
});

test('a second click can cancel a scene change while artwork is loading', async () => {
  const page = await browser({ cabinet: true, saved: 'light' });
  const switching = page.events.click();
  await page.events.click();
  for (const { resolve } of page.artRequests) resolve();
  await switching;
  assert.equal(page.attributes.get('data-theme'), 'light');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), false);
  assert.equal(page.stored(), 'light');
});

test('theme switching remains usable when storage is blocked and labels match the page language', async () => {
  const page = await browser({
    blocked: true,
    systemDark: true,
    lang: 'zh-CN',
  });
  assert.equal(page.attributes.get('data-theme'), 'dark');
  assert.equal(
    page.buttonAttributes.get('aria-label'),
    '深色 · 切换到浅色主题',
  );
  page.events.click();
  assert.equal(page.attributes.get('data-theme'), 'light');
  assert.equal(
    page.buttonAttributes.get('aria-label'),
    '浅色 · 切换到深色主题',
  );
});

test('the cabinet can switch themes when artwork requests stall', async () => {
  const page = await browser({ cabinet: true, saved: 'light' });
  const switching = page.events.click();
  assert.equal(page.attributes.get('data-theme'), 'light');
  assert.equal(page.timers.size, 1);
  for (const deadline of [...page.timers]) deadline();
  await switching;
  assert.equal(page.attributes.get('data-theme'), 'dark');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), false);
  assert.equal(page.timers.size, 0);
  assert.equal(page.stored(), 'dark');
  assert.equal(page.attributes.get('data-arcade-scene'), 'light');
  for (const { resolve } of page.artRequests) resolve();
  await new Promise(setImmediate);
  assert.equal(page.attributes.get('data-arcade-scene'), 'dark');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), true);
});

test('late artwork cannot override a newer choice after the controls switched', async () => {
  const page = await browser({ cabinet: true, saved: 'light' });
  const switching = page.events.click();
  for (const deadline of page.timers) deadline();
  await switching;
  await page.events.click();
  for (const { resolve } of page.artRequests) resolve();
  await new Promise(setImmediate);
  assert.equal(page.attributes.get('data-theme'), 'light');
  assert.equal(page.attributes.get('data-arcade-scene'), 'light');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), false);
});

test('a failed layer leaves the old scene intact and can be retried', async () => {
  const page = await browser({ cabinet: true, saved: 'light' });
  const switching = page.events.click();
  page.artRequests[0].reject(new Error('Image unavailable'));
  await switching;
  assert.equal(page.attributes.get('data-arcade-scene'), 'light');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), false);
  await page.events.click();
  const retry = page.events.click();
  assert.equal(page.artRequests.length, 8);
  for (const { resolve } of page.artRequests) resolve();
  await retry;
  assert.equal(page.attributes.get('data-arcade-scene'), 'dark');
  assert.equal(page.attributes.has('data-arcade-theme-blend'), true);
});
