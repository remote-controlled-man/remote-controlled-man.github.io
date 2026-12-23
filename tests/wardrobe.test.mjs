import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  defaultOutfit,
  readOutfit,
  shuffleOutfit,
  wardrobe,
} from '../src/data/wardrobe.ts';

test('a saved look preserves each valid choice and falls back for missing or retired options', () => {
  assert.deepEqual(
    readOutfit(
      '{"hair":"crop","hat":"retired","skin":"deep","shoes":"gum","extra":"ignored"}',
    ),
    {
      ...defaultOutfit,
      hair: 'crop',
      skin: 'deep',
      shoes: 'gum',
    },
  );
  assert.deepEqual(readOutfit('{broken'), defaultOutfit);
  assert.deepEqual(readOutfit('null'), defaultOutfit);
  assert.deepEqual(readOutfit(null), defaultOutfit);
});

test('a shuffled look has a selectable option in every category and changes the current look', () => {
  const outfit = shuffleOutfit(defaultOutfit, () => 0);
  assert.notDeepEqual(outfit, defaultOutfit);
  for (const category of wardrobe) {
    assert.ok(
      category.options.some((option) => option.id === outfit[category.id]),
    );
  }
  assert.deepEqual(readOutfit(JSON.stringify(outfit)), outfit);
});

test('the main menu opens the seven-category wardrobe in both languages', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const [path, title] of [
    ['arcade/index.html', 'Character Select'],
    ['zh/arcade/index.html', '换个造型'],
  ]) {
    const page = await readFile(
      new URL('../dist/' + path, import.meta.url),
      'utf8',
    );
    const triggers = [
      ...page.matchAll(/<button[^>]+data-wardrobe-open[^>]*>/g),
    ];
    assert.equal(triggers.length, 1);
    assert.match(triggers[0][0], /aria-controls="arcade-wardrobe"/);
    const [menu] =
      page.match(/<nav[^>]*data-arcade-stage[^>]*>[\s\S]*?<\/nav>/) ?? [];
    assert.ok(menu?.includes(triggers[0][0]));
    const dialog = page.match(
      /<dialog[^>]*id="arcade-wardrobe"[^>]*>([\s\S]*?)<\/dialog>/,
    )?.[1];
    assert.ok(dialog?.includes(title));
    assert.match(
      dialog,
      /class="wardrobe-actor"[^>]*><span class="arcade-figure"/,
    );
    for (const category of wardrobe) {
      assert.equal(
        [...dialog.matchAll(new RegExp(`name="${category.id}"`, 'g'))].length,
        category.options.length,
      );
    }
  }
});

test('every equipment card in character select has a pixel preview', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const path of ['arcade/index.html', 'zh/arcade/index.html']) {
    const page = await readFile(
      new URL('../dist/' + path, import.meta.url),
      'utf8',
    );
    const dialog = page.match(
      /<dialog[^>]*id="arcade-wardrobe"[^>]*>([\s\S]*?)<\/dialog>/,
    )?.[1];
    assert.ok(dialog?.includes('role="tablist"'));
    assert.equal(
      [...dialog.matchAll(/<canvas[^>]+data-wardrobe-thumb/g)].length,
      wardrobe.reduce((total, slot) => total + slot.options.length, 0),
    );
    assert.equal(
      [...dialog.matchAll(/role="tabpanel"/g)].length,
      wardrobe.length,
    );
    assert.ok(wardrobe.find(({ id }) => id === 'top').options.length >= 8);
    assert.ok(wardrobe.find(({ id }) => id === 'pants').options.length >= 7);
  }
});

test('the redrawn pixel wardrobe changes the actual sprite for every saved part selection', async () => {
  const { paintSprite, spriteSheet } =
    await import('../src/data/signal-sprite.ts');
  const base = paintSprite(defaultOutfit);
  assert.equal(base.length, spriteSheet.width * spriteSheet.height * 4);
  assert.ok(base.some((value, i) => i % 4 === 3 && value === 255));
  for (const category of wardrobe) {
    const versions = category.options.map(({ id }) => {
      const outfit = { ...defaultOutfit, [category.id]: id };
      return Buffer.from(paintSprite(outfit)).toString('base64');
    });
    assert.equal(new Set(versions).size, versions.length, category.id);
  }
});

test('a long sleeve follows the arm and leaves the original hand intact', async () => {
  const { paintSprite, spriteSheet } =
    await import('../src/data/signal-sprite.ts');
  const { forearm, radioArm, width } = spriteSheet;
  const tee = paintSprite(defaultOutfit);
  const coat = paintSprite({ ...defaultOutfit, top: 'workcoat' });
  const pixel = (sheet, box, x, y) => {
    const start = ((box.y + y) * width + box.x + x) * 4;
    return [...sheet.subarray(start, start + 4)];
  };
  for (const [part, cuff, hand] of [
    [forearm, [12, 14], [10, 24]],
    [radioArm, [15, 21], [7, 15]],
  ]) {
    assert.notDeepEqual(pixel(tee, part, ...cuff), pixel(coat, part, ...cuff));
    assert.deepEqual(pixel(tee, part, ...hand), pixel(coat, part, ...hand));
    assert.equal(pixel(tee, part, ...hand)[3], 255);
  }
});
