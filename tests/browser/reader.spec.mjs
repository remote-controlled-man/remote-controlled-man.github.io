import { expect, test } from '@playwright/test';
import {
  articles as posts,
  notes as journal,
  newestFirst,
} from '../manuscripts.mjs';
import { withPendingRequest } from './pending-request.mjs';

// Exercise two hops, backtracking and a different link from the same article.
function relatedExample() {
  let fallback;
  for (const [start, post] of posts) {
    if (
      !post.en.body.includes('](./assets/') ||
      !post.zh.body.includes('](./assets/')
    )
      continue;
    for (const via of post.related ?? []) {
      const direct = post.related.find((id) => id !== via);
      const onward = posts.get(via).related ?? [];
      const next = onward.find((id) => id !== start);
      // Prefer reaching the same article via both paths.
      if (direct && onward.includes(direct))
        return { start, via, next: direct, direct };
      if (direct && next) fallback ??= { start, via, next, direct };
    }
  }
  if (fallback) return fallback;
  throw new Error(
    'Expected an illustrated post with two links and a second hop',
  );
}

const orderedNotes = newestFirst(journal);
const [anchor, linkedNote] = orderedNotes.findLast(([, note]) =>
  note.link?.url.startsWith('https://'),
);

function archiveEntry(reader, slug, lang) {
  return reader
    .getByRole('link', { name: posts.get(slug)[lang].title })
    .and(reader.locator('.reader-row[href$="/blog/' + slug + '/"]'));
}

async function checkDiagram(figure, activate, zh) {
  const image = figure.locator('img');
  await image.scrollIntoViewIfNeeded();
  await expect(image).toBeInViewport();
  await expect
    .poll(() => image.evaluate((el) => el.complete && el.naturalWidth > 0))
    .toBe(true);
  const width = () => image.evaluate((el) => el.clientWidth);
  const original = await width();
  await activate(image);
  const fit = figure.getByRole('button', {
    name: zh ? '查看全图' : 'Fit diagram',
  });
  await expect(fit).toBeVisible();
  expect(await width()).toBeGreaterThan(original);
  const frame = figure.locator('.diagram-frame');
  await expect(frame).toHaveCSS('overflow-x', /auto|scroll/);
  await frame.evaluate((el) => el.scrollBy(300, 0));
  await expect
    .poll(() => frame.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  await activate(fit);
  await expect(
    figure.getByRole('button', { name: zh ? '放大配图' : 'Enlarge diagram' }),
  ).toBeVisible();
  expect(await width()).toBe(original);
  await expect(frame).toHaveJSProperty('scrollLeft', 0);
}

for (const lang of ['en', 'zh']) {
  test(`related posts stay in the cabinet after a slow load and preserve back history (${lang})`, async ({
    page,
    context,
    isMobile,
  }) => {
    const zh = lang === 'zh';
    const root = zh ? '/zh/arcade/' : '/arcade/';
    const path = (slug) => root + 'blog/' + slug + '/';
    const activate = (item) => (isMobile ? item.tap() : item.click());
    const reader = page.locator('[data-reader-viewport]');
    const related = reader.getByRole('navigation', {
      name: zh ? '相关文章' : 'Related posts',
    });
    const heading = reader.locator('h1');

    const { start, via, next, direct } = relatedExample();
    const title = (slug) => posts.get(slug)[lang].title;
    const follow = async (slug) => {
      await activate(related.locator(`a[href="${path(slug)}"]`));
      await expect(heading).toHaveText(title(slug));
      await expect(reader.locator('[data-reader-direct]')).toHaveJSProperty(
        'pathname',
        path(slug),
      );
      await expect(page).toHaveURL(root);
      expect(context.pages()).toHaveLength(1);
    };
    const back = async (title) => {
      await page.keyboard.press('b');
      await expect(heading).toHaveText(title);
    };

    // Keep desktop coverage and exercise the phone layout on every engine.
    const narrow = isMobile || !zh;
    if (narrow) await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(root + '?resume=1');
    await activate(page.locator('[data-pc-action="open"]'));
    await withPendingRequest(page, path(start), async (requested) => {
      await activate(reader.locator(`.reader-row[href="${path(start)}"]`));
      await requested;
      await expect(reader).toHaveAttribute('aria-busy', 'true');
      // The archive still has the same target. It must never stand in for a related link.
      await expect(
        reader.locator(`.reader-row[href="${path(via)}"]`),
      ).toBeVisible();
      await expect(related).toHaveCount(0);
    });
    await expect(heading).toHaveText(title(start));
    if (narrow)
      await checkDiagram(reader.locator('.post-art').last(), activate, zh);
    await follow(via);
    await follow(next);
    await back(title(via));
    await back(title(start));
    await follow(direct);
    await back(title(start));
    await back(zh ? '博客' : 'Blog');
  });
}

test('wrapped links work on small screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  const [origin, target] = [...posts]
    .flatMap(([from, post]) => (post.related ?? []).map((to) => [from, to]))
    .sort(
      ([, a], [, b]) =>
        posts.get(b).en.title.length - posts.get(a).en.title.length,
    )[0];
  await page.goto('/blog/' + origin + '/');
  const link = page
    .getByRole('navigation', { name: 'Related posts' })
    .locator('a[href="/blog/' + target + '/"]');
  await link.scrollIntoViewIfNeeded();
  // A tap between lines of a wrapped title should still follow the link.
  const box = await link.boundingBox();
  expect(box).not.toBeNull();
  expect(box.height).toBeGreaterThan(
    await link.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight)),
  );
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL('/blog/' + target + '/');
});

