import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const bilingual = z.object({ en: text, zh: text });
const date = z.union([
  z.iso.date(),
  z.date().transform((value) => value.toISOString().slice(0, 10)),
]);
const draft = z.boolean().default(false);
const source = z.object({
  title: z.union([text, bilingual]),
  url: z.httpUrl(),
  date: date.optional(),
  postscript: z.literal(true).optional(),
});

// Keep the file name as the identifier. Never silently slugify two names into one.
function files(kind: 'articles' | 'notes', valid: RegExp) {
  return glob({
    base: './src/content/' + kind,
    pattern: '**/*.md',
    generateId: ({ entry }) => {
      const id = entry.slice(0, -3);
      if (!valid.test(id) || id.startsWith('articles/'))
        throw new Error('Invalid ' + kind + ' path: ' + entry);
      return id;
    },
  });
}

export const collections = {
  articles: defineCollection({
    loader: files('articles', /^[a-z0-9]+(?:-[a-z0-9]+)*\/(en|zh)$/),
    schema: z.object({
      draft,
      // One draft flag hides the whole pair, including an empty translation.
      title: z.string().trim(),
      summary: z.string().trim(),
      date: date.optional(),
      project: text.optional(),
      related: z.array(text).min(1).optional(),
      sources: z.array(source).min(1).optional(),
    }),
  }),
  notes: defineCollection({
    loader: files('notes', /^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    schema: z.object({
      draft,
      date,
      link: z
        .object({
          url: z.union([
            z.httpUrl(),
            z.string().regex(/^\/(?:[a-z0-9-]+\/)*$/),
          ]),
          label: bilingual,
        })
        .optional(),
    }),
  }),
};
