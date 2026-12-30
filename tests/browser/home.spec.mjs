import { test, expect } from '@playwright/test';

test('the homepage links straight to a post or the complete arcade in either language', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [root, home, arcade, start] of [
    ['/', 'Home', 'Enter arcade', 'Press START'],
    ['/zh/', '首页', '进入街机', '按 START'],
  ]) {
    await page.goto(root);
    await expect(page.locator('h1')).toHaveText('Steven Huang');
    await expect(page.locator('[data-local-time]')).toHaveText(/^\d{2}:\d{2}$/);
    await expect(page.locator('[data-pc-desktop]')).toHaveCount(0);
    const first = page
      .locator('.home-writing a[href*="/blog/"] strong')
      .first();
    const name = await first.innerText();
    await first.click();
    await expect(page.locator('.home-nav [aria-current]')).toHaveAttribute(
      'href',
      root + 'blog/',
    );
    await expect(page.locator('.desktop-document')).toHaveCount(0);
    await expect(page.locator('.reader-paper h1')).toHaveText(name);
    await page.getByRole('link', { name: home, exact: true }).first().click();
    await expect(page).toHaveURL(root);
    await page.getByRole('link', { name: arcade, exact: true }).click();
    await expect(
      page.getByRole('button', { name: start, exact: true }),
    ).toBeVisible();
    await page.getByRole('link', { name: home, exact: true }).click();
    await expect(page).toHaveURL(root);
  }
});

test('homepage keeps its controls and content on screen at narrow widths', async ({
  page,
}) => {
  await page.goto('/');
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [768, 1024],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(width);
  }
  await page.locator('.theme-toggle').click();
  const theme = await page.locator('html').getAttribute('data-theme');
  await page.locator('.language-link').click();
  await expect(page).toHaveURL('/zh/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  await expect(page.getByRole('link', { name: '进入街机' })).toBeVisible();
});

test('Wiki labels stay clear of their titles across the mobile breakpoint', async ({
  page,
}) => {
  for (const path of ['/notes/', '/zh/notes/']) {
    await page.goto(path);
    const rows = page.locator('.wiki-shelf .reader-row');
    await expect(rows.first()).toBeVisible();
    for (const width of [1280, 761, 760, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const overlaps = await rows.evaluateAll(async (links) => {
        await document.fonts.ready;
        return links.flatMap((link) => {
          const range = document.createRange();
          range.selectNodeContents(link.querySelector('.wiki-kind'));
          const label = range.getBoundingClientRect();
          const title = link.querySelector('strong').getBoundingClientRect();
          return label.right < title.left || label.bottom < title.top
            ? []
            : [range.toString()];
        });
      });
      expect(overlaps, `${path} at ${width}px`).toEqual([]);
    }
  }
});

test('a note opens at the right heading, and a saved arcade outfit follows the player home', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const firstNote = page.locator('.home-writing .journal strong').first();
  const heading = await firstNote.innerText();
  await firstNote.click();
  await expect(page.locator('.blog-note:target h3')).toHaveText(heading);
  await expect(page.locator('.blog-note:target h3')).toBeInViewport();
  await page.goto('/arcade/?resume=1');
  await page.getByRole('button', { name: 'Wardrobe', exact: true }).click();
  const wardrobe = page.getByRole('dialog', { name: 'Character Select' });
  await wardrobe.getByRole('tab', { name: 'Face' }).click();
  await wardrobe.getByText('Shades', { exact: true }).click();
  await page.keyboard.press('Escape');
  await page.locator('.pc-home').click();
  await expect(page.locator('.home-player')).toHaveAttribute(
    'data-wardrobe-face',
    'shades',
  );
  await page.locator('.language-link').click();
  await expect(page.locator('.home-player')).toHaveAttribute(
    'data-wardrobe-face',
    'shades',
  );
});

test('project detail, translation, reload and return respect the entrance', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const mode of ['', 'arcade/']) {
    await page.goto(mode ? '/arcade/?resume=1' : '/');
    await page
      .getByRole('link', { name: 'Projects', exact: true })
      .first()
      .click();
    const root = '/' + mode + 'projects/';
    await page.locator('.reader-row[href="' + root + 'skillfit/"]').click();
    if (mode) await page.locator('[data-reader-direct]:visible').click();
    await expect(page).toHaveURL(root + 'skillfit/');
    await page.locator('.language-link:visible').click();
    await expect(page).toHaveURL('/zh' + root + 'skillfit/');
    await page.reload();
    await expect(page.locator('.project-detail h1')).toHaveText('skillfit');
    await expect(
      page.locator(mode ? '.desktop-document' : '.home-nav'),
    ).toBeVisible();
    await expect(
      page.locator(mode ? '.home-nav' : '.desktop-document'),
    ).toHaveCount(0);
    await page.locator('[data-reader-back]').click();
    await expect(page).toHaveURL('/zh' + root);
  }
});

test('a phone can switch article language before the reader module arrives', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const release = Promise.withResolvers();
  const readerModule = '**/_astro/ReaderBar.*.js';
  await page.route(
    readerModule,
    async (route) => {
      await release.promise;
      await route.continue().catch(() => {});
    },
    { times: 1 },
  );
  try {
    const requested = page.waitForRequest(readerModule);
    await page.goto('/blog/agent-rsi/', { waitUntil: 'commit' });
    await requested;
    const section = page.locator('.post-body h2').nth(1);
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeInViewport();
    const translation = page.waitForRequest(
      (request) =>
        request.isNavigationRequest() &&
        new URL(request.url()).pathname === '/zh/blog/agent-rsi/',
    );
    await page.locator('.reader-language').click({ noWaitAfter: true });
    const url = new URL((await translation).url());
    expect(url.searchParams.get('spot')).toBeTruthy();
    await expect(page).toHaveURL('/zh/blog/agent-rsi/');
    await expect(section).toBeInViewport();
  } finally {
    release.resolve();
  }
});

test('profile, gallery and article keep a plain reading layout at phone width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/zh/about/#resume');
  await page.locator('.language-link').click();
  await expect(page).toHaveURL('/about/#resume');
  await expect(
    page.locator('.resume-work a[href="/projects/skillfit/"]'),
  ).toBeVisible();
  await page.locator('.home-nav a[href="/life/"]').click();
  await expect(page.locator('.life-intro h1')).toBeInViewport();
  await expect(page.locator('.player')).toHaveCount(0);
  await page.locator('#slot-orbit').click();
  await expect(page.locator('.art-view:visible')).toHaveCount(1);
  await page.locator('.home-nav a[href="/blog/"]').click();
  await page.locator('.reader-row[href="/blog/agent-rsi/"]').click();
  await page.locator('.post-body h2').nth(1).scrollIntoViewIfNeeded();
  await expect(page.locator('.language-link')).toBeInViewport();
  await page.locator('.language-link').click();
  await expect(page).toHaveURL('/zh/blog/agent-rsi/');
  await expect(page.locator('.post-body h2').nth(1)).toBeInViewport();
  await expect(page.locator('.home-nav')).toHaveCount(1);
});
