import { expect, test } from '@playwright/test';
import { articles as posts } from '../manuscripts.mjs';

// WebKit can defer iframe layout until paint. The assertions inspect the DOM,
// so a one-pixel capture is enough to flush the paint without encoding the full screen.
function waitForShelfPaint(page) {
  return page.screenshot({ clip: { x: 0, y: 0, width: 1, height: 1 } });
}

// Playwright's default assertion backoff can sleep through the end of a
// one-second animation. Keep the normal assertion timeout and the real playback.
function expectPlaybackFinished(player, action) {
  return expect
    .poll(() => player.isHidden(), {
      message: `Wait for the shelf player to hide after ${action}`,
      intervals: [100],
    })
    .toBe(true);
}

async function reloadHistoryEntry(page) {
  // The Firefox automation command can navigate instead of reloading the entry.
  await Promise.all([
    page.waitForEvent('domcontentloaded'),
    page.evaluate(() => location.reload()),
  ]);
}

test('B returns from a linked article to the still-open About window', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/arcade/?resume=1');
  await page.getByRole('link', { name: '关于我 · Steven Huang' }).focus();
  await page.keyboard.press('Enter');
  const profile = page.frameLocator('.pc-window:not([hidden]) iframe');
  const experiment = profile.getByRole('link', { name: 'RSI 实验' });
  await expect(experiment).toBeVisible();
  await experiment.focus();
  await page.keyboard.press('Enter');

  const article = page.locator(
    '.pc-window:not([hidden]) [data-reader-viewport]',
  );
  await expect(article.locator('h1')).toBeVisible();
  await page.keyboard.press('b');
  await expect(
    profile.getByRole('heading', { name: 'Steven Huang' }),
  ).toBeVisible();
  await expect(experiment).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page.locator('.pc-window')).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: '关于我 · Steven Huang' }),
  ).toBeFocused();
});

test('résumé names and logos link to the official university and company sites', async ({
  page,
}) => {
  for (const prefix of ['/', '/zh/', '/arcade/', '/zh/arcade/']) {
    const zh = prefix.startsWith('/zh/');
    await page.goto(prefix + 'about/#resume');
    for (const [name, url] of [
      [
        zh ? '香港大学' : 'The University of Hong Kong',
        'https://www.hku.hk/' + (zh ? 'sc' : 'en'),
      ],
      [
        zh ? '蚂蚁集团' : 'Ant Group',
        'https://www.antgroup.com/' + (zh ? '' : 'en'),
      ],
      [zh ? '细胞壁' : 'CyboPal', 'https://cybopal.com/'],
      [
        zh ? '快手' : 'Kuaishou',
        'https://www.kuaishou.com/' + (zh ? 'cn' : 'en'),
      ],
    ]) {
      const link = page.getByRole('link', { name, exact: true });
      await expect(link).toHaveAttribute('href', url);
      await expect(link).toHaveAttribute('target', '_blank');
      const logo = link.locator('img');
      await expect(logo).toBeVisible();
      await logo.evaluate((img) => img.decode());
    }
  }
});

test('B from a project returns to the selected résumé tab', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.locator('[data-arcade-character]').click();
  const profile = page.frameLocator('.pc-window:not([hidden]) iframe');
  const resume = profile.locator('[data-profile-tab][href="#resume"]');
  await resume.click();
  await expect(resume).toHaveAttribute('aria-current', 'page');
  const project = profile.getByRole('link', { name: /skillfit/i });
  await project.click();
  await expect(
    page.locator('.pc-window:not([hidden]) [data-reader-viewport] h1'),
  ).toContainText(/skillfit/i);
  await page.locator('[data-pc-action="back"]').click();
  await expect(resume).toBeVisible();
  await expect(resume).toHaveAttribute('aria-current', 'page');
  await expect(project).toBeFocused();
});

