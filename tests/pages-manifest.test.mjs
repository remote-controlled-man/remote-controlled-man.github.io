import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pagesManifest } from '../scripts/pages-manifest.mjs';

test('the live check follows changed artwork into both languages and layouts', () => {
  const files = pagesManifest([
    'src/content/articles/rsi-editor/assets/editors.svg',
    'src/content/articles/removed/en.md',
    'src/content/notes/hello.md',
  ]);
  for (const root of ['/', '/zh/', '/arcade/', '/zh/arcade/']) {
    for (const suffix of ['', 'blog/', 'journal/', 'blog/rsi-editor/'])
      assert.ok(files[root + suffix], root + suffix);
    assert.ok(!files[root + 'blog/removed/']);
    assert.ok(!files[root + 'blog/rua-rsi/']);
  }
  const paths = Object.keys(files);
  assert.ok(paths.some((path) => path.endsWith('.js')));
  assert.ok(paths.some((path) => path.endsWith('.css')));
  assert.ok(paths.some((path) => path.startsWith('/_astro/editors.')));
});
