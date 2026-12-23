import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function createDraft(kind, slug, root = 'src/content') {
  if (
    !['article', 'note'].includes(kind) ||
    !slug ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    (kind === 'article' && slug === 'articles')
  ) {
    throw new Error('Usage: npm run draft -- <article|note> <lowercase-slug>');
  }
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Hong_Kong',
  }).format(new Date());
  const header = `---\ndraft: true\ndate: '${date}'\n`;
  const save = (path, body) => writeFile(path, body, { flag: 'wx' });
  if (kind === 'note') {
    const file = join(root, 'notes', slug + '.md');
    await save(file, header + '---\n\n## English title\n\n## 中文标题\n');
    return [file];
  }
  const folder = join(root, 'articles', slug);
  await mkdir(folder);
  const assets = join(folder, 'assets');
  await mkdir(assets);
  await save(join(assets, '.gitkeep'), '');
  const en = join(folder, 'en.md'),
    zh = join(folder, 'zh.md');
  const fields = "title: ''\nsummary: ''\n---\n";
  await save(en, header + fields);
  await save(zh, '---\n' + fields);
  return [en, zh];
}
if (import.meta.main) {
  try {
    const files = await createDraft(process.argv[2], process.argv[3]);
    console.log(files.join('\n'));
    if (process.argv[2] === 'article')
      console.log(
        'Keep images in ./assets/ and reference them with ![Alt text](./assets/image.svg).',
      );
    console.log(
      'Check the date and remove "draft: true" when both languages are ready for local preview.',
    );
  } catch (error) {
    console.error(
      error.code === 'EEXIST'
        ? 'This slug is already in use. No files were replaced.'
        : error.message,
    );
    process.exitCode = 1;
  }
}