test('reloading a language switch preserves the open article until it is closed', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/arcade/?resume=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('link', { name: '博客', exact: true }).click();
  const post = posts.get('tools-an-agent-can-read');
  await page
    .getByRole('link', { name: post.zh.title })
    .and(page.locator('.reader-row[href$="/blog/tools-an-agent-can-read/"]'))
    .click();
  const viewport = page.locator('.pc-window [data-reader-viewport]');
  const article = viewport.locator('h1');
  await expect(article).toHaveText(post.zh.title);
  await page.getByRole('link', { name: 'Read this page in English' }).click();
  await expect(article).toHaveText(post.en.title);
  await expect(page).toHaveURL(/\/$/);
  await viewport.evaluate((element) => {
    element.scrollTop = 720;
  });
  const scrollTop = () => viewport.evaluate((element) => element.scrollTop);
  const before = await scrollTop();
  expect(before).toBeGreaterThan(600);
  await expect
    .poll(() => page.evaluate(() => history.state?.arcadeReader?.scrollTop))
    .toBe(before);
  await reloadHistoryEntry(page);
  await expect(article).toHaveText(post.en.title);
  await expect
    .poll(async () => Math.abs((await scrollTop()) - before), {
      timeout: 1500,
    })
    .toBeLessThan(3);

  await page.locator('[data-pc-action="back"]').click();
  await expect(
    viewport.getByRole('heading', { level: 1, name: 'Blog', exact: true }),
  ).toBeVisible();
  await page.locator('[data-pc-action="back"]').click();
  await expect(page.locator('.pc-window')).toHaveCount(0);
  await reloadHistoryEntry(page);
  await expect(
    page.getByRole('navigation', { name: 'Main menu' }),
  ).toBeVisible();
  await expect(page.locator('.pc-window')).toHaveCount(0);
});

test('language and reload preserve the résumé behind a linked project', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-arcade-character]').click();
  const profile = page.frameLocator('.pc-window:not([hidden]) iframe');
  const resume = profile.locator('[data-profile-tab][href="#resume"]');
  await resume.click();
  await profile.getByRole('link', { name: /skillfit/i }).click();
  const heading = page.locator(
    '.pc-window:not([hidden]) [data-reader-viewport] h1',
  );
  await expect(heading).toContainText(/skillfit/i);
  await page.getByRole('link', { name: 'Read this page in Chinese' }).click();
  await expect(page).toHaveURL(/\/zh\/arcade\/$/);
  await expect(heading).toContainText(/skillfit/i);
  await reloadHistoryEntry(page);
  await expect(heading).toContainText(/skillfit/i);
  await page.locator('[data-pc-action="back"]').click();
  await expect(resume).toHaveAttribute('aria-current', 'page');
  await expect(resume).toHaveText('简历');
});

test('system controls expose their visible labels to assistive technology', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/zh/arcade/?resume=1', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.theme-toggle')).toHaveAccessibleName(
    /^浅色.*切换到深色主题$/,
  );
  const audio = page.locator('.terminal-sound-control');
  await expect(audio).toHaveAccessibleName('音效开');
  await audio.click();
  await expect(audio).toHaveAccessibleName('音效关');
  await expect(page.locator('.language-link')).toHaveAccessibleName(
    /^EN.*English$/,
  );

  await page.goto('/zh/arcade/blog/agent-rsi/', {
    waitUntil: 'domcontentloaded',
  });
  const language = page.locator('.reader-language');
  const visible = await language.innerText();
  expect(await language.getAttribute('aria-label')).toContain(visible.trim());
});

test('Life opened from About returns to the profile, including after translating', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.locator('[data-arcade-character]').click();
  const active = page.frameLocator('.pc-window:not([hidden]) iframe');
  const life = active.locator('.profile-story a[href="/arcade/life/"]');
  await life.click();
  await expect(active.locator('.life-intro')).toBeVisible();
  await page.keyboard.press('b');
  await expect(life).toBeFocused();
  await life.click();
  await active.getByRole('link', { name: 'Game cartridge 02' }).click();
  await expect(active.getByRole('link', { name: 'Next cover' })).toBeVisible();
  await page.getByRole('link', { name: 'Read this page in Chinese' }).click();
  await expect(active.locator('.life-intro h1')).toHaveText('生活');
  await expect(
    active.getByRole('heading', { name: '游戏卡带 02' }),
  ).toBeVisible();
  await expect(page.locator('[data-pc-action=open]')).toBeDisabled();
  await page.locator('[data-pc-action="back"]').click();
  await expect(active.getByRole('link', { name: '游戏卡带 02' })).toBeFocused();
  await page.locator('[data-pc-action="back"]').click();
  await expect(active.locator('.profile-sheet h1')).toHaveText('Steven Huang');
  await page.keyboard.press('b');
  await expect(page.locator('.pc-window')).toHaveCount(0);
});

