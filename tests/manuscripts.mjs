// Read the source independently of Astro, including when Playwright tests a CI artifact.
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

const root = new URL('../src/content/', import.meta.url);
export function files(folder) {
  return readdirSync(new URL(folder + '/', root), { recursive: true }).filter(
    (file) => file.endsWith('.md'),
  );
}

function manuscript(path) {
  const text = readFileSync(new URL(path, root), 'utf8');
  const header = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!header) throw new Error(path + ': missing frontmatter');
  return { ...parse(header[1]), body: text.slice(header[0].length) };
}

export const articles = new Map();
export const drafts = new Set();
for (const file of files('articles')) {
  const [slug, name] = file.split('/');
  const entry = manuscript('articles/' + file);
  if (entry.draft) drafts.add(slug);
  const article = articles.get(slug) ?? {};
  article[name.slice(0, -3)] = entry;
  for (const field of ['date', 'project', 'related', 'sources'])
    if (entry[field]) article[field] = entry[field];
  articles.set(slug, article);
}
for (const slug of drafts) articles.delete(slug);

export const notes = new Map();
for (const file of files('notes')) {
  const { draft, date, link, body } = manuscript('notes/' + file);
  if (draft) continue;
  const [en, zh] = body
    .trim()
    .split(/^##[ \t]+/m)
    .slice(1)
    .map((section) => {
      const [title, ...lines] = section.trim().split(/\r?\n/);
      return {
        title: title.trim(),
        paragraphs: lines
          .join('\n')
          .trim()
          .split(/\n\s*\n/),
      };
    });
  notes.set(file.slice(0, -3), { date, link, en, zh });
}

export function newestFirst(entries) {
  return [...entries].sort(
    ([a, x], [b, y]) => y.date.localeCompare(x.date) || a.localeCompare(b),
  );
}
