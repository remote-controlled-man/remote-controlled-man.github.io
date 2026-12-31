import { expect, test } from '@playwright/test';
import { articles as posts } from '../manuscripts.mjs';
import { withPendingRequest } from './pending-request.mjs';

for (const boot of [true, false]) {
  test(`a slow arcade script keeps the first ${boot ? 'START' : 'menu'} click`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await withPendingRequest(
      page,
      '/_astro/PcDesktop.*.js',
      async (requested) => {
        await page.goto(boot ? '/arcade/?boot=1' : '/arcade/?resume=1', {
          waitUntil: 'commit',
        });
        await requested;
        const button = boot
          ? page.getByRole('button', { name: 'Press START' })
          : page.getByRole('link', { name: 'Blog', exact: true });
        await button.click({ noWaitAfter: true });
      },
    );
    await expect(page).toHaveURL('/arcade/');
    if (boot) {
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
      await expect(page.locator('[data-terminal-entry]')).toBeHidden();
    } else {
      await expect(page.locator('[data-reader-viewport] h1')).toHaveText(
        'Blog',
      );
    }
  });
}

for (const [path, target] of [
  ['?boot=1#signal', '[data-boot-start-prompt]'],
  ['#signal', '.pc-window[data-app-id="signal"]'],
  ['about/#resume', '.profile-resume'],
  ['life/#ruins', '#ruins.art-view'],
]) {
  test(`early language switch preserves the arcade view ${path}`, async ({
    page,
  }) => {
    // A deferred resource can delay the page scripts after the link is visible.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await withPendingRequest(page, '/terminal-audio.js', async (requested) => {
      await page.goto('/arcade/' + path, { waitUntil: 'commit' });
      await requested;
      await page
        .getByRole('link', { name: /Read this page in Chinese/ })
        .click({ noWaitAfter: true });
      await expect(page).toHaveURL('/zh/arcade/' + path);
      await expect(page.locator(target)).toBeVisible();
      if (path.startsWith('?boot')) {
        await page.locator(target).click();
        await expect(
          page.getByRole('region', { name: '短波接力', exact: true }),
        ).toBeVisible();
      }
    });
  });
}

for (const [root, menu, blog] of [
  ['/', 'Main menu', 'Blog'],
  ['/zh/', '主菜单', '博客'],
]) {
  test(`the old ${root}?resume=1 bookmark opens a usable arcade without START`, async ({
    page,
    baseURL,
  }) => {
    const bookmark = new URL(root + '?resume=1', baseURL).href;
    const arcade = new URL(root + 'arcade/?resume=1', baseURL).href;
    const documents = [];
    const earlyRequests = [];
    // WebKit can keep the bookmark's Referer on assets loaded by the arcade.
    // Use the start of the arcade document response as the boundary instead.
    let arcadeResponded = false;
    page.on('response', (response) => {
      if (response.url() === arcade && response.request().isNavigationRequest())
        arcadeResponded = true;
    });
    page.on('request', (request) => {
      if (request.isNavigationRequest()) documents.push(request.url());
      else if (!arcadeResponded) earlyRequests.push(request.url());
    });
    // Firefox can abort the old document mid-stream when location.replace wins.
    await page.setContent(`<a href="${bookmark}">Bookmark</a>`);
    await page
      .getByRole('link', { name: 'Bookmark' })
      .click({ noWaitAfter: true });
    const shortcuts = page.getByRole('navigation', { name: menu, exact: true });
    await expect(shortcuts).toBeVisible();
    await expect(page).toHaveURL(root + 'arcade/');
    await page.waitForLoadState('load');
    expect(documents).toEqual([bookmark, arcade]);
    expect(arcadeResponded).toBe(true);
    expect(earlyRequests).toEqual([]);
    // Firefox also uses the logo as a tab icon. Cache hits transfer no bytes.
    const transferred = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((entry) => entry.transferSize > 0)
        .map((entry) => entry.name),
    );
    expect(transferred).toEqual([...new Set(transferred)]);

    // Blog renders in the reader and should never create a temporary subframe.
    const frames = [];
    page.on('frameattached', (frame) => frames.push(frame.url()));
    await shortcuts.getByRole('link', { name: blog, exact: true }).click();
    await expect(
      page.locator('.pc-window [data-reader-viewport] h1'),
    ).toHaveText(blog);
    expect(frames).toEqual([]);
  });
}