test('the bilingual introduction covers work, study and hobbies without the experimental protocol', async ({
  page,
}) => {
  for (const [path, work, school, hobbies, experiment] of [
    [
      '/about/',
      'LLMs and AI agents',
      'University of Hong Kong',
      'playing video games',
      'RSI experiment',
    ],
    ['/zh/about/', '大模型和 Agent', '香港大学', '打游戏', 'RSI 实验'],
  ]) {
    await page.goto(path);
    const intro = page.locator('.profile-intro');
    for (const topic of [work, school, hobbies])
      await expect(intro).toContainText(topic);
    await expect(intro).not.toContainText(/model calls|模型调用|两组/);
    await expect(intro.getByRole('link', { name: experiment })).toHaveAttribute(
      'href',
      /blog\/agent-rsi\/$/,
    );
    await expect(
      page.getByRole('link', { name: /GitHub/ }).first(),
    ).toBeVisible();
  }
});

test('About links still open in the cabinet while the portrait is loading', async ({
  page,
}) => {
  const release = Promise.withResolvers();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  await page.route('**/*', async (route) => {
    const request = route.request();
    if (
      request.resourceType() === 'image' &&
      request.frame().url().includes('/about/')
    )
      await release.promise;
    await route.continue().catch(() => {});
  });
  try {
    await page.locator('[data-arcade-character]').click();
    const profile = page.frameLocator('.pc-window:not([hidden]) iframe');
    await profile
      .getByRole('link', { name: 'RSI experiment' })
      .click({ noWaitAfter: true });
    await expect(page.locator('[data-reader-viewport] h1')).toBeVisible();
    await page.locator('[data-pc-action="back"]').click();
    await expect(
      profile.getByRole('link', { name: 'RSI experiment' }),
    ).toBeFocused();
  } finally {
    release.resolve();
  }
});

