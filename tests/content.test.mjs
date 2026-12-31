import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'yaml';
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';
import { articles, drafts, files, notes, newestFirst } from './manuscripts.mjs';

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
const normalize = (text) => text.replace(/\s+/g, ' ').trim();

const plain = (html) => normalize(decode(html));

const sitemap = await read('dist/sitemap.xml');
const paths = new Set(
  match(sitemap, /<loc>([^<]+)<\/loc>/g).map((url) => new URL(url).pathname),
);

function checkNote(id, body, date, lang, prefix) {
  const note = notes.get(id);
  assert.equal(note?.date, date, id);
  assert.equal(
    plain(body.match(/<h3>(.*?)<\/h3>/s)[1]),
    normalize(note[lang].title),
    id,
  );
  assert.deepEqual(
    match(body, /<p>(.*?)<\/p>/gs).map(plain),
    note[lang].paragraphs.map(normalize),
    id,
  );
  const url = note.link?.url;
  const base = lang === 'en' ? '' : 'zh/';
  const target = url?.startsWith('/')
    ? '/' + (url === '/arcade/' ? base : prefix) + url.slice(1)
    : url;
  if (target?.startsWith('/'))
    assert.ok(
      paths.has('/' + base + url.slice(1)),
      id + ' links to an unknown page',
    );
  assert.deepEqual(
    match(body, /<a class="reader-note-source" href="([^"]+)"/g).map(decode),
    target ? [target] : [],
    id,
  );
  if (note.link)
    assert.equal(
      plain(body.match(/<a class="reader-note-source"[^>]*>([^<]*)/)[1]),
      normalize(note.link.label[lang]),
      id,
    );
}

function checkArchive(stream, route, prefix, lang) {
  const hasNotes = route !== 'blog/articles/';
  const hasPosts = route !== 'journal/';
  const dates = [
    ...(hasPosts ? [...articles.values()].map((post) => post.date) : []),
    ...(hasNotes ? new Set([...notes.values()].map((note) => note.date)) : []),
  ]
    .sort()
    .reverse();
  const sections = [...stream.matchAll(/<h2>(\d{4})<\/h2>([\s\S]*?)<\/ol>/g)];
  assert.deepEqual(
    sections.map((m) => m[1]),
    [...new Set(dates.map((d) => d.slice(0, 4)))],
    route,
  );
  const label = new Intl.DateTimeFormat(lang, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const postLinks = [],
    noteIds = [],
    stamps = [];
  const ids = match(stream, /\bid="([^"]+)"/g);
  assert.equal(new Set(ids).size, ids.length, route + ' duplicate fragment id');
  for (const [, year, group] of sections) {
    for (const row of match(group, /<li>([\s\S]*?)<\/li>/g)) {
      const [, date, visible] =
        row.match(
          /<div class="blog-day"[^>]*><time datetime="([^"]+)">([^<]+)<\/time><\/div>/,
        ) ?? [];
      assert.equal(date?.slice(0, 4), year, prefix + route);
      assert.equal(visible, label.format(new Date(date)), date);
      stamps.push(date);
      const href = row.match(/<a class="reader-row" href="([^"]+)"/)?.[1];
      if (href) {
        postLinks.push(href);
        const post = articles.get(href.split('/').at(-2));
        assert.equal(post?.date, date, href);
        assert.equal(
          plain(row.match(/<strong>(.*?)<\/strong>/s)[1]),
          normalize(post[lang].title),
          href,
        );
        assert.equal(
          plain(row.match(/<p>(.*?)<\/p>/s)[1]),
          normalize(post[lang].summary),
          href,
        );
      }
      for (const [, id, body] of row.matchAll(
        /<article class="blog-note" id="([^"]+)"[^>]*data-note-document[^>]*>([\s\S]*?)<\/article>/g,
      )) {
        noteIds.push(id);
        checkNote(id, body, date, lang, prefix);
      }
    }
  }
  assert.deepEqual(stamps, dates, route);
  assert.deepEqual(
    postLinks,
    hasPosts
      ? newestFirst(articles).map(
          ([slug]) => '/' + prefix + 'blog/' + slug + '/',
        )
      : [],
    route,
  );
  assert.deepEqual(
    noteIds,
    hasNotes ? newestFirst(notes).map(([id]) => id) : [],
    route,
  );
}