test('small screens can enlarge, pan and fit diagrams without widening the article', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  for (const [prefix, zoom, fit] of [
    ['', 'Enlarge diagram', 'Fit diagram'],
    ['zh/arcade/', '放大配图', '查看全图'],
  ]) {
    await page.goto('/' + prefix + 'blog/' + relatedExample().start + '/');
    const figure = page.locator('.post-art').first();
    const image = figure.locator('img');
    const button = figure.getByRole('button', { name: zoom });
    await expect(button).toBeVisible();
    const width = await image.evaluate((el) => el.clientWidth);
    await button.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await button.click();
    await expect(figure.getByRole('button', { name: fit })).toBeVisible();
    await expect(figure.getByRole('button', { name: fit })).toBeInViewport();
    expect(
      await image.evaluate((el) => el.getBoundingClientRect().bottom),
    ).toBeLessThanOrEqual(760);
    expect(await image.evaluate((el) => el.clientWidth)).toBeGreaterThanOrEqual(
      680,
    );
    expect(
      await image.evaluate((el) => {
        el.parentElement.scrollLeft = 160;
        return el.parentElement.scrollLeft;
      }),
    ).toBeGreaterThan(0);
    expect(
      await figure.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await image.click();
    await expect(button).toBeVisible();
    expect(await image.evaluate((el) => el.clientWidth)).toBe(width);
  }
});

test('blog filters follow the latest click and consecutive arrow presses during loading', async ({
  page,
}) => {
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Blog', exact: true }).click();
  const reader = page.locator('[data-reader-viewport]');
  const articles = reader.getByRole('link', { name: 'Articles', exact: true });
  const active = reader.locator('[data-reader-filter][aria-current]');
  const path = '/arcade/blog/articles/';
  await expect(active).toHaveText('All');
  await withPendingRequest(page, path, async (requested) => {
    await articles.click();
    await requested;
    await reader.getByRole('link', { name: 'All', exact: true }).click();
    await expect(reader).not.toHaveAttribute('aria-busy', 'true');
    await expect(active).toHaveText('All');
    await expect(reader.locator('[data-reader-direct]')).toHaveAttribute(
      'href',
      /\/arcade\/blog\/$/,
    );
  });
  await withPendingRequest(page, path, async (requested) => {
    await page.keyboard.press('ArrowRight');
    await requested;
    await page.keyboard.press('ArrowRight');
    await expect(active).toHaveText('Notes');
    await expect(reader.locator('.reader-row')).toHaveCount(0);
  });
});

