import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createDraft } from '../scripts/draft.mjs';

test('drafts start hidden and never overwrite an article or note', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'writing-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'articles'));
  await mkdir(join(dir, 'notes'));
  for (const kind of ['article', 'note']) {
    const paths = await createDraft(kind, 'day-one', dir);
    const expected =
      kind === 'article'
        ? ['articles/day-one/en.md', 'articles/day-one/zh.md']
        : ['notes/day-one.md'];
    assert.deepEqual(
      paths,
      expected.map((file) => join(dir, file)),
    );
    if (kind === 'article') {
      const placeholder = join(
        dir,
        'articles',
        'day-one',
        'assets',
        '.gitkeep',
      );
      assert.equal(await readFile(placeholder, 'utf8'), '');
    }
    const original = await readFile(paths[0], 'utf8');
    assert.match(original, /^draft: true$/m);
    assert.match(original, /^date: '\d{4}-\d{2}-\d{2}'$/m);
    await assert.rejects(createDraft(kind, 'day-one', dir), { code: 'EEXIST' });
    assert.equal(await readFile(paths[0], 'utf8'), original);
  }
  for (const [kind, slug] of [
    ['article', 'articles'],
    ['note', '../test'],
    ['article', 'UPPER'],
    ['post', 'x'],
    ['note', undefined],
  ]) {
    await assert.rejects(createDraft(kind, slug, dir), /Usage/);
  }
});
