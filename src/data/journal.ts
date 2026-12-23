import { getCollection } from 'astro:content';

// Short notes have two plain-text sections, English first. Keep them in one file.
export const journalEntries = (
  await getCollection('notes', (entry) => !entry.data.draft)
)
  .map(({ id, body, data }) => {
    const [before, en, zh, ...extra] = (body ?? '').split(/^##[ \t]+/m);
    if (before.trim() || !en || !zh || extra.length)
      throw new Error(id + ': expected two ## headings, English then Chinese');
    function section(value: string) {
      const [title, ...lines] = value.split(/\r?\n/);
      const text = lines.join('\n').trim();
      if (!title.trim() || !text)
        throw new Error(id + ': missing note title or text');
      return { title: title.trim(), paragraphs: text.split(/\n\s*\n/) };
    }
    const english = section(en),
      chinese = section(zh);
    return {
      id,
      date: data.date,
      link: data.link,
      title: { en: english.title, zh: chinese.title },
      body: { en: english.paragraphs, zh: chinese.paragraphs },
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