test('switching language follows the pending article instead of the visible archive', async ({
  page,
}) => {
  const path = '/arcade/blog/agent-rsi/';
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Blog', exact: true }).click();
  const reader = page.locator('[data-reader-viewport]');
  await withPendingRequest(page, path, async (requested) => {
    await reader.locator(`.reader-row[href="${path}"]`).click();
    await requested;
    await page.getByRole('link', { name: /Read this page in Chinese/ }).click();
    await expect(page).toHaveURL('/zh/arcade/');
    await expect(reader.locator('h1')).toHaveText(
      posts.get('agent-rsi').zh.title,
    );
    await expect(reader.locator('[data-reader-direct]')).toHaveAttribute(
      'href',
      /\/zh\/arcade\/blog\/agent-rsi\/$/,
    );
  });
  await page.keyboard.press('b');
  await expect(reader.locator('h1')).toHaveText('博客');
});

test('a double click on a slow project opens it once without restarting the request', async ({
  page,
}) => {
  const path = '/arcade/projects/skillfit/';
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Projects', exact: true }).click();
  const reader = page.locator('[data-reader-viewport]');
  let requests = 0;
  page.on('request', (request) => {
    if (new URL(request.url()).pathname === path) requests++;
  });
  await withPendingRequest(page, path, async (requested) => {
    await reader.locator(`.reader-row[href="${path}"]`).dblclick();
    await requested;
  });
  await expect(reader.locator('.project-detail h1')).toHaveText('skillfit');
  expect(requests).toBe(1);
  await page.keyboard.press('b');
  await expect(reader.locator('h1')).toHaveText('Projects');
});

test('expanding a pending project opens the selected detail, not the directory', async ({
  page,
}) => {
  const detail = '/arcade/projects/skillfit/';
  await withPendingRequest(page, detail, async (pending) => {
    await page.goto('/arcade/?resume=1');
    await page.getByRole('link', { name: 'Projects', exact: true }).click();
    const reader = page.locator('[data-reader-viewport]');
    await reader.locator(`.reader-row[href="${detail}"]`).click();
    await pending;
    await expect(reader).toHaveAttribute('aria-busy', 'true');
    const navigation = page.waitForRequest((request) =>
      request.isNavigationRequest(),
    );
    await reader.locator('[data-reader-direct]').click();
    expect(new URL((await navigation).url()).pathname).toBe(detail);
    await expect(page).toHaveURL(detail);
    await expect(page.locator('.project-detail h1')).toHaveText('skillfit');
  });
});

test('a stalled reader request offers the direct page after a deadline', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/zh/arcade/?resume=1');
  const started = Promise.withResolvers();
  const blocked = Promise.withResolvers();
  await page.route('**/zh/arcade/blog/', async (route) => {
    started.resolve();
    await blocked.promise;
    await route.abort().catch(() => {});
  });

  try {
    await page.getByRole('link', { name: '博客', exact: true }).click();
    await started.promise;
    const window = page.getByRole('region', { name: '博客', exact: true });
    const reader = window.locator('[data-reader-viewport]');
    await expect(reader).toHaveAttribute('aria-busy', 'true');
    await page.clock.runFor(7_000);
    await expect(window.getByRole('status')).toHaveText('档案暂时读不到。', {
      timeout: 1_200,
    });
    await expect(reader).not.toHaveAttribute('aria-busy', 'true');
    await expect(
      window.getByRole('link', { name: '展开阅读' }),
    ).toHaveAttribute('href', /\/zh\/arcade\/blog\/$/);
  } finally {
    blocked.resolve();
  }
});

