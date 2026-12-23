import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentOnly } from '../scripts/check-scope.mjs';

test('only manuscripts and their own image assets can use the short CI path', () => {
  const post = 'src/content/articles/hello-world/zh.md',
    note = 'src/content/notes/hello.md';
  const assets = 'src/content/articles/hello-world/assets/';
  assert.equal(contentOnly([post, note]), true);
  for (const ext of ['svg', 'png', 'jpg', 'jpeg', 'webp', 'avif'])
    assert.equal(contentOnly([assets + 'plot-01_zh.' + ext]), true, ext);
  assert.equal(
    contentOnly([
      post,
      assets + '.gitkeep',
      assets + 'trace.svg',
      assets + 'capture.webp',
    ]),
    true,
  );
  for (const batch of [
    [],
    [post, 'src/content/articles/hello-world/trace.svg'],
    [post, 'src/content/articles/hello-world/plugin.js'],
    [post, assets + 'plot.svg.js'],
    [post, assets + '../other.svg'],
    [post, assets + 'en.md'],
    [note, 'src/content/notes/hello/assets/trace.svg'],
    [assets + 'trace.svg', 'scripts/draft.mjs'],
    [post, 'src/components/Journal.astro'],
    [note, 'src/styles/reader.css'],
    [post, 'src/content.config.ts'],
    ['src/content/articles/hello/en.mdx'],
    ['README.md'],
    ['.github/workflows/pages.yml'],
  ]) {
    assert.equal(contentOnly(batch), false);
  }
});
