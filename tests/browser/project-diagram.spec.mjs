import { expect, test } from '@playwright/test';

for (const [name, path, label] of [
  [
    'English skillfit',
    '/projects/skillfit/',
    /baseline.*treatment.*token cost/i,
  ],
  ['中文 skillfit', '/zh/projects/skillfit/', /基线配置.*新配置.*Token 成本/],
  [
    'English DeviceAgent Arena',
    '/projects/device-agent-arena/',
    /harness.*tools.*observation.*next decision.*final state.*full trajectory/i,
  ],
  [
    '中文 DeviceAgent Arena',
    '/zh/projects/device-agent-arena/',
    /Harness.*工具.*观测.*下一次决策.*最终状态.*完整轨迹/,
  ],
]) {
  test(`${name} diagram has a complete accessible description`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole('img', { name: label })).toBeVisible();
  });
}