test('a malformed article response leaves the archive usable and can be retried', async ({
  page,
}) => {
  await page.goto('/zh/arcade/?resume=1');
  await page.route(
    '**/zh/arcade/blog/tools-an-agent-can-read/',
    (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: '<div data-reader-app></div>',
      }),
    { times: 1 },
  );
  await page.getByRole('link', { name: '博客', exact: true }).click();
  const reader = page.getByRole('region', { name: '博客', exact: true });
  const entry = archiveEntry(reader, 'tools-an-agent-can-read', 'zh');
  await entry.click();
  await expect(reader.getByRole('status')).toHaveText('档案暂时读不到。');
  await expect(entry).toBeVisible();
  await expect(reader.locator('[data-reader-direct]')).toHaveAttribute(
    'href',
    /\/zh\/arcade\/blog\/$/,
  );
  await expect(reader.locator('[data-reader-fallback]')).toHaveAttribute(
    'href',
    /\/tools-an-agent-can-read\/$/,
  );

  await entry.click();
  await expect(
    reader.getByRole('heading', {
      level: 1,
      exact: true,
      name: posts.get('tools-an-agent-can-read').zh.title,
    }),
  ).toBeFocused({ timeout: 1_200 });
  await expect(reader.getByRole('status')).toBeHidden();
});

test('B cancels a pending article and returns keyboard focus to its archive entry', async ({
  page,
}) => {
  await page.goto('/zh/arcade/?resume=1');
  const started = Promise.withResolvers();
  const blocked = Promise.withResolvers();
  const released = Promise.withResolvers();
  await page.route(
    '**/zh/arcade/blog/tools-an-agent-can-read/',
    async (route) => {
      started.resolve();
      await blocked.promise;
      await route.continue().catch(() => {});
      released.resolve();
    },
  );
  const reader = page.getByRole('region', { name: '博客', exact: true });
  const entry = archiveEntry(reader, 'tools-an-agent-can-read', 'zh');
  try {
    await page.getByRole('link', { name: '博客', exact: true }).click();
    await entry.focus();
    await page.keyboard.press('Enter');
    await started.promise;
    const back = page.getByRole('button', { name: 'B · 返回', exact: true });
    await back.focus();
    await page.keyboard.press('Enter');

    await expect(reader.getByRole('status')).toBeHidden();
    await expect(entry).toBeFocused({ timeout: 1_200 });
    await expect(reader.locator('[data-reader-direct]')).toHaveAttribute(
      'href',
      /\/zh\/arcade\/blog\/$/,
    );
    blocked.resolve();
    await released.promise;
    await expect(entry).toBeVisible();
  } finally {
    blocked.resolve();
  }
});

test('the first archive entry fits above the fold on a landscape phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const name of ['Blog', 'Projects']) {
    await page.goto('/arcade/?resume=1');
    await page.getByRole('link', { name, exact: true }).click();
    const reader = page.locator('[data-reader-viewport]');
    await expect(
      reader.getByRole('heading', { level: 1, name, exact: true }),
    ).toBeVisible();
    if (name === 'Blog') {
      // The timeline can start with a full-length note instead of a link.
      await expect(
        reader
          .locator('.blog-timeline :is(.reader-row, .blog-note header)')
          .first(),
      ).toBeInViewport({ ratio: 0.98 });
      const articles = reader.getByRole('link', {
        name: 'Articles',
        exact: true,
      });
      await articles.click();
      await expect(articles).toHaveAttribute('aria-current', 'page');
    }
    await expect(reader.locator('.reader-row').first()).toBeInViewport({
      ratio: 0.98,
    });
  }
});

