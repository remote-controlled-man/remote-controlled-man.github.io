import { execFileSync } from 'node:child_process';

const manuscript =
  /^src\/content\/(?:articles\/[a-z0-9-]+\/(?:en|zh)|notes\/[a-z0-9-]+)\.md$/;

const articleAsset =
  /^src\/content\/articles\/[a-z0-9]+(?:-[a-z0-9]+)*\/assets\/(?:\.gitkeep|[a-z0-9_-]+\.(?:png|webp|jpe?g|avif|svg))$/;

export function contentOnly(paths) {
  return (
    paths.length > 0 &&
    paths.every((path) => manuscript.test(path) || articleAsset.test(path))
  );
}

function changedFiles(base) {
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
if (import.meta.main)
  console.log('content=' + contentOnly(changedFiles(process.env.BASE_SHA)));
