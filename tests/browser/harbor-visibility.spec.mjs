import { expect, test } from '@playwright/test';

test('different boats can be seen through the windows within the first minute', async ({
  page,
}) => {
  for (const [width, height, colorScheme] of [
    [606, 791, 'dark'],
    [606, 791, 'light'],
    [390, 760, 'dark'],
    [1280, 820, 'light'],
  ]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' });
    // The legacy address replaces the document before its load event.
    await page.goto('/zh/?resume=1', { waitUntil: 'commit' });
    await page.waitForURL('**/zh/arcade/');
    await expect(page.locator('[data-pc-workspace]')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute(
      'data-theme',
      colorScheme,
    );
    const frames = await page
      .locator('.arcade-scenery')
      .evaluate(async (scene, theme) => {
        const art = scene
          .querySelector('.arcade-scene-art')
          .getBoundingClientRect();
        const viewport = scene.getBoundingClientRect();
        const obstructions = [
          ...document.querySelectorAll(
            '.arcade-locations a, .arcade-avatar-art',
          ),
        ].map((element) => element.getBoundingClientRect());
        const inside = (rect, x, y) =>
          x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
        const image = await createImageBitmap(
          await (
            await fetch(
              `/arcade-room-foreground-${theme === 'dark' ? 'night' : 'day'}.webp`,
            )
          ).blob(),
        );
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, image.width, image.height);

        const boats = [...scene.querySelectorAll('.arcade-boat')].map(
          (element) => {
            const animation = element
              .getAnimations()
              .find((item) => item.animationName === 'harbor-ferry-crossing');
            animation.pause();
            return {
              animation,
              hull: element.querySelector('.arcade-ferry-hull'),
              id: element.className.split('--').at(-1),
            };
          },
        );
        const canSee = (hull) => {
          let exposed = 0;
          // Sample the body, below the mast and above the waterline.
          for (const vertical of [0.55, 0.7, 0.82]) {
            for (const horizontal of [
              0.15, 0.27, 0.38, 0.5, 0.62, 0.73, 0.85,
            ]) {
              const x = hull.left + hull.width * horizontal;
              const y = hull.top + hull.height * vertical;
              if (
                !inside(viewport, x, y) ||
                x < 0 ||
                x >= innerWidth ||
                y < 0 ||
                y >= innerHeight ||
                obstructions.some((rect) => inside(rect, x, y))
              )
                continue;
              const column = Math.floor(
                ((x - art.left) / art.width) * image.width,
              );
              const row = Math.floor(
                ((y - art.top) / art.height) * image.height,
              );
              const alpha = data[4 * (row * image.width + column) + 3];
              if (alpha < 64) exposed++;
            }
          }
          return hull.width >= 18 && exposed >= 10;
        };

        return Array.from({ length: 61 }, (_, index) => {
          for (const boat of boats) boat.animation.currentTime = index * 2000;
          return boats.flatMap(({ id, hull }) => {
            const bounds = hull.getBoundingClientRect();
            return canSee(bounds)
              ? [{ id, x: bounds.x + bounds.width / 2 }]
              : [];
          });
        });
      }, colorScheme);
    const since = (seconds) => frames.slice(0, seconds / 2 + 1);
    const seen = (frames) => new Set(frames.flat().map(({ id }) => id)).size;
    const label = `${width}×${height} ${colorScheme}`;
    if (width === 606) {
      const [start, afterTwoSeconds] = frames;
      expect(start, label).toHaveLength(2);
      const distances = start.map(({ id, x }) => {
        const boat = afterTwoSeconds.find((visible) => visible.id === id);
        expect(
          boat,
          `${label}: ${id} stays visible long enough to see its direction`,
        ).toBeDefined();
        return boat.x - x;
      });
      expect(distances.map(Math.sign).sort(), label).toEqual([-1, 1]);
      const [slower, faster] = distances.map(Math.abs).sort((a, b) => a - b);
      expect(faster, label).toBeGreaterThan(slower * 1.55);
    }
    expect(seen(since(12)), label).toBeGreaterThanOrEqual(2);
    expect(seen(since(22)), label).toBeGreaterThanOrEqual(3);
    expect(seen(since(60)), label).toBe(5);
    expect(
      since(12).some((boats) => boats.length === 2),
      label,
    ).toBe(true);
    expect(
      frames.every((boats) => boats.length <= 2),
      label,
    ).toBe(true);
  }
});
