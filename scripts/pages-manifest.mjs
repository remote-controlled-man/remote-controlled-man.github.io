import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { changedFiles } from './check-scope.mjs';

const digest = (data) => createHash('sha256').update(data).digest('hex');

export function pagesManifest(changes) {
  const routes = new Set(['', 'blog/']);
  const articles = new Set();
  for (const path of changes) {
    const slug = path.match(/^src\/content\/articles\/([a-z0-9-]+)\//)?.[1];
    if (slug) articles.add(slug);
    if (path.startsWith('src/content/notes/')) routes.add('journal/');
  }
  // A manual release or a missing baseline can cover more than one push.
  if (!changes.length) {
    routes.add('journal/');
    for (const slug of readdirSync('src/content/articles')) articles.add(slug);
  }
  for (const slug of articles) {
    if (existsSync(`dist/blog/${slug}/index.html`)) routes.add(`blog/${slug}/`);
  }

  const files = {};
  for (const root of ['/', '/zh/', '/arcade/', '/zh/arcade/']) {
    for (const route of routes) {
      const path = root + route;
      const html = readFileSync('dist' + path + 'index.html', 'utf8');
      files[path] = digest(html);
      const assets =
        /<(?:img|link|script)\b[^>]*?\s(?:src|href)="(\/(?:_astro\/[\w.-]+|[\w.-]+\.(?:js|css)))"/g;
      for (const [, url] of html.matchAll(assets)) {
        files[url] ??= digest(readFileSync('dist' + url));
      }
    }
  }
  return files;
}

if (import.meta.main) {
  const { LAST_SUCCESS_SHA, GITHUB_SHA } = process.env;
  const files = pagesManifest(changedFiles(LAST_SUCCESS_SHA));
  writeFileSync('dist/revision.txt', GITHUB_SHA);
  files['/revision.txt'] = digest(GITHUB_SHA);
  console.log('manifest=' + JSON.stringify(files));
}