// Parse the original Markdown without the site's figure or code-highlighting plugins.
async function expectedBody(markdown) {
  const images = [],
    charts = [];
  const parser = await createSatteriMarkdownProcessor({
    syntaxHighlight: false,
    mdastPlugins: [
      {
        name: 'manuscript-figures',
        image({ url, alt, title }) {
          images.push({ url, alt, caption: title ?? '' });
        },
        code({ lang, value }) {
          if (lang === 'chart') charts.push(parse(value, { maxAliasCount: 0 }));
        },
      },
    ],
  });
  const { code } = await parser.render(markdown);
  return {
    images,
    charts,
    code: code.replace(
      /<pre><code class="language-chart">[\s\S]*?<\/pre>/g,
      '',
    ),
  };
}

function textBlocks(html) {
  return [...html.matchAll(/<(p|h[1-6]|pre|li|td|th)\b[^>]*>([\s\S]*?)<\/\1>/g)]
    .map(([, tag, text]) => [tag, plain(text.replace(/<[^>]+>/g, ''))])
    .filter(([, text]) => text);
}

async function checkBody(body, expected, route) {
  assert.doesNotMatch(body, /href="https?:|language-chart/i, route);
  const text = body.replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/g, '');
  assert.deepEqual(textBlocks(text), textBlocks(expected.code), route);
  const illustrations = match(
    body,
    /<figure class="post-art">([\s\S]*?)<\/figure>/g,
  );
  assert.equal(
    illustrations.length,
    expected.images.length,
    route + ' illustrations',
  );
  for (const [index, figure] of illustrations.entries()) {
    const { url, alt, caption } = expected.images[index];
    const img = figure.match(/<img [^>]*>/)?.[0] ?? '';
    assert.match(url, /^\.\/assets\/[^/]+$/, route);
    assert.ok(alt?.trim(), route + ' missing alternative text for ' + url);
    assert.equal(decode(img.match(/alt="([^"]+)"/)?.[1] ?? ''), alt, route);
    assert.equal(
      plain(figure.match(/<figcaption>(.*?)<\/figcaption>/s)?.[1] ?? ''),
      normalize(caption),
      route,
    );
    assert.match(img, /width="[1-9]\d*"/, route);
    assert.match(img, /height="[1-9]\d*"/, route);
    const src = img.match(/src="(\/_astro\/[^"]+)"/)?.[1];
    const stem = url.slice('./assets/'.length, url.lastIndexOf('.'));
    assert.ok(
      src?.startsWith('/_astro/' + stem + '.'),
      route + ' missing ' + url,
    );
    await access(new URL('../dist' + src, import.meta.url));
  }
  const charts = match(body, /<figure class="post-fig">([\s\S]*?)<\/figure>/g);
  assert.equal(charts.length, expected.charts.length, route + ' charts');
  for (const [index, chart] of charts.entries()) {
    const { title, values, caption } = expected.charts[index];
    assert.equal(
      plain(chart.match(/<figcaption>(.*?)<\/figcaption>/s)[1]),
      normalize(title),
      route,
    );
    assert.deepEqual(
      match(chart, /<dt>(.*?)<\/dt>/gs).map(plain),
      Object.keys(values).map(normalize),
      route,
    );
    assert.deepEqual(
      match(chart, /<dd>(.*?)<\/dd>/gs),
      Object.values(values).map(String),
      route,
    );
    assert.equal(
      plain(chart.match(/<p>(.*?)<\/p>/s)?.[1] ?? ''),
      normalize(caption ?? ''),
      route,
    );
  }
}

test('article folders keep media in assets/ beside the manuscripts', async () => {
  const slugs = new Set(files('articles').map((file) => file.split('/')[0]));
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

test('only dated postscript sources may be newer than the article', () => {
  for (const [slug, article] of articles) {
    for (const { url, date, postscript } of article.sources ?? []) {
      if (postscript === true)
        assert.ok(
          date && date > article.date,
          slug + ': give the postscript source a later date: ' + url,
        );
      else if (date)
        assert.ok(
          date <= article.date,
          slug + ': ' + url + ' postdates ' + article.date,
        );
    }
  }
});

test('the homepage, archives and inline notes agree with the published manuscripts', async () => {
  for (const lang of ['en', 'zh']) {
    const base = lang === 'en' ? '' : 'zh/';
    const latestPosts = newestFirst(articles)
      .slice(0, 4)
      .map(([id]) => id);
    const latestNotes = newestFirst(notes)
      .slice(0, 2)
      .map(([id]) => id);
    const home = main(await page(base));
    assert.deepEqual(match(home, /<a class="home-entry" href="([^"]+)"/g), [
      ...latestPosts.map((slug) => '/' + base + 'blog/' + slug + '/'),
      ...latestNotes.map((id) => '/' + base + 'journal/#' + id),
    ]);
    for (const mode of ['', 'arcade/']) {
      const prefix = base + mode;
      for (const route of ['blog/', 'blog/articles/', 'journal/'])
        checkArchive(main(await page(prefix + route)), route, prefix, lang);
      for (const slug of drafts)
        assert.ok(!paths.has('/' + prefix + 'blog/' + slug + '/'));
    }
  }
});

