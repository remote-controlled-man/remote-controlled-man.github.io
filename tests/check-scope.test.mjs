import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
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
  for (const step of [install, upload])
    assert.equal(step.if, `${output} != 'docs'`);
  const gate = (command) =>
    build.steps.find((step) => step.run === command)?.if;
  assert.equal(gate('npm run check:content'), `${output} == 'content'`);
  assert.equal(gate('npm run verify'), `${output} == 'full'`);
  assert.equal(
    build.steps.find((step) => step.run?.startsWith('npx playwright install'))
      ?.if,
    `${output} == 'full'`,
  );
  assert.equal(gate('npm run test:browser'), `${output} == 'full'`);
  assert.equal(build.outputs.scope, '${{ ' + output + ' }}');
  assert.match(deploy.if, /needs\.build\.outputs\.scope != 'docs'/);
  assert.match(deploy.if, /github\.event_name != 'pull_request'/);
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
