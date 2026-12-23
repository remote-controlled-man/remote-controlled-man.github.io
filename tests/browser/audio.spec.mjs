import { expect, test } from '@playwright/test';

test('the cabinet releases a stalled startup track without waiting for the network', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let requested = false;
  await page.route('**/rcm-startup.wav', () => {
    requested = true;
  });
  await page.goto('/zh/arcade/?boot=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: '按 START', exact: true }).click();
  await expect.poll(() => requested).toBe(true);
  const audio = page.locator('[data-boot-audio]');
  await expect
    .poll(() => audio.evaluate((track) => track.paused), {
      timeout: 2300,
    })
    .toBe(true);
  await expect(page.getByRole('navigation', { name: '主菜单' })).toBeVisible();
});

test('the startup screen loads before START requests the local audio', async ({
  page,
}) => {
  const trackRequested = (request) =>
    new URL(request.url()).pathname === '/rcm-startup.wav';
  const requests = [];
  page.on('request', (request) => {
    if (trackRequested(request)) requests.push(request);
  });
  await page.goto('/zh/arcade/?boot=1', { waitUntil: 'domcontentloaded' });
  const start = page.getByRole('button', { name: '按 START', exact: true });
  await expect(start).toBeVisible();
  await page.waitForLoadState('load', { timeout: 5000 });
  expect(requests).toHaveLength(0);
  const audio = page.locator('[data-boot-audio]');
  expect(await audio.getAttribute('src')).toBeNull();

  const delivered = page.waitForResponse((response) =>
    trackRequested(response.request()),
  );
  await start.click();
  const response = await delivered;
  expect(response.ok()).toBe(true);
  // WebKit can omit headers on native media requests. Check the same URL
  // over HTTP as well as the player's real request above.
  const file = await page.request.get(response.url());
  expect(file.ok()).toBe(true);
  expect(file.headers()['content-type']).toContain('audio/');
  expect((await file.body()).toString('ascii', 8, 12)).toBe('WAVE');
  await expect(page.getByRole('navigation', { name: '主菜单' })).toBeVisible();
});
