import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  captureReadingPosition,
  restoreReadingPosition,
} from '../src/scripts/reading-position.ts';

function articleView(blocks, scrollTop = 0) {
  const viewport = {
    scrollTop,
    scrollHeight: 1800,
    clientHeight: 300,
    getBoundingClientRect: () => ({ top: 100 }),
  };
  const element = (tagName, start, height) => ({
    tagName,
    getBoundingClientRect() {
      const top = 100 + start - viewport.scrollTop;
      return { top, bottom: top + height, height };
    },
  });
  const body = { children: blocks.map((block) => element(...block)) };
  const paper = {
    children: [element('HEADER', 40, 72), body],
    querySelector: () => body,
  };
  const app = {
    querySelector: (selector) =>
      selector === '.reader-toolbar' ? { offsetHeight: 40 } : paper,
  };
  return { viewport, app };
}

const original = [
  ['P', 125, 50],
  ['H2', 210, 30],
  ['P', 250, 120],
  ['P', 390, 120],
  ['H2', 540, 30],
  ['P', 590, 170],
];

test('language switch maps the same paragraph and offset across different text heights', () => {
  const source = articleView(original, 398);
  const target = articleView([
    ['P', 125, 80],
    ['H2', 240, 42],
    ['P', 295, 140],
    ['P', 460, 200],
    ['H2', 695, 30],
    ['P', 750, 230],
  ]);
  const spot = captureReadingPosition(source.app, source.viewport);
  restoreReadingPosition(target.app, spot, target.viewport);
  assert.equal(target.viewport.scrollTop, 508);
});

test('a changed paragraph count falls back to the same section, not the same page percentage', () => {
  const source = articleView(original, 398);
  const target = articleView([
    ['P', 125, 80],
    ['H2', 240, 42],
    ['P', 295, 365],
    ['H2', 695, 30],
    ['P', 750, 230],
  ]);
  restoreReadingPosition(
    target.app,
    captureReadingPosition(source.app, source.viewport),
    target.viewport,
  );
  assert.equal(target.viewport.scrollTop, 524);
});

test('an unknown paragraph in a reading link falls back to the recorded section', () => {
  const target = articleView(original);
  restoreReadingPosition(target.app, '0.4:3:1:0.5:3:9:0.2', target.viewport);
  assert.equal(target.viewport.scrollTop, 308);
});
