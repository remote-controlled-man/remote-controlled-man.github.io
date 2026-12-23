export const blogPaths = {
  blog: 'blog/',
  articles: 'blog/articles/',
  journal: 'journal/',
} as const;
export type BlogFilter = keyof typeof blogPaths;

const readerLibraries = ['blog', 'journal', 'projects'] as const;

export type ReaderLibrary = 'blog' | 'projects';

export const readerPath = new RegExp(
  `^/(?:zh/)?(?:arcade/)?(?:${readerLibraries.join('|')})(?:/[a-z0-9-]+)?/?$`,
);