test('dismiss chapters before leaving an article, in the cabinet and expanded', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Blog', exact: true }).click();
  await page.locator('.reader-row[href$="/agent-rsi/"]').click();
  const summary = page.locator('.reader-chapters summary');
  const chapter = page.locator('.reader-chapters a').first();
  await summary.click();
  await page.keyboard.press('Escape');
  await expect(summary).toBeFocused();
  await expect(chapter).toBeHidden();
  await summary.click();
  await page.locator('[data-pc-action="back"]').click();
  await expect(summary).toBeFocused();
  await expect(chapter).toBeHidden();
  await page.getByRole('link', { name: 'Expand reader' }).click();
  await expect(page).toHaveURL(/blog\/agent-rsi/);
  await summary.click();
  await page.locator('.page-intro h1').click({ position: { x: 5, y: 8 } });
  await expect(chapter).toBeHidden();
  await summary.click();
  await page.keyboard.press('Escape');
  await expect(chapter).toBeHidden();
  await expect(summary).toBeFocused();
});

test('returning from an indexed article reveals its entry below the sticky toolbar', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.locator('[data-terminal-index]').click();
  const article = posts.get('tools-an-agent-can-read').en.title;
  const selector = '[href$="/blog/tools-an-agent-can-read/"]';
  const item = page.getByRole('dialog').locator(selector);
  await expect(item).toHaveAccessibleName(article);
  await item.click();
  await expect(
    page.getByRole('heading', { level: 1, name: article, exact: true }),
  ).toBeVisible();
  await page.keyboard.press('b');
  const row = archiveEntry(
    page.locator('[data-reader-viewport]'),
    'tools-an-agent-can-read',
    'en',
  );
  await expect(row).toBeFocused();
  await expect(row).toBeInViewport({ ratio: 0.98 });
  const rect = await row.boundingBox();
  const bar = await page.locator('.reader-toolbar').boundingBox();
  expect(rect.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);
});

test('the cabinet can select, open and revisit archive rows with its own buttons', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/arcade/?resume=1');
  const open = page.locator('[data-pc-action="open"]');
  const down = page.locator('[data-pc-direction="down"]');
  await open.click();
  const articles = page.getByRole('link', { name: '文章', exact: true });
  await articles.click();
  await expect(articles).toHaveAttribute('aria-current', 'page');
  const rows = page.locator('.reader-row');
  await expect(rows.first()).toBeVisible();
  await down.click();
  await expect(rows.first()).toBeFocused();
  await down.click();
  await expect(rows.nth(1)).toBeFocused();
  const title = await rows.nth(1).locator('strong').innerText();
  await open.click();
  await expect(
    page.getByRole('heading', { level: 1, name: title, exact: true }),
  ).toBeVisible();
  await expect(open).toBeDisabled();
  await page.keyboard.press('b');
  await expect(rows.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(rows.first()).toBeFocused();
  const firstTitle = await rows.first().locator('strong').innerText();
  await page.keyboard.press('a');
  await expect(page.locator('.reader-paper h1')).toHaveText(firstTitle);
});

test('keyboard selection takes over from a stationary mouse in an archive', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole('link', { name: 'Blog', exact: true }).click();
  const articles = page.getByRole('link', { name: 'Articles', exact: true });
  await articles.click();
  await expect(articles).toHaveAttribute('aria-current', 'page');
  const rows = page.locator('.reader-row');
  await expect(rows.first()).toBeVisible();
  await expect(page.locator('[data-pc-action="open"]')).toBeDisabled();
  const idle = await rows
    .first()
    .evaluate((row) => getComputedStyle(row).backgroundColor);
  await rows.first().hover({ position: { x: 10, y: 12 } });
  await expect(rows.first()).toHaveAttribute('data-selected', '');
  const highlight = await rows
    .first()
    .evaluate((row) => getComputedStyle(row).backgroundColor);
  await page.keyboard.press('ArrowDown');
  await expect(rows.nth(1)).toBeFocused();
  await expect(rows.nth(1)).toHaveCSS('background-color', highlight);
  expect(highlight).not.toBe(idle);
  await expect(rows.first()).toHaveCSS('background-color', idle);
});

