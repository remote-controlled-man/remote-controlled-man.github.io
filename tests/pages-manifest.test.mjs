import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pagesManifest } from '../scripts/pages-manifest.mjs';
import { articles } from './manuscripts.mjs';

test('the live check follows changed artwork into both languages and layouts', () => {
  const image = /\]\(\.\/assets\/([a-z0-9_-]+)\.(\w+)/;
  const [slug, post] = [...articles].find(([, p]) => image.test(p.en.body));
  const [, name, ext] = post.en.body.match(image);
  const files = pagesManifest([
    'src/content/articles/' + slug + '/assets/' + name + '.' + ext,
    'src/content/articles/removed/en.md',
    'src/content/notes/hello.md',
  ]);
  for (const root of ['/', '/zh/', '/arcade/', '/zh/arcade/']) {
    for (const suffix of ['', 'blog/', 'journal/', 'blog/' + slug + '/'])
      assert.ok(files[root + suffix], root + suffix);
    assert.ok(!files[root + 'blog/removed/']);
    for (const id of articles.keys())
      if (id !== slug) assert.ok(!files[root + 'blog/' + id + '/']);
  }
  const paths = Object.keys(files);
  assert.ok(paths.some((path) => path.endsWith('.js')));
  assert.ok(paths.some((path) => path.endsWith('.css')));
  assert.ok(paths.some((path) => path.startsWith('/_astro/' + name + '.')));
});
