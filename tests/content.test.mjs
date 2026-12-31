import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';

const read = (file) => readFile(new URL('../' + file, import.meta.url), 'utf8');
const page = (path) => read('dist/' + path + 'index.html');
const main = (html) => html.split('<main')[1].split('</main>')[0];
const match = (html, re) => Array.from(html.matchAll(re), (m) => m[1]);
const decode = (value) =>
  value
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
const files = async (folder) =>
  (
    await readdir(new URL('../src/content/' + folder + '/', import.meta.url), {
      recursive: true,
    })
  ).filter((f) => f.endsWith('.md'));
async function data(file) {
  const text = await read('src/content/' + file);
  const [, header] = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/) ?? [];
  assert.ok(header, file);
  return parse(header);
}

test('article folders keep media in assets/ beside the manuscripts', async () => {
  const slugs = new Set(
    (await files('articles')).map((file) => file.split('/')[0]),
  );
  for (const slug of slugs) {
    const folder = new URL(
      '../src/content/articles/' + slug + '/',
      import.meta.url,
    );
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      if (entry.isDirectory() && entry.name === 'assets') continue;
      assert.ok(
        entry.isFile() && entry.name.endsWith('.md'),
        slug + ': move ' + entry.name + ' into assets/',
      );
    }
  }
});

