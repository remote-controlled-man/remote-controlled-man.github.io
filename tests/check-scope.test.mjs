import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import playwright from '../playwright.config.mjs';
import { checkScope } from '../scripts/check-scope.mjs';

const workflow = parse(
  readFileSync(
    new URL('../.github/workflows/pages.yml', import.meta.url),
    'utf8',
  ),
);

test('only root documentation can skip a Pages push without cancelling an active deployment', () => {
  assert.deepEqual(workflow.on.push['paths-ignore'], [
    'AGENTS.md',
    'README.md',
  ]);
  assert.ok('workflow_dispatch' in workflow.on);
  assert.ok('pull_request' in workflow.on);
  assert.equal(workflow.on.pull_request?.['paths-ignore'], undefined);
});

test('a documentation PR reports a check without installing dependencies or producing a site', () => {
  const { build, deploy } = workflow.jobs;
  const install = build.steps.find((step) => step.run === 'npm ci');
  const upload = build.steps.find((step) =>
    step.uses?.startsWith('actions/upload-pages-artifact@'),
  );
  const scope = build.steps.find((step) =>
    step.run?.includes('scripts/check-scope.mjs'),
  );
  assert.ok(scope && install && upload);
  assert.ok(build.steps.indexOf(scope) < build.steps.indexOf(install));
  const output = `steps.${scope.id}.outputs.scope`;
  assert.equal(install.if, `${output} != 'docs'`);
  // Full PRs consume the archive in the browser jobs. A content PR has no consumer.
  assert.equal(
    upload.if,
    `${output} == 'full' || (github.event_name == 'push' && ${output} == 'content')`,
  );
  const gate = (command) =>
    build.steps.find((step) => step.run === command)?.if;
  assert.equal(gate('npm run check:content'), `${output} == 'content'`);
  assert.equal(gate('npm run verify'), `${output} == 'full'`);
  assert.equal(build.outputs.scope, '${{ ' + output + ' }}');
  assert.match(deploy.if, /github\.event_name != 'pull_request'/);
});

test('build and browser jobs run npm ci without a shared npm cache', () => {
  for (const job of ['build', 'browser']) {
    const { steps } = workflow.jobs[job];
    const setup = steps.find((step) =>
      step.uses?.startsWith('actions/setup-node@'),
    );
    assert.equal(setup.with.cache, undefined, job);
    assert.equal(setup.with['package-manager-cache'], false, job);
    assert.ok(
      steps.some((step) => step.run === 'npm ci'),
      job,
    );
  }
});

test('full checks run each browser shard once on the Pages artifact', () => {
  const { build, browser } = workflow.jobs;
  assert.equal(browser.needs, 'build');
  assert.equal(browser.if, "needs.build.outputs.scope == 'full'");
  assert.equal(browser.strategy['fail-fast'], false);
  const shards = playwright.projects.flatMap(({ name, use }) => {
    const engine = use.browserName ?? use.defaultBrowserType;
    const parts = engine === 'webkit' ? ['1/2', '2/2'] : ['1/1'];
    return parts.map((shard) => ({ project: name, engine, shard }));
  });
  assert.deepEqual(browser.strategy.matrix.include, shards);
  assert.ok(browser.name.includes('${{ matrix.shard }}'));
  const download = browser.steps.find((step) =>
    step.uses?.startsWith('actions/download-artifact@'),
  );
  assert.equal(download.with.name, 'github-pages');
  const commands = browser.steps.map((step) => step.run).filter(Boolean);
  assert.ok(commands.some((cmd) => cmd.includes('artifact.tar')));
  assert.ok(
    commands.some(
      (cmd) =>
        cmd.includes('playwright install') &&
        cmd.includes('${{ matrix.engine }}'),
    ),
  );
  const runs = (steps) =>
    steps.filter((step) => step.run?.includes('npm run test:browser'));
  assert.equal(runs(build.steps).length, 0);
  assert.equal(runs(browser.steps).length, 1);
  const { run: command, env } = runs(browser.steps)[0];
  assert.equal(
    env?.WEBKIT_SKIA_ENABLE_CPU_RENDERING,
    "${{ matrix.engine == 'webkit' && '1' || '' }}",
  );
  assert.ok(command.includes('--project=${{ matrix.project }}'));
  assert.ok(command.includes('--shard=${{ matrix.shard }}'));
  assert.ok(command.includes('--fully-parallel'));
  // A CLI reporter override would silently drop the timing summary.
  assert.ok(!command.includes('--reporter'));
  assert.deepEqual(playwright.reporter, [
    ['list'],
    ['./scripts/slow-steps.mjs'],
  ]);
});

test('only WebKit runs in the official image for the locked Playwright version', () => {
  const { browser } = workflow.jobs;
  const { packages } = JSON.parse(
    readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'),
  );
  const version = packages['node_modules/playwright-core'].version;
  const image = `mcr.microsoft.com/playwright:v${version}-noble`;
  assert.equal(
    browser.container,
    "${{ matrix.engine == 'webkit' && '" + image + "' || '' }}",
  );

  const installs = browser.steps.filter((step) =>
    step.run?.includes('playwright install'),
  );
  assert.equal(installs.length, 1);
  assert.equal(installs[0].if, "matrix.engine != 'webkit'");
  assert.match(installs[0].run, /playwright install --with-deps --only-shell/);
  const run = browser.steps.find((step) =>
    step.run?.includes('npm run test:browser'),
  );
  assert.ok(browser.steps.indexOf(installs[0]) < browser.steps.indexOf(run));
  assert.equal(run.if, undefined);
  assert.equal(installs[0]['continue-on-error'], undefined);
  assert.equal(run['continue-on-error'], undefined);
  assert.ok(run.run.includes('--workers=2'));
  assert.ok(run.run.includes('--forbid-only'));
});

