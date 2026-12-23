import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relayLevels, tracePulse } from '../src/scripts/relay-route.ts';

function turn(board, coordinates) {
  const edited = [...board];
  for (const [row, column] of coordinates) {
    const tiles = [...edited[row]];
    assert.ok(tiles[column] === 's' || tiles[column] === 'b');
    tiles[column] = tiles[column] === 's' ? 'b' : 's';
    edited[row] = tiles.join('');
  }
  return edited;
}

test('a pulse shows the path that failed, then reaches the receiver after two turns', () => {
  const { board } = relayLevels[0];
  const first = tracePulse(board);
  assert.equal(first.result, 'edge');
  assert.deepEqual(
    first.path.map(({ cell }) => cell),
    [24, 25, 26, 32],
  );

  const solved = tracePulse(
    turn(board, [
      [4, 2],
      [1, 2],
    ]),
  );
  assert.equal(solved.result, 'clear');
  assert.deepEqual(
    solved.path.map(({ cell }) => cell),
    [24, 25, 26, 20, 14, 8, 9, 10, 11],
  );
  assert.equal(solved.path[2].exit, 'up');
});

test('the second board requires its relay and distinguishes hitting a wall', () => {
  const { board } = relayLevels[1];
  const solved = tracePulse(
    turn(board, [
      [5, 4],
      [1, 4],
      [1, 1],
      [4, 1],
    ]),
  );
  assert.equal(solved.result, 'clear');
  assert.deepEqual(solved.charged, [22]);
  assert.equal(tracePulse(['>#E']).result, 'wall');
});

test('the shortcut cannot skip the relays, and the detour has two working endings', () => {
  const { board } = relayLevels[2];
  const shortcut = tracePulse(board);
  assert.equal(shortcut.result, 'needs-relays');
  assert.deepEqual(shortcut.charged, []);

  const detour = turn(board, [
    [3, 1],
    [5, 1],
    [5, 4],
  ]);
  const right = tracePulse(detour);
  const left = tracePulse(turn(detour, [[2, 4]]));
  for (const route of [right, left]) {
    assert.equal(route.result, 'clear');
    assert.deepEqual(route.charged, [32, 28]);
  }
  assert.notDeepEqual(right.path, left.path);
});
