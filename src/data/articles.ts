import { getCollection, type CollectionEntry } from 'astro:content';

export type ArticleId = `blog/${string}`;
type Entry = CollectionEntry<'articles'>;
type Article = {
  en: Entry;
  zh: Entry;
  date: string;
  project?: string;
  related: ArticleId[];
  sources: Entry['data']['sources'];
};

function collect(entries: Entry[]) {
  const posts: Record<ArticleId, Article> = {};
  for (const [slug, pair] of Object.entries(
    Object.groupBy(entries, (entry) => entry.id.split('/')[0]),
  )) {
    if (!pair || pair.some((entry) => entry.data.draft)) continue;
    const en = pair.find((entry) => entry.id.endsWith('/en'));
    const zh = pair.find((entry) => entry.id.endsWith('/zh'));
    if (!en?.body?.trim() || !zh?.body?.trim())
      throw new Error(
        slug +
          ': provide both en.md and zh.md or mark the draft with draft: true',
      );
    if (
      !en.data.title ||
      !zh.data.title ||
      !en.data.summary ||
      !zh.data.summary
    )
      throw new Error(slug + ': add a title and summary to both translations');
    const date = en.data.date ?? zh.data.date;
    if (
      !date ||
      (en.data.date && zh.data.date && en.data.date !== zh.data.date)
    )
      throw new Error(slug + ': expected one common date');
    if (en.data.sources && zh.data.sources)
      throw new Error(slug + ': put shared sources in one translation only');
    const sources = en.data.sources ?? zh.data.sources;
    if (
      en.data.project &&
      zh.data.project &&
      en.data.project !== zh.data.project
    )
      throw new Error(slug + ': expected one common project');
    const project = en.data.project ?? zh.data.project;
    if (en.data.related && zh.data.related)
      throw new Error(slug + ': put related posts in one translation only');
    const related = en.data.related ?? zh.data.related ?? [];
    if (related.includes(slug) || new Set(related).size !== related.length)
      throw new Error(slug + ': expected distinct links to other posts');
    posts[`blog/${slug}`] = {
      en,
      zh,
      date,
      sources,
      project,
      related: related.map((id): ArticleId => `blog/${id}`),
    };
  }
  for (const [slug, post] of Object.entries(posts)) {
    for (const id of post.related)
      if (!posts[id]) throw new Error(slug + ': unknown related post ' + id);
  }
  return posts;
}
export const articles = collect(await getCollection('articles'));
export const articleIds = (Object.keys(articles) as ArticleId[]).sort(
  (a, b) =>
    articles[b].date.localeCompare(articles[a].date) || a.localeCompare(b),
);
export const isArticle = (id: string): id is ArticleId =>
  Object.hasOwn(articles, id);