function checkReferences(body, article, lang, prefix, route) {
  const related =
    body.split('<nav class="post-sources"')[1]?.split('</nav>')[0] ?? '';
  const targets = article.related ?? [];
  assert.deepEqual(
    match(related, /href="([^"]+)"/g),
    targets.map((id) => '/' + prefix + 'blog/' + id + '/'),
    prefix + route,
  );
  assert.deepEqual(
    match(related, /<a [^>]*>(.*?)<\/a>/gs).map(plain),
    targets.map((id) => normalize(articles.get(id)[lang].title)),
    prefix + route,
  );
  const sources =
    body.split('<section class="post-sources">')[1]?.split('</section>')[0] ??
    '';
  const entries = match(sources, /<li>(.*?)<\/li>/gs);
  assert.deepEqual(
    match(sources, /href="([^"]+)"/g).map(decode),
    article.sources?.map((s) => s.url) ?? [],
    route,
  );
  assert.equal(entries.length, article.sources?.length ?? 0, route);
  for (const [index, row] of entries.entries()) {
    const { title, date } = article.sources[index];
    const label = typeof title === 'string' ? title : title[lang];
    assert.equal(
      plain(row.match(/<a [^>]*>(.*?)<\/a>/s)[1]),
      normalize(label),
      route,
    );
    assert.deepEqual(
      row.match(/<time [^>]*>.*?<\/time>/gs) ?? [],
      date ? ['<time datetime="' + date + '">' + date + '</time>'] : [],
      route,
    );
  }
}

for (const [slug, article] of articles) {
  test(slug + ': check both languages and layouts', async () => {
    const en = await expectedBody(article.en.body),
      zh = await expectedBody(article.zh.body);
    assert.equal(
      en.images.length,
      zh.images.length,
      slug + ' translation missing an illustration',
    );
    const values = (entry) =>
      entry.charts.map((chart) => Object.values(chart.values));
    assert.deepEqual(
      values(en),
      values(zh),
      slug + ' inconsistent chart values',
    );

    for (const lang of ['en', 'zh']) {
      const base = lang === 'en' ? '' : 'zh/';
      const opposite = lang === 'en' ? 'zh/' : '';
      for (const mode of ['', 'arcade/']) {
        const prefix = base + mode;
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
        assert.ok(
          html.includes(
            'class="language-link panel-tab reader-language" href="/' +
              opposite +
              mode +
              route +
              '"',
          ),
          prefix + route,
        );
        const title = html.match(/<h1>([^<]*)<\/h1>/)?.[1];
        assert.equal(decode(title ?? ''), article[lang].title.trim(), slug);
        const intro = html.match(
          /<header class="page-intro">([\s\S]+?)<\/header>/,
        )?.[1];
        assert.ok(
          intro?.includes('<time datetime="' + article.date + '">'),
          slug,
        );
        const posted = new Date(article.date).toLocaleDateString(lang, {
          dateStyle: 'medium',
          timeZone: 'UTC',
        });
        const byline = intro.match(/<p>(.*?)<\/p>/s)?.[1];
        assert.ok(byline, prefix + route);
        assert.equal(
          plain(byline.replace(/<[^>]*>/g, '')),
          'Steven Huang · ' + posted,
          prefix + route,
        );
        assert.match(byline, /<\/time>\s*$/);
        assert.ok(html.includes('class="post-body"'), slug);
        const body = html
          .split('<div class="post-body">')[1]
          .split('</article>')[0];
        await checkBody(
          body.split(
            /<nav class="post-sources"|<section class="post-sources"|<a class="resource-link"/,
          )[0],
          lang === 'en' ? en : zh,
          prefix + route,
        );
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

        checkReferences(body, article, lang, prefix, route);
      }
    }
  });
}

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