test('both shelves show the six picks without old previews or training tools', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  for (const [path, films, games, firstTitle] of [
    ['/life/', 'Films', 'Games', 'Interstellar'],
    ['/zh/life/', '电影', '游戏', '星际穿越'],
  ]) {
    await page.goto(path);
    await expect(
      page.locator('.life-intro').getByText(firstTitle, { exact: true }),
    ).toBeVisible();
    for (const category of [films, games]) {
      const shelf = page.getByRole('region', { name: category, exact: true });
      await expect(shelf.getByRole('link')).toHaveCount(3);
      const covers = shelf.getByRole('img');
      await expect(covers).toHaveCount(3);
      for (const image of await covers.all()) {
        await expect(image).toBeVisible();
        expect(await image.evaluate((img) => img.naturalWidth)).toBeGreaterThan(
          0,
        );
      }
    }
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText(
      /Chungking Express|Outer Wilds|重庆森林|蔚蓝|NHS/,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});

test('the complete shelf fits the arcade and returns focus from a cover', async ({
  page,
}) => {
  const scenes = [];
  page.on('request', (request) => {
    if (request.url().endsWith('-scene.webp')) scenes.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/arcade/?resume=1');
  await page.getByRole('link', { name: '生活', exact: true }).click();
  const active = page.frameLocator('.pc-window:not([hidden]) iframe');
  for (const [width, height] of [
    [615, 791],
    [320, 568],
    [568, 320],
    [844, 390],
    [1280, 820],
  ]) {
    await page.setViewportSize({ width, height });
    await waitForShelfPaint(page);
    await expect(
      page.locator('.pc-window:not([hidden]) iframe'),
    ).toBeInViewport({ ratio: 0.99 });
    await expect(
      active.getByRole('link', { name: '电影封套 01' }),
    ).toBeInViewport({ ratio: 0.99 });
    await expect(
      active.getByRole('link', { name: '游戏卡带 03' }),
    ).toBeInViewport({ ratio: 0.99 });
  }
  expect(scenes).toEqual([]);
  await active.getByRole('link', { name: '电影封套 03' }).click();
  await active.getByRole('link', { name: '下一张' }).click();
  await expect(
    active.getByRole('heading', { name: '游戏卡带 01' }),
  ).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(
    active.getByRole('heading', { name: '电影封套 03' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(active.getByRole('link', { name: '电影封套 03' })).toBeFocused();
});

test('the cabinet can select and browse the covers without a mouse', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 615, height: 791 });
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Life', exact: true }).click();
  const active = page.frameLocator('.pc-window:not([hidden]) iframe');
  const open = page.locator('[data-pc-action=open]');
  const back = page.locator('[data-pc-action=back]');
  await expect(open).toBeEnabled();
  await page.locator('[data-pc-direction=down]').click();
  await page.locator('[data-pc-direction=right]').click();
  await expect(
    active.getByRole('link', { name: 'Game cartridge 02' }),
  ).toBeFocused();
  await open.click();
  await expect(
    active.getByRole('heading', { name: 'Game cartridge 02' }),
  ).toBeVisible();
  await expect(open).toBeDisabled();
  await page.locator('[data-pc-direction=left]').click();
  await expect(
    active.getByRole('heading', { name: 'Game cartridge 01' }),
  ).toBeVisible();
  await back.click();
  await expect(
    active.getByRole('link', { name: 'Game cartridge 01' }),
  ).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('a');
  await expect(
    active.getByRole('heading', { name: 'Film sleeve 01' }),
  ).toBeVisible();
  await back.click();
  await back.click();
  await expect(
    page.getByRole('navigation', { name: 'Main menu' }),
  ).toBeVisible();
});

test('a direct cover link keeps its artwork across languages', async ({
  page,
}) => {
  await page.goto('/life/#ruins');
  await expect(
    page.getByRole('heading', { name: 'Game cartridge 02' }),
  ).toBeVisible();
  await page.getByRole('link', { name: /Chinese/ }).click();
  await expect(page).toHaveURL(/zh\/life\/#ruins$/);
  await expect(
    page.getByRole('heading', { name: '游戏卡带 02' }),
  ).toBeVisible();
});

test('opening the featured sleeve shows the film note and keeps it when translated', async ({
  page,
}) => {
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Life', exact: true }).click();
  const life = page.frameLocator('.pc-window:not([hidden]) iframe');
  await life.getByRole('link', { name: /Film sleeve 01/ }).click();
  await expect(
    life.getByRole('heading', { name: 'Interstellar', exact: true }),
  ).toBeVisible();
  await expect(life.getByText('2014', { exact: true })).toBeVisible();
  await expect(life.getByRole('article').getByText('Film note')).toBeVisible();
  await expect(life.getByText(/messages/)).toBeVisible();
  await page.getByRole('link', { name: 'Read this page in Chinese' }).click();
  await expect(
    life.getByRole('heading', { name: '星际穿越', exact: true }),
  ).toBeVisible();
  await expect(life.getByRole('article').getByText('电影短评')).toBeVisible();
  await expect(life.getByText(/留言/)).toBeVisible();
  await page.locator('[data-pc-action=back]').click();
  await expect(life.getByRole('link', { name: /电影封套 01/ })).toBeFocused();
});

test('the first cartridge opens a bilingual game note without assumed playtime or platform', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/zh/life/');
  await page.getByRole('link', { name: /游戏卡带 01/ }).click();
  await expect(
    page.getByRole('heading', { name: '潜水员戴夫', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('article').getByText('游戏短评')).toBeVisible();
  await expect(page.getByText(/氧气/)).toBeVisible();
  await page.getByRole('link', { name: /English/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Dave the Diver', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('article').getByText('2023')).toBeVisible();
  await expect(page.getByRole('article').getByText(/oxygen/)).toBeVisible();
  await expect(page.getByRole('article')).not.toContainText(/hours|hrs|\bPC\b/);
  await page.keyboard.press('b');
  await expect(
    page.getByRole('link', { name: /Game cartridge 01/ }),
  ).toBeFocused();
});

test('the cabinet projects a film, slots a cartridge and ejects it on B, respecting reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.heard = [];
    document.addEventListener('terminal:sound', (e) =>
      window.heard.push(e.detail),
    );
  });
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Life', exact: true }).click();
  const life = page.frameLocator('.pc-window:not([hidden]) iframe');
  const open = page.locator('[data-pc-action=open]');
  const back = page.locator('[data-pc-action=back]');
  await expect(open).toBeEnabled();
  await open.click();
  const player = life.getByRole('status');
  await expect(player).toHaveText('Starting projector');
  await expect(open).toBeDisabled();
  await expectPlaybackFinished(player, 'projector startup');
  await back.click();
  await life.getByRole('link', { name: /Game cartridge 01/ }).click();
  await expect(player).toHaveText('Inserting cartridge');
  await expectPlaybackFinished(player, 'cartridge insertion');
  await back.click();
  await expect(player).toHaveText('Ejecting cartridge');
  await expectPlaybackFinished(player, 'cartridge ejection');
  await expect(
    life.getByRole('link', { name: /Game cartridge 01/ }),
  ).toBeFocused();
  expect(
    await page.evaluate(() =>
      window.heard.filter((c) => ['projector', 'insert', 'eject'].includes(c)),
    ),
  ).toEqual(['projector', 'insert', 'eject']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open.click();
  await expect(
    life.getByRole('heading', { name: 'Dave the Diver' }),
  ).toBeVisible();
  await expect(player).toBeHidden();
});

test('opening a film or game keeps the shelf still until the player covers it', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 615, height: 791 });
  await page.goto('/arcade/life/');
  const player = page.getByRole('status');
  for (const name of ['Interstellar', 'Dave the Diver']) {
    const pick = page.getByRole('link', { name: new RegExp(name) });
    await pick.focus();
    const handoff = await pick.evaluate(async (link) => {
      if (!(link instanceof HTMLAnchorElement))
        throw new Error('Expected a cover link');
      const rack = link.closest('.cabinet');
      const title = document.querySelector('.life-intro');
      const picture = document.querySelector(link.hash + ' article img');
      const visible = (element) =>
        element.checkVisibility({
          visibilityProperty: true,
          opacityProperty: true,
        });
      const sample = () => {
        const { top, height } = rack.getBoundingClientRect();
        return {
          shelf: visible(rack),
          detail: visible(picture),
          title: visible(title),
          top: Math.round(top),
          height: Math.round(height),
        };
      };
      await document.fonts.ready;
      await picture.decode();
      const frame = () =>
        new Promise((resolve) => requestAnimationFrame(resolve));
      await frame();
      const before = sample();
      const changed = new Promise((resolve) =>
        window.addEventListener('hashchange', resolve, { once: true }),
      );
      link.click();
      const first = sample();
      await changed;
      // The next paint can land after the handoff on a slow renderer.
      // Check the actual start and the opacity when the shelf disappears.
      const playing = sample();
      const prop = document.querySelector('.player .prop');
      const start = prop.getBoundingClientRect().top;
      // The standalone shelf and the note can have different heights.
      while (!visible(picture) && visible(rack)) await frame();
      return {
        before,
        first,
        playing,
        coverOpacity: Number(
          getComputedStyle(prop.closest('.player'), '::before').opacity,
        ),
        shift: prop.getBoundingClientRect().top - start,
      };
    });
    expect(handoff.before.shelf).toBe(true);
    expect(handoff.before.title).toBe(true);
    expect(handoff.before.detail).toBe(false);
    expect(handoff.first).toEqual(handoff.before);
    expect(handoff.playing).toEqual(handoff.before);
    expect(handoff.coverOpacity).toBe(1);
    expect(Math.abs(handoff.shift)).toBeLessThan(1);
    await expectPlaybackFinished(player, `opening ${name}`);
    await expect(page.getByRole('article')).toContainText(name);
    await page.getByRole('link', { name: 'Back to shelf' }).click();
    await expect(pick).toBeFocused();
    await expectPlaybackFinished(player, `closing ${name}`);
  }
});

test('B during insertion returns to the shelf without showing the unopened game', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/arcade/life/');
  const pick = page.getByRole('link', { name: /Dave the Diver/ });
  await pick.evaluate((link) => {
    if (!(link instanceof HTMLAnchorElement))
      throw new Error('Expected a cover link');
    // Hold the launch before the player covers the shelf.
    window.addEventListener(
      'hashchange',
      () => {
        for (const animation of document.getAnimations()) animation.pause();
      },
      { once: true },
    );
    link.click();
  });
  await expect(page.getByRole('status')).toHaveText('Inserting cartridge');
  await page.keyboard.press('b');
  await expect(pick).toBeFocused();
  expect(await page.getByRole('status').isVisible()).toBe(false);
  expect(await page.locator('.art-view:visible').count()).toBe(0);
});

test('returning a cartridge never exposes the shelf before the deck covers the scene', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/arcade/life/#orbit');
  const scene = page.getByRole('article');
  await expect(scene).toBeVisible();
  const back = page.getByRole('link', { name: 'Back to shelf' });
  const earlyShelf = await back.evaluate(async (link) => {
    if (!(link instanceof HTMLAnchorElement))
      throw new Error('Missing return link');
    const artwork = link.closest('section').querySelector('article img');
    const player = document.querySelector('[role="status"]');
    const exposed = () =>
      !artwork.checkVisibility({
        visibilityProperty: true,
        opacityProperty: true,
      }) &&
      (!player.checkVisibility() ||
        Number(getComputedStyle(player).opacity) < 1);
    // :target can change a frame before hashchange starts the player.
    const frame = () =>
      new Promise((resolve) => requestAnimationFrame(resolve));
    await frame();
    const changed = new Promise((resolve) =>
      window.addEventListener('hashchange', resolve, { once: true }),
    );
    link.click();
    const before = exposed();
    await changed;
    const during = exposed();
    // Sample the exact scene handoff. The next frame on a busy WebKit runner
    // can be after the whole eject animation, when the shelf should be visible.
    const scene = link.closest('section');
    const hide = scene
      .getAnimations()
      .find((a) => a.animationName.includes('offstage'));
    const handoff = hide.effect.getComputedTiming().endTime;
    for (const animation of player.getAnimations({ subtree: true }))
      animation.currentTime = handoff;
    hide.currentTime = handoff;
    return {
      before,
      during,
      hidden: !artwork.checkVisibility({ visibilityProperty: true }),
      covered:
        !exposed() &&
        Number(getComputedStyle(player, '::before').opacity) === 1,
    };
  });
  expect(earlyShelf).toEqual({
    before: false,
    during: false,
    hidden: true,
    covered: true,
  });
  await expectPlaybackFinished(page.getByRole('status'), 'cartridge ejection');
  await expect(scene).toBeHidden();
  await expect(
    page.getByRole('link', { name: /Game cartridge 01/ }),
  ).toBeFocused();
});