test('published manuscripts, both archives, translations and the sitemap agree', async () => {
  const articles = new Map(),
    notes = new Map(),
    noteLinks = new Map(),
    drafts = new Set();
  for (const file of await files('articles')) {
    const [slug, lang] = file.split('/');
    const meta = await data('articles/' + file);
    if (meta.draft) drafts.add(slug);
    const article = articles.get(slug) ?? {};
    if (meta.date) article.date = meta.date;
    if (meta.project) article.project = meta.project;
    if (meta.related) article.related = meta.related;
    if (meta.sources) article.sources = meta.sources;
    article[lang] = meta.title;
    articles.set(slug, article);
  }
  for (const slug of drafts) articles.delete(slug);
  for (const file of await files('notes')) {
    const meta = await data('notes/' + file);
    if (!meta.draft) {
      const id = file.slice(0, -3);
      notes.set(id, meta.date);
      if (meta.link) noteLinks.set(id, meta.link.url);
    }
  }
  const chartValues = new Map();
  const sitemap = await read('dist/sitemap.xml');
  const paths = new Set(
    match(sitemap, /<loc>([^<]+)<\/loc>/g).map((url) => new URL(url).pathname),
  );
  const dates = (entries) => entries.sort().reverse();
  for (const lang of ['en', 'zh']) {
    const base = lang === 'en' ? '' : 'zh/';
    const opposite = lang === 'en' ? 'zh/' : '';
    const newest = (entries, limit) =>
      Array.from(entries)
        .sort(
          ([a, dateA], [b, dateB]) =>
            dateB.localeCompare(dateA) || a.localeCompare(b),
        )
        .slice(0, limit)
        .map(([id]) => id);
    const latestPosts = newest(
      [...articles].map(([id, meta]) => [id, meta.date]),
      4,
    );
    const latestNotes = newest(notes, 2);
    const home = main(await page(base));
    assert.deepEqual(match(home, /<a class="home-entry" href="([^"]+)"/g), [
      ...latestPosts.map((slug) => '/' + base + 'blog/' + slug + '/'),
      ...latestNotes.map((id) => '/' + base + 'journal/#' + id),
    ]);
    for (const mode of ['', 'arcade/']) {
      const prefix = base + mode;
      const hrefs = [...articles.keys()]
        .map((slug) => '/' + prefix + 'blog/' + slug + '/')
        .sort();
      for (const route of ['blog/', 'blog/articles/', 'journal/']) {
        const stream = main(await page(prefix + route));
        const hasNotes = route !== 'blog/articles/',
          hasPosts = route !== 'journal/';
        assert.deepEqual(
          match(stream, /<a class="reader-row" href="([^"]+)"/g).sort(),
          hasPosts ? hrefs : [],
          route,
        );
        assert.deepEqual(
          match(
            stream,
            /<article[^>]* id="([^"]+)"[^>]*data-note-document/g,
          ).sort(),
          hasNotes ? [...notes.keys()].sort() : [],
          route,
        );
        if (hasNotes) {
          const ids = match(stream, /\bid="([^"]+)"/g);
          assert.equal(
            new Set(ids).size,
            ids.length,
            route + ' duplicate fragment id',
          );
          const linked = Array.from(
            stream.matchAll(
              /<article class="blog-note" id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g,
            ),
          );
          assert.equal(linked.length, notes.size);
          for (const [, id, body] of linked) {
            const url = noteLinks.get(id);
            const target = url?.startsWith('/')
              ? '/' + (url === '/arcade/' ? base : prefix) + url.slice(1)
              : url;
            if (target?.startsWith('/'))
              assert.ok(
                paths.has('/' + base + url.slice(1)),
                id + ' links to an unknown page',
              );
            const sources = match(
              body,
              /<a class="reader-note-source" href="([^"]+)"/g,
            );
            assert.deepEqual(sources.map(decode), target ? [target] : [], id);
          }
        }
        const expected = dates([
          ...(hasPosts ? [...articles.values()].map((a) => a.date) : []),
          ...(hasNotes ? new Set(notes.values()) : []),
        ]);
        assert.deepEqual(
          match(stream, /<time datetime="([^"]+)"/g),
          expected,
          route,
        );
        assert.deepEqual(match(stream, /<h2>(\d{4})<\/h2>/g), [
          ...new Set(expected.map((date) => date.slice(0, 4))),
        ]);
        for (const [, label] of stream.matchAll(
          /<div class="blog-day"[^>]*>(.*?)<\/div>/g,
        ))
          assert.match(label, /^<time [^>]+>[^<]+<\/time>$/);
      }
      for (const slug of drafts)
        assert.ok(!paths.has('/' + prefix + 'blog/' + slug + '/'));
      for (const [slug, article] of articles) {
        const route = 'blog/' + slug + '/';
        assert.equal(paths.has('/' + prefix + route), mode === '', slug);
        const html = await page(prefix + route);
        assert.equal(
          html.includes('class="desktop-window desktop-document"'),
          Boolean(mode),
          prefix + route,
        );
        assert.ok(
          html.includes('hreflang="' + (lang === 'en' ? 'zh-CN' : 'en') + '"'),
          slug,
        );
        assert.ok(
          html.includes('href="/' + opposite + mode + route + '"'),
          slug,
        );
        if (article.project) {
          const projectRoute = prefix + 'projects/' + article.project + '/';
          const project = main(await page(projectRoute));
          assert.ok(
            main(html).includes('href="/' + projectRoute + '"'),
            route + ' missing project',
          );
          assert.ok(
            project.includes('href="/' + prefix + route + '"'),
            projectRoute + ' missing ' + slug,
          );
        }
        const title = html.match(/<h1>([^<]*)<\/h1>/)?.[1];
        assert.equal(decode(title ?? ''), article[lang + '.md'].trim(), slug);
        const intro = html.match(
          /<header class="page-intro">([\s\S]+?)<\/header>/,
        )?.[1];
        assert.ok(
          intro?.includes('<time datetime="' + article.date + '">'),
          slug,
        );
        assert.match(intro, /<\/time>\s*<\/p>/);
        assert.ok(html.includes('class="post-body"'), slug);
        const body = html
          .split('<div class="post-body">')[1]
          .split('</article>')[0];
        assert.doesNotMatch(body, /language-chart/);
        const links =
          body.match(
            /<a\b[^>]*href="\/(?:zh\/)?(?:arcade\/)?blog\/[^"]+"[^>]*>/g,
          ) ?? [];
        for (const link of links) {
          assert.doesNotMatch(link, /target="_blank"/, prefix + route);
          assert.ok(
            link.includes('href="/' + prefix + 'blog/'),
            prefix + route,
          );
        }
        assert.deepEqual(
          match(
            body.split('<nav class="post-sources"')[1]?.split('</nav>')[0] ??
              '',
            /href="([^"]+)"/g,
          ),
          (article.related ?? []).map(
            (id) => '/' + prefix + 'blog/' + id + '/',
          ),
          prefix + route,
        );
        for (const img of match(
          body,
          /<figure class="post-art">(<img [^>]*>)/g,
        )) {
          assert.match(img, /alt="[^"]*[^\s"][^"]*"/, route);
          assert.match(img, /width="[1-9]\d*"/, route);
          assert.match(img, /height="[1-9]\d*"/, route);
          const src = img.match(/src="(\/_astro\/[^"]+)"/)?.[1];
          assert.ok(src, route + ' missing a local image');
          await access(new URL('../dist' + src, import.meta.url));
        }
        const charts = match(
          body,
          /<figure class="post-fig">([\s\S]*?)<\/figure>/g,
        ).map((fig) => match(fig, /<dd>([^<]+)<\/dd>/g));
        if (chartValues.has(slug))
          assert.deepEqual(
            charts,
            chartValues.get(slug),
            route + ' inconsistent data',
          );
        else chartValues.set(slug, charts);
        const sources =
          html
            .split('<section class="post-sources">')[1]
            ?.split('</section>')[0] ?? '';
        assert.deepEqual(
          match(sources, /href="([^"]+)"/g).map(decode),
          article.sources?.map((source) => source.url) ?? [],
          slug,
        );
      }
    }
  }
});

test('local links and assets resolve in the Pages output, including nested pages', async () => {
  const files = await readdir(new URL('../dist/', import.meta.url), {
    recursive: true,
  });
  const outputs = new Set(files);
  const documents = new Map();
  for (const file of files.filter((name) => name.endsWith('.html')))
    documents.set(file, await read('dist/' + file));
  for (const [file, html] of documents) {
    for (const link of match(
      html,
      /<(?:a|img|script|link|source|audio)\b[^>]*?\s(?:href|src|data-boot-audio)="([^"]+)"/g,
    )) {
      const target = new URL(decode(link), 'https://local.test/' + file);
      if (target.origin !== 'https://local.test') continue;
      const path = decodeURIComponent(target.pathname.slice(1));
      const destination =
        path.endsWith('/') || !path ? path + 'index.html' : path;
      const label = file + ' links to ' + link;
      assert.ok(outputs.has(destination), label);
      const document = documents.get(destination);
      if (target.hash && document) {
        const fragment = decodeURIComponent(target.hash.slice(1));
        assert.ok(
          document.includes(' id="' + fragment + '"') ||
            document.includes('data-arcade-signal="#' + fragment + '"'),
          label,
        );
      }
    }
  }
});