test('blog filters keep notes inline, support the D-pad, and survive a language change', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Blog', exact: true }).click();
  const reader = page.locator('[data-reader-viewport]');
  const active = reader.locator('[aria-current=page]');
  await expect(active).toHaveText('All');
  const noteCount = await reader.getByRole('article').count();
  const postCount = await reader.locator('.reader-row').count();
  expect(noteCount).toBeGreaterThan(0);
  expect(postCount).toBeGreaterThan(0);
  await page.keyboard.press('ArrowRight');
  await expect(active).toHaveText('Articles');
  await expect(reader.locator('.reader-row')).toHaveCount(postCount);
  await expect(reader.getByRole('article')).toHaveCount(0);
  await page.locator('[data-pc-direction=right]').click();
  await expect(active).toHaveText('Notes');
  await expect(reader.locator('.reader-row')).toHaveCount(0);
  const sample = reader.locator('[id="' + anchor + '"]');
  await expect(sample.getByRole('heading')).toHaveText(linkedNote.en.title);
  await expect(sample.locator('p').first()).toBeVisible();
  await page.getByRole('link', { name: 'Read this page in Chinese' }).click();
  await expect(active).toHaveText('随记');
  await expect(reader.getByRole('article')).toHaveCount(noteCount);
  await expect(
    reader
      .locator('[id="' + anchor + '"]')
      .getByRole('link', { name: linkedNote.link.label.zh }),
  ).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(active).toHaveText('文章');
  const rsi = archiveEntry(reader, 'agent-rsi', 'zh');
  await rsi.click();
  await expect(reader.locator('h1')).toHaveText(
    posts.get('agent-rsi').zh.title,
  );
  await reader.getByRole('link', { name: /返回博客/ }).click();
  await expect(active).toHaveText('文章');
  await expect(rsi).toBeFocused();
  await reader.getByRole('link', { name: '全部', exact: true }).click();
  await expect(active).toHaveText('全部');
  await page.keyboard.press('b');
  await expect(page.getByRole('navigation', { name: '主菜单' })).toBeVisible();
});

test('the mixed feed returns to the exact note link even if the article is also listed', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Keep the test link in a separate note even if a real note cites the same post.
  await page.route('**/zh/arcade/blog/', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(
      '</article>',
      '</article><article id="fixture-citation" data-note-document><a href="/zh/arcade/blog/agent-rsi/">相关实验</a></article>',
    );
    await route.fulfill({ response, body });
  });
  await page.goto('/zh/arcade/?resume=1');
  await page.getByRole('link', { name: '博客', exact: true }).click();
  const reader = page.locator('[data-reader-viewport]');
  const source = reader
    .locator('#fixture-citation')
    .getByRole('link', { name: /相关实验/ });
  await source.click();
  await expect(reader.locator('.reader-paper h1')).toHaveText(
    posts.get('agent-rsi').zh.title,
  );
  await page.keyboard.press('b');
  await expect(source).toBeFocused();
  await expect(source).toBeInViewport();
  const article = archiveEntry(reader, 'agent-rsi', 'zh');
  await article.click();
  await expect(reader.locator('.reader-paper h1')).toHaveText(
    posts.get('agent-rsi').zh.title,
  );
  await page.keyboard.press('b');
  await expect(article).toBeFocused();
});