test('turning from a game to a film never leaves both scenes on screen', async ({
  page,
}) => {
  await page.goto('/life/#orbit');
  const previous = page.getByRole('link', { name: 'Previous cover' });
  const visible = await previous.evaluate((link) => {
    if (!(link instanceof HTMLAnchorElement))
      throw new Error('Missing previous cover link');
    link.click();
    return [...document.querySelectorAll('article')].filter((article) =>
      article.checkVisibility(),
    ).length;
  });
  expect(visible).toBe(1);
  await expect(page.getByRole('article')).toContainText(
    'Pirates of the Caribbean',
  );
});

test('only the open landscape illustration moves, and reduced motion stops it', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/life/#harbour');
  const articles = page.locator('article');
  const seen = new Set();
  const movingScenes = () =>
    articles.evaluateAll((items) =>
      items
        .filter((item) =>
          item
            .getAnimations({ subtree: true })
            .some(
              (animation) =>
                animation.playState === 'running' &&
                animation.effect?.getTiming().iterations === Infinity,
            ),
        )
        .map((item) => item.querySelector('img')?.src),
    );
  for (let index = 0; index < 6; index++) {
    const illustration = page.getByRole('article').getByRole('img');
    const { src, width, height, displayedWidth } = await illustration.evaluate(
      async (img) => {
        await img.decode();
        return {
          src: img.src,
          displayedWidth: img.clientWidth,
          width: img.naturalWidth,
          height: img.naturalHeight,
        };
      },
    );
    seen.add(src);
    expect(width).toBeGreaterThan(height);
    expect(width).toBeGreaterThanOrEqual(displayedWidth);
    await expect.poll(movingScenes).toEqual([src]);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(movingScenes).toEqual([]);
    await page.keyboard.press('ArrowRight');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
  expect(seen.size).toBe(6);
});