test('a clean visit to the game link opens Signal Relay', async ({ page }) => {
  await page.goto('/zh/arcade/#signal');
  const game = page.getByRole('region', { name: '短波接力', exact: true });
  await expect(
    game.getByRole('button', { name: '发射', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(game).toHaveCount(0);
  await expect(page).toHaveURL(/\/zh\/arcade\/$/);
  await page.reload();
  await expect(page.getByRole('link', { name: '短波接力' })).toBeVisible();
  await page.getByRole('link', { name: '短波接力' }).click();
  await expect(game).toBeVisible();
});

test('the mobile cabinet can boot and open an external reading resource', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto('/zh/arcade/?boot=1');
  await page.getByRole('button', { name: '按 START', exact: true }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-boarding', /.+/);
  await page.getByRole('link', { name: '知识库', exact: true }).click();
  const frame = page.frameLocator('iframe[data-pc-frame]');
  const resource = frame.getByRole('link', { name: /Agent 上下文与记忆/ });
  await expect(resource).toHaveAttribute('target', '_blank');
  await expect(
    frame.getByRole('heading', { name: '知识库', exact: true }),
  ).toBeVisible();
  await expect(
    frame.getByRole('link', { name: '返回街机', exact: true }),
  ).toBeHidden();
  await expect
    .poll(() => page.locator('html').evaluate((el) => el.scrollWidth))
    .toBe(390);
});

test('changing language keeps the article open and returning preserves scroll', async ({
  page,
}) => {
  await page.goto('/zh/arcade/?resume=1');
  await page.getByRole('link', { name: '博客', exact: true }).click();
  const post = posts.get('tools-an-agent-can-read');
  await page
    .getByRole('link', { name: post.zh.title })
    .and(page.locator('.reader-row[href$="/blog/tools-an-agent-can-read/"]'))
    .click();
  const viewport = page.locator('.pc-window [data-reader-viewport]');
  await expect(
    viewport.getByRole('heading', {
      level: 1,
      exact: true,
      name: post.zh.title,
    }),
  ).toBeVisible();
  await viewport.evaluate((el) => {
    el.scrollTop = 720;
  });
  await page.getByRole('link', { name: 'Read this page in English' }).click();

  await expect(
    viewport.getByRole('heading', {
      level: 1,
      exact: true,
      name: post.en.title,
    }),
  ).toBeVisible();
  const scrollTop = () => viewport.evaluate((el) => el.scrollTop);
  await expect.poll(scrollTop).toBeGreaterThan(400);
  const before = await scrollTop();
  const expand = await viewport
    .getByRole('link', { name: 'Expand reader' })
    .boundingBox();
  await page.mouse.click(
    expand.x + expand.width / 2,
    expand.y + expand.height / 2,
  );
  await expect(page).toHaveURL(/\/blog\/tools-an-agent-can-read\//);
  await page.getByRole('link', { name: 'Back to arcade', exact: true }).click();
  await expect(
    viewport.getByRole('heading', {
      level: 1,
      exact: true,
      name: post.en.title,
    }),
  ).toBeVisible();
  await expect
    .poll(async () => Math.abs((await scrollTop()) - before))
    .toBeLessThan(3);
});

test('the room artwork and boat light use the same window openings', async ({
  page,
}) => {
  const { glassApertures } =
    await import('../../src/data/arcade-window-apertures.ts');
  await page.goto('/zh/arcade/?resume=1');
  for (const theme of ['day', 'night']) {
    const openings = await page.evaluate(
      async ({ theme, rows }) => {
        const response = await fetch(`/arcade-room-foreground-${theme}.webp`);
        const art = await createImageBitmap(await response.blob());
        const canvas = document.createElement('canvas');
        canvas.width = art.width;
        canvas.height = art.height;
        const context = canvas.getContext('2d');
        context.drawImage(art, 0, 0);
        return Object.fromEntries(
          rows.map((y) => {
            const left = 450;
            const span = 1090;
            const { data } = context.getImageData(left, y, span, 1);
            const runs = [];
            let start;
            for (let i = 0; i <= span; i++) {
              if (i < span && data[4 * i + 3] === 0) {
                start ??= i;
              } else if (start !== undefined) {
                if (i - start > 2) runs.push([left + start, left + i]);
                start = undefined;
              }
            }
            return [y, runs];
          }),
        );
      },
      { theme, rows: Object.keys(glassApertures).map(Number) },
    );
    expect(openings).toEqual(glassApertures);
  }
});

test('the harbor renders both headings with aligned wakes and reflections in daylight and at night', async ({
  page,
}) => {
  const rightbound = ['launch', 'coaster', 'ferry'];
  const leftbound = ['tug', 'junk'];

  const scenery = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (/^\/arcade-(waterfront|room-foreground)-/.test(path))
      scenery.push(path);
  });
  for (const theme of ['light', 'dark']) {
    scenery.length = 0;
    await page.emulateMedia({
      colorScheme: theme,
      reducedMotion: 'no-preference',
    });
    await page.goto('/zh/arcade/?resume=1');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const variant = theme === 'light' ? 'day' : 'night';
    expect([...new Set(scenery)].sort()).toEqual([
      `/arcade-room-foreground-${variant}.webp`,
      `/arcade-waterfront-${variant}.webp`,
    ]);

    const boats = await page.locator('.arcade-boat').evaluateAll((elements) => {
      const center = (element) => {
        const { left, width } = element.getBoundingClientRect();
        return left + width / 2;
      };
      return elements.map((element) => {
        const hull = element.querySelector('.arcade-ferry-hull');
        const wake = element.querySelector('.arcade-ferry-wake');
        const reflection = element.querySelector(
          '.arcade-ferry-water-reflection',
        );
        const animations = [element, hull, wake, reflection].flatMap((part) =>
          part.getAnimations(),
        );
        const read = (time) => {
          for (const animation of animations) {
            animation.pause();
            const { delay, duration } = animation.effect.getTiming();
            animation.currentTime = delay + Number(duration) + time;
          }
          return [center(hull), center(wake), center(reflection)];
        };
        const early = read(22000);
        const late = read(34000);
        return {
          id: element.className.split('--').at(-1),
          speed: late[0] - early[0],
          wakeOffset: late[1] - late[0],
          reflectionOffset: late[2] - late[0],
          hullHeading: parseFloat(getComputedStyle(hull).scale) || 1,
          reflectionHeading: Math.sign(
            parseFloat(getComputedStyle(reflection).scale),
          ),
        };
      });
    });

    expect(boats).toHaveLength(5);
    for (const boat of boats) {
      const heading = rightbound.includes(boat.id) ? 1 : -1;
      expect([...rightbound, ...leftbound]).toContain(boat.id);
      expect(boat.speed * heading, boat.id).toBeGreaterThan(0);
      expect(boat.wakeOffset * heading, boat.id).toBeLessThan(0);
      expect(boat.hullHeading, boat.id).toBe(heading);
      expect(boat.reflectionHeading, boat.id).toBe(heading);
      expect(Math.abs(boat.reflectionOffset), boat.id).toBeLessThan(2);
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.arcade-boat:visible')).toHaveCount(1);
  await expect(page.locator('.arcade-boat--ferry')).toBeVisible();
});

test('ordinary anchors and explicit standby use the startup screen', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const start = page.getByRole('button', { name: '按 START', exact: true });
  const game = page.getByRole('region', { name: '短波接力', exact: true });
  await page.goto('/zh/arcade/#main');
  await expect(start).toBeVisible();
  await page.goto('/zh/arcade/?boot=1#signal');
  await expect(start).toBeVisible();
  await expect(game).toHaveCount(0);
  await start.click();
  await expect(game).toBeVisible();
  await expect(page).toHaveURL(/\/zh\/arcade\/#signal$/);
  await page.goto('/zh/arcade/?boot=0#signal');
  await expect(game).toBeVisible();
});

test('the theme button completes when new harbor art is still loading', async ({
  page,
}) => {
  await page.emulateMedia({
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  });
  const art = Promise.withResolvers();
  await page.route('**/arcade-room-foreground-day.webp', async (route) => {
    await art.promise;
    await route.continue();
  });
  await page.goto('/zh/arcade/?resume=1', { waitUntil: 'domcontentloaded' });
  const sky = page.locator('.arcade-harbor-view > .arcade-scene-day');
  try {
    await page.getByRole('button', { name: '切换到浅色主题' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light', {
      timeout: 2500,
    });
    await expect(page.locator('html')).not.toHaveAttribute(
      'data-arcade-theme-blend',
      /.*/,
    );
    await expect(sky).toHaveCSS('opacity', '0');
    await sky.evaluate((layer) => {
      layer.addEventListener('transitionend', (event) => {
        if (event.propertyName === 'opacity' && event.target === layer)
          layer.dataset.faded = 'yes';
      });
    });
  } finally {
    art.resolve();
  }
  await expect(sky).toHaveAttribute('data-faded', 'yes');
  await expect(sky).toHaveCSS('opacity', '1');
});

test('Signal Relay can finish all three stages and start again', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#signal', { waitUntil: 'domcontentloaded' });
  const game = page.getByRole('region', { name: 'Signal Relay', exact: true });
  const turn = async (positions) => {
    for (const [row, column] of positions) {
      await game
        .getByRole('button', {
          name: new RegExp(`^Row ${row}, column ${column} · Mirror`),
        })
        .press('Enter');
    }
  };
  const send = () =>
    game.getByRole('button', { name: 'Fire', exact: true }).click();
  const next = () => game.getByRole('button', { name: 'Next stage' }).click();

  await send();
  await expect(game.getByText('The beam went off the board.')).toBeVisible();
  await turn([
    [5, 3],
    [2, 3],
  ]);
  await send();
  await next();

  await turn([
    [6, 5],
    [2, 5],
    [2, 2],
    [5, 2],
  ]);
  await send();
  await next();

  await send();
  await expect(
    game.getByText('You reached the receiver but skipped a relay.'),
  ).toBeVisible();
  await turn([
    [4, 2],
    [6, 2],
    [6, 5],
  ]);
  await send();
  await expect(game.getByText('All three stages clear.')).toBeVisible();
  await game.getByRole('button', { name: 'Play again' }).click();
  await expect(game.getByRole('status', { name: 'Stage' })).toHaveText('1 / 3');
});