test('a full deployment requires a successful browser matrix and content may skip it', () => {
  const { deploy } = workflow.jobs;
  assert.deepEqual(deploy.needs, ['build', 'browser']);
  const gate = deploy.if.replace(/\s+/g, ' ');
  assert.ok(gate.includes('!cancelled()'));
  assert.ok(gate.includes("github.ref == 'refs/heads/main'"));
  assert.ok(gate.includes("needs.build.result == 'success'"));
  assert.ok(
    gate.includes(
      "needs.build.outputs.scope == 'full' && needs.browser.result == 'success'",
    ),
  );
  assert.ok(
    gate.includes(
      "github.event_name == 'push' && needs.build.outputs.scope == 'content' && needs.browser.result == 'skipped'",
    ),
  );
});

test('Pages checks the deployed files without a second checkout or browser install', () => {
  const { build, deploy } = workflow.jobs;
  const manifest = build.steps.find((step) => step.id === 'release');
  assert.ok(manifest);
  assert.ok(
    build.steps.indexOf(manifest) <
      build.steps.findIndex((step) =>
        step.uses?.startsWith('actions/upload-pages-artifact@'),
      ),
  );
  assert.equal(
    manifest.env.LAST_SUCCESS_SHA,
    '${{ steps.published.outputs.sha }}',
  );
  assert.equal(build.outputs.manifest, '${{ steps.release.outputs.manifest }}');
  const [publish, check] = deploy.steps;
  assert.match(publish.uses, /^actions\/deploy-pages@/);
  assert.equal(check.env.SITE_URL, '${{ steps.deployment.outputs.page_url }}');
  assert.equal(check.env.MANIFEST, '${{ needs.build.outputs.manifest }}');
  assert.equal(check.if, undefined);
  assert.equal(check['continue-on-error'], undefined);
  assert.doesNotMatch(check.run, /npm ci|playwright/);
});

test('manual runs and first pushes default to full verification', () => {
  for (const base of ['', '0'.repeat(40)]) {
    const result = execFileSync(process.execPath, ['scripts/check-scope.mjs'], {
      cwd: new URL('../', import.meta.url),
      env: { ...process.env, BASE_SHA: base },
      encoding: 'utf8',
    });
    assert.equal(result.trim(), 'scope=full');
  }
});

test('content cannot bypass code from a cancelled or failed push', () => {
  const { steps } = workflow.jobs.build;
  const published = steps.find((step) => step.id === 'published');
  const changes = steps.find((step) => step.id === 'changes');
  assert.equal(published.if, "github.event_name == 'push'");
  assert.match(published.run, /branch=main&event=push&status=success/);
  assert.equal(
    changes.env.LAST_SUCCESS_SHA,
    '${{ steps.published.outputs.sha }}',
  );
  const note = 'src/content/notes/hello.md';
  const code = 'src/components/Journal.astro';
  assert.equal(checkScope([note], [note, code]), 'full');
  assert.equal(checkScope([note], []), 'full');
  assert.equal(checkScope([note], ['README.md', note]), 'content');
  assert.equal(checkScope([note, code], [note]), 'full');
});

test('documentation alone needs no build, but a documentation file under public is published', () => {
  for (const path of workflow.on.push['paths-ignore'])
    assert.equal(checkScope([path]), 'docs');
  assert.equal(checkScope(['AGENTS.md', 'README.md']), 'docs');
  assert.equal(checkScope(['public/README.md']), 'full');
});

test('documentation does not change the checks needed for other files', () => {
  for (const path of [
    'src/content/articles/hello-world/en.md',
    'src/content/articles/hello-world/assets/example.svg',
    'src/content/notes/hello.md',
  ]) {
    assert.equal(checkScope(['README.md', path, 'AGENTS.md']), 'content');
    assert.equal(
      checkScope(['AGENTS.md', path, 'scripts/check-scope.mjs']),
      'full',
    );
  }
});

test('manuscripts and their own image assets use the content checks', () => {
  const post = 'src/content/articles/hello-world/zh.md',
    note = 'src/content/notes/hello.md';
  const assets = 'src/content/articles/hello-world/assets/';
  assert.equal(checkScope([post, note]), 'content');
  for (const ext of ['svg', 'png', 'jpg', 'jpeg', 'webp', 'avif'])
    assert.equal(checkScope([assets + 'plot-01_zh.' + ext]), 'content', ext);
  assert.equal(
    checkScope([
      post,
      assets + '.gitkeep',
      assets + 'trace.svg',
      assets + 'capture.webp',
    ]),
    'content',
  );
  for (const batch of [
    [],
    [post, 'src/content/articles/hello-world/trace.svg'],
    [post, 'src/content/articles/hello-world/plugin.js'],
    [post, assets + 'plot.svg.js'],
    [post, assets + '../other.svg'],
    [post, assets + 'en.md'],
    [note, 'src/content/notes/hello/assets/trace.svg'],
    [assets + 'trace.svg', 'scripts/draft.mjs'],
    [post, 'src/components/Journal.astro'],
    [note, 'src/styles/reader.css'],
    [post, 'src/content.config.ts'],
    ['src/content/articles/hello/en.mdx'],
    ['README.md', 'src/data/site.ts'],
    ['.github/workflows/pages.yml'],
  ]) {
    assert.equal(checkScope(batch), 'full');
  }
});