// Exercise live rotation on every cover without sharing a timeout across 24 paints.
for (let slot = 0; slot < 6; slot++) {
  test(`the entire note fits next to its artwork on small screens (cover ${slot + 1})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/arcade/?resume=1');
    await page.getByRole('link', { name: 'Life', exact: true }).click();
    const life = page.frameLocator('.pc-window:not([hidden]) iframe');
    const covers = life.locator('.life-entry a');
    await expect(covers).toHaveCount(6);
    await covers.nth(slot).click();
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [812, 620],
    ]) {
      await page.setViewportSize({ width, height });
      await waitForShelfPaint(page);
      const sample = life.getByRole('article');
      await expect(sample.locator('p')).toBeInViewport({ ratio: 0.99 });
      await expect(sample.getByRole('img')).toBeInViewport({ ratio: 0.42 });
    }
    await page.locator('[data-pc-action=back]').click();
    await expect(covers.nth(slot)).toBeVisible();
  });
}

test('an immediate eject cuts off the scheduled start jingle', async ({
  page,
}) => {
  // Render the same Web Audio graph offline so no speakers or timing sleeps are needed.
  await page.addInitScript(() => {
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(1, 44100, 44100);
        window.recording = this;
      }
      get state() {
        return 'running';
      }
    };
  });
  await page.goto('/arcade/life/');
  const levels = await page.evaluate(async () => {
    const cue = (detail) =>
      document.dispatchEvent(new CustomEvent('terminal:sound', { detail }));
    cue('insert');
    cue('eject');
    const samples = (await window.recording.startRendering()).getChannelData(0);
    const peak = (part) =>
      part.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    return [peak(samples.subarray(0, 22050)), peak(samples.subarray(26460))];
  });
  expect(levels[0]).toBeGreaterThan(0.001);
  expect(levels[1]).toBeLessThan(0.0001);
});

test('a stationary pointer cannot undo the next shelf selection after B', async ({
  page,
}) => {
  await page.goto('/life/');
  const first = page.getByRole('link', { name: /Interstellar/ });
  const second = page.getByRole('link', { name: /Lock, Stock/ });
  const title = page.locator('[data-selected-title]');
  await first.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('article')).toBeVisible();
  await page.keyboard.press('b');
  await expect(first).toBeFocused();

  // A repaint can send the old cover another move at identical coordinates.
  const pointer = { pointerType: 'mouse', clientX: 24, clientY: 32 };
  await first.dispatchEvent('pointermove', pointer);
  await page.keyboard.press('ArrowRight');
  await expect(second).toBeFocused();
  await first.dispatchEvent('pointermove', pointer);
  await expect(title).toHaveText(/Lock, Stock/);
  await first.dispatchEvent('pointermove', { ...pointer, clientX: 25 });
  await expect(title).toHaveText('Interstellar');
});

test('all six picks open their own artwork and note in both languages', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const picks = [
    ['Interstellar', '星际穿越', '2014'],
    ['Lock, Stock and Two Smoking Barrels', '两杆大烟枪', '1998'],
    ['Pirates of the Caribbean', '加勒比海盗', '2003'],
    ['Dave the Diver', '潜水员戴夫', '2023'],
    ['Grand Theft Auto', 'GTA 系列', null],
    ['Red Dead Redemption 2', '荒野大镖客 2', '2018'],
  ];
  for (const [lang, path] of ['/life/', '/zh/life/'].entries()) {
    await page.goto(path);
    const art = new Set();
    for (const [index, pick] of picks.entries()) {
      const entry = page.getByRole('link', { name: new RegExp(pick[lang]) });
      const cover = entry.getByRole('img');
      const coverSrc = await cover.getAttribute('src');
      const shape = await cover.evaluate(async (img) => {
        await img.decode();
        return img.naturalWidth / img.naturalHeight;
      });
      if (index < 3) expect(shape).toBeLessThan(1);
      else expect(shape).toBeGreaterThan(1);
      await entry.focus();
      await expect(page.locator('.life-intro')).toContainText(pick[lang]);
      await entry.click();
      const article = page.getByRole('article');
      await expect(article.getByRole('heading')).toContainText(pick[lang]);
      await expect(article).toContainText(
        pick[2] ?? (lang ? '系列' : 'Series'),
      );
      const label =
        index < 3 ? ['Film note', '电影短评'] : ['Game note', '游戏短评'];
      await expect(article).toContainText(label[lang]);
      await expect(article).not.toContainText(/Draft note|短评草稿/);
      await expect(article.locator('p')).not.toBeEmpty();
      const image = article.getByRole('img');
      await image.evaluate((img) => img.decode());
      const sceneSrc = await image.getAttribute('src');
      expect(sceneSrc).not.toBe(coverSrc);
      art.add(sceneSrc);
      await page.keyboard.press('b');
      await expect(entry).toBeFocused();
    }
    expect(art.size).toBe(6);
  }
});

test('turning an open cover keeps the player out of the way, even across shelves', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.heard = [];
    document.addEventListener('terminal:sound', (event) =>
      window.heard.push(event.detail),
    );
  });
  await page.goto('/arcade/?resume=1');
  await page.getByRole('link', { name: 'Life', exact: true }).click();
  const life = page.frameLocator('.pc-window:not([hidden]) iframe');
  const player = life.getByRole('status');
  await life.getByRole('link', { name: /Interstellar/ }).click();
  await expect(player).toHaveText('Starting projector');
  await expectPlaybackFinished(player, 'projector startup');
  await life.getByRole('link', { name: 'Next cover' }).click();
  await expect(life.getByRole('article')).toContainText('Lock, Stock');
  await waitForShelfPaint(page);
  expect(await player.isVisible()).toBe(false);
  await page.keyboard.press('ArrowRight');
  await page.locator('[data-pc-direction=right]').click();
  await expect(life.getByRole('article')).toContainText('Dave the Diver');
  await waitForShelfPaint(page);
  expect(await player.isVisible()).toBe(false);
  await life.getByRole('link', { name: 'Previous cover' }).click();
  await expect(life.getByRole('article')).toContainText(
    'Pirates of the Caribbean',
  );
  await page.locator('[data-pc-action=back]').click();
  await expect(
    life.getByRole('link', { name: /Pirates of the Caribbean/ }),
  ).toBeFocused();
  expect(
    await page.evaluate(() =>
      window.heard.filter((c) =>
        ['projector', 'insert', 'eject', 'page'].includes(c),
      ),
    ),
  ).toEqual(['projector', 'page', 'page', 'page', 'page']);
});

test('all six shelf labels fit under their covers at phone and desktop sizes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [path, menu] of [
    ['/arcade/?resume=1', 'Life'],
    ['/zh/arcade/?resume=1', '生活'],
  ]) {
    await page.goto(path);
    await page.getByRole('link', { name: menu, exact: true }).click();
    const life = page.frameLocator('.pc-window:not([hidden]) iframe');
    const covers = life.locator('.life-entry a');
    await expect(covers).toHaveCount(6);
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [615, 791],
      [475, 576],
      [1100, 740],
      [1280, 820],
    ]) {
      await page.setViewportSize({ width, height });
      await waitForShelfPaint(page);
      const issues = await covers.evaluateAll(async (links) => {
        await document.fonts.ready;
        return links.flatMap((link) => {
          const plate = link.querySelector('.plate');
          const label = plate.getBoundingClientRect();
          const cover = link.querySelector('img').getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(plate);
          const text = range.getBoundingClientRect();
          const name = link.getAttribute('aria-label').split(' · ').at(-1);
          if (
            plate.innerText.trim().replace(/\s+/g, ' ') !== name ||
            text.left < label.left - 1 ||
            text.right > label.right + 1 ||
            text.top < cover.bottom ||
            text.bottom > label.bottom + 1 ||
            text.top < label.top - 1 ||
            text.bottom > innerHeight + 1 ||
            text.left < 0 ||
            text.right > innerWidth ||
            cover.width < 25 ||
            cover.top < 0
          )
            return [
              {
                name,
                rendered: plate.innerText,
                text: text.toJSON(),
                label: label.toJSON(),
                cover: cover.toJSON(),
              },
            ];
          return [];
        });
      });
      const size = menu + ' ' + width + 'x' + height;
      expect(issues, size).toEqual([]);
      expect(
        await life
          .locator('html')
          .evaluate((el) => el.scrollHeight - innerHeight),
        size,
      ).toBeLessThanOrEqual(1);
    }
  }
});
