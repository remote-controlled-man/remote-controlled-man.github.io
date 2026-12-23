import { satteri } from '@astrojs/markdown-satteri';
import { postFigures } from './scripts/post-figures.mjs';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://remote-controlled-man.github.io',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({ hastPlugins: [postFigures] }),
    syntaxHighlight: { type: 'shiki', excludeLangs: ['math', 'chart'] },
    shikiConfig: { theme: 'github-dark-high-contrast' },
  },
});
