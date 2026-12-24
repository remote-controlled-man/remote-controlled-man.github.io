import { expect, test } from '@playwright/test';

// WebKit on macOS uses Option+Tab to include buttons and radio choices.
function tabToControl(page, browserName) {
  const optionTab = browserName === 'webkit' && process.platform === 'darwin';
  return page.keyboard.press(optionTab ? 'Alt+Tab' : 'Tab');
}

test('startup actions fit a narrow, short window in both languages', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [path, start, greeting, reply] of [
    ['/arcade/', 'Press START', 'Say hi', 'Hey!'],
    ['/zh/arcade/', '按 START', '打个招呼', '嗨！'],
  ]) {
    await page.goto(`${path}?boot=1`);
    const startButton = page.getByRole('button', { name: start, exact: true });
    const mascot = page.getByRole('button', { name: greeting, exact: true });
    await expect(startButton).toBeInViewport({ ratio: 1 });
    await expect(mascot).toBeInViewport({ ratio: 1 });
    await startButton.focus();
    await tabToControl(page, browserName);
    await expect(mascot).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('status').filter({ hasText: reply }),
    ).toBeVisible();
    await startButton.click();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  }
});

test('the animated boot keeps its progress in view on a short screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/zh/arcade/?boot=1');
  await page.getByRole('button', { name: '按 START', exact: true }).click();
  await expect(page.getByRole('progressbar')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('changing plans during the character nod cancels the delayed profile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto('/arcade/?resume=1');
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  const profile = page.locator('[data-arcade-character]');
  const windows = page.locator('.pc-window');
  const back = page.locator('[data-pc-action="back"]');
  await profile.click();
  await page.keyboard.press('Escape');
  await page.clock.runFor(500);
  await expect(windows).toHaveCount(0);
  await profile.click();
  await back.click();
  await page.clock.runFor(500);
  await expect(windows).toHaveCount(0);
  await expect(back).toBeDisabled();
  await profile.click();
  await page.getByRole('button', { name: 'Wardrobe', exact: true }).click();
  await page.clock.runFor(500);
  await expect(
    page.getByRole('dialog', { name: 'Character Select' }),
  ).toBeVisible();
  await expect(windows).toHaveCount(0);
  await page.keyboard.press('Escape');
  await profile.click();
  await page.clock.runFor(500);
  await expect(windows.locator('iframe')).toBeVisible();
});

test('wardrobe tabs, choices, and focus work by keyboard on mobile', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  const opener = page.getByRole('button', {
    name: 'Wardrobe',
    exact: true,
  });
  const wardrobe = page.getByRole('dialog', { name: 'Character Select' });
  const currentChoice = wardrobe.getByRole('radio', { checked: true });

  await opener.press('Enter');
  await expect(wardrobe.getByRole('button', { name: 'B Back' })).toBeVisible();
  await expect(wardrobe.getByRole('tab', { selected: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(wardrobe.getByRole('tab', { name: 'Shoes' })).toBeFocused();
  await tabToControl(page, browserName);
  await expect(currentChoice).toBeFocused();
  const initial = await currentChoice.getAttribute('value');
  await page.keyboard.press('ArrowRight');
  const chosen = await currentChoice.getAttribute('value');
  expect(chosen).not.toBe(initial);
  await page.keyboard.press('Escape');
  await expect(wardrobe).toBeHidden();
  await expect(opener).toBeFocused();

  await page.reload();
  await opener.press('Enter');
  await wardrobe.getByRole('tab', { name: 'Shoes' }).click();
  await expect(currentChoice).toHaveAttribute('value', chosen);
});

test('short windows keep the controls clear of the screen and the index reachable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  const menu = page.getByRole('dialog');
  for (const [width, height] of [
    [1024, 590],
    [920, 641],
    [600, 421],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    const screen = await page.locator('.pc-screen').boundingBox();
    const bar = await page.locator('.pc-taskbar').boundingBox();
    expect(screen.y + screen.height).toBeLessThanOrEqual(bar.y + 1);
    await expect(page.locator('.pc-controller')).toBeInViewport({
      ratio: 0.99,
    });
    await page.locator('[data-terminal-index]').click();
    await expect(menu).toBeInViewport({ ratio: 0.99 });
    await menu.getByRole('link').last().focus();
    await expect(menu.getByRole('link').last()).toBeInViewport({ ratio: 0.98 });
    await menu.getByRole('button', { name: 'Close index' }).click();
  }
  await page.goto('/arcade/blog/');
  await page.locator('[data-terminal-index]').click();
  await menu.getByRole('link').last().focus();
  await expect(menu.getByRole('link').last()).toBeInViewport({ ratio: 0.98 });
});

test('mouse and arrow keys share one main menu selection with the A button', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/arcade/?resume=1');
  const projects = page.getByRole('link', { name: 'Projects', exact: true });
  await projects.hover();
  await page.keyboard.press('a');
  await expect(
    page.getByRole('region', { name: 'Projects', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('b');
  await page.keyboard.press('ArrowLeft');
  await page.locator('[data-pc-action=open]').click();
  await expect(
    page.getByRole('region', { name: 'Wiki', exact: true }),
  ).toBeVisible();
});
