import { execFileSync } from 'node:child_process';

const manuscript =
  /^src\/content\/(?:articles\/[a-z0-9-]+\/(?:en|zh)|notes\/[a-z0-9-]+)\.md$/;

const articleAsset =
  /^src\/content\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*\/assets\/(?:\.gitkeep|[a-z0-9_-]+\.(?:png|webp|jpe?g|avif|svg))$/;

const repositoryDocs = new Set(['AGENTS.md', 'README.md']);

function fileScope(paths) {
  if (!paths.length) return 'full';
  const site = paths.filter((path) => !repositoryDocs.has(path));
  if (!site.length) return 'docs';
  return site.every((path) => manuscript.test(path) || articleAsset.test(path))
    ? 'content'
    : 'full';
}

export function checkScope(paths, sinceLastSuccess) {
  const scope = fileScope(paths);
  if (scope !== 'content' || sinceLastSuccess === undefined) return scope;
  // A later push can cancel the previous one before its browser checks finish.
  return fileScope(sinceLastSuccess) === 'content' ? 'content' : 'full';
}

export function changedFiles(base) {
  if (!base || !/^[a-f0-9]{40}$/.test(base) || /^0+$/.test(base)) return [];
  try {
    // A rename out of the content tree must also expose its original path.
    return execFileSync(
      'git',
      ['diff', '--name-only', '--no-renames', '-z', base, 'HEAD', '--'],
      { encoding: 'utf8' },
    )
      .split('\0')
      .filter(Boolean);
  } catch {
    console.warn('No reliable comparison available. Running the full suite.');
    return [];
  }
}

if (import.meta.main) {
  const { BASE_SHA, GITHUB_EVENT_NAME, LAST_SUCCESS_SHA } = process.env;
  const paths = changedFiles(BASE_SHA);
  const pending =
    GITHUB_EVENT_NAME === 'push' && LAST_SUCCESS_SHA !== BASE_SHA
      ? changedFiles(LAST_SUCCESS_SHA)
      : undefined;
  console.log('scope=' + checkScope(paths, pending));
}