test('All distinguishes full article links from notes you can read in place', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [prefix, blog, article, read, note] of [
    ['', 'Blog', 'Article', 'Read article', 'Note'],
    ['zh/', '博客', '文章', '阅读全文', '随记'],
  ]) {
    await page.goto('/' + prefix + 'arcade/?resume=1');
    await page.getByRole('link', { name: blog, exact: true }).click();
    const feed = page.locator('[data-reader-viewport]');
    const first = feed.getByRole('link').filter({ hasText: read }).first();
    await expect(first).toBeVisible();
    const title = await first.locator('strong').innerText();
    const stamp = feed
      .locator('.reader-row')
      .first()
      .locator('..')
      .locator('time');
    const iso = await stamp.getAttribute('datetime');
    await expect(first).toHaveAccessibleDescription(await stamp.innerText());
    await expect(first.getByText(article, { exact: true })).toBeVisible();
    const notes = feed.getByRole('article');
    await expect(notes.getByText(note, { exact: true })).toHaveCount(
      await notes.count(),
    );
    await expect(
      feed.locator('article[id="' + anchor + '"]').getByRole('link', {
        name: linkedNote.link.label[prefix ? 'zh' : 'en'],
      }),
    ).toBeVisible();
    await notes.first().getByRole('heading').click();
    await expect(first).toBeVisible();
    await first.getByText(read, { exact: true }).click();
    await expect(feed.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(feed.locator('.page-intro time')).toHaveAttribute(
      'datetime',
      iso,
    );
  }
});

test('All and Notes order the same entries by the dates of the underlying work', async ({
  page,
}) => {
  for (const prefix of ['', 'zh/']) {
    const lang = prefix ? 'zh' : 'en';
    const label = new Intl.DateTimeFormat(lang, {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    for (const path of ['blog/', 'journal/']) {
      await page.goto('/' + prefix + path + '#' + anchor);
      const feed = page.getByRole('main');
      const groups = feed.getByRole('group');
      expect(
        await feed
          .locator('article.blog-note')
          .evaluateAll((nodes) => nodes.map((node) => node.id)),
      ).toEqual(orderedNotes.map(([id]) => id));
      for (const [id, { date }] of orderedNotes) {
        const group = groups.filter({ has: page.locator('[id="' + id + '"]') });
        await expect(group).toHaveAccessibleName(label.format(new Date(date)));
        await expect(group.locator('time')).toHaveAttribute('datetime', date);
        await expect(group.locator('article[id="' + id + '"]')).toHaveCount(1);
      }
      await expect(
        feed
          .locator('[id="' + anchor + '"]')
          .getByRole('link', { name: linkedNote.link.label[lang] }),
      ).toBeVisible();
      await expect(feed.locator('[id="' + anchor + '"]')).toBeInViewport();
    }
  }
});

test('the chapter menu stays inside the phone viewport in both languages', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const [slug] = [...posts].find(([, post]) =>
    [post.en, post.zh].every((p) => p.body.match(/^## /gm)?.length >= 3),
  );
  for (const base of ['/', '/zh/']) {
    await page.goto(base + 'blog/' + slug + '/');
    const chapters = page.locator('.reader-chapters');
    await chapters.locator('summary').click();
    const menu = await chapters.locator('ul').boundingBox();
    expect(menu.x).toBeGreaterThanOrEqual(0);
    expect(menu.x + menu.width).toBeLessThanOrEqual(320);
  }
});

test('the article filter survives a round trip through a related project', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Blog', exact: true }).click();
  const reader = page.locator('[data-reader-viewport]');
  await reader.getByRole('link', { name: 'Articles', exact: true }).click();
  const [slug, { project }] = [...posts].find(([, p]) => p.project);
  const post = reader.locator('.reader-row[href$="/blog/' + slug + '/"]');
  await post.click();
  const back = reader.locator('[data-reader-back]');
  await expect(back).toHaveAttribute('href', /\/arcade\/blog\/articles\/$/);
  await reader.locator('a[href$="/projects/' + project + '/"]').click();
  await expect(reader.locator('[data-reader-library]')).toHaveAttribute(
    'data-reader-library',
    'projects',
  );
  await page.keyboard.press('b');
  await expect(reader.locator('.post-body')).toBeVisible();
  await expect(back).toHaveAttribute('href', /\/arcade\/blog\/articles\/$/, {
    timeout: 1200,
  });
  await back.click();
  await expect(reader.locator('[aria-current=page]')).toHaveText('Articles');
  await expect(post).toBeFocused();
});
