# Steven Huang — personal website

A bilingual, static Astro website. The English homepage lives at `/` and the Chinese one at `/zh/`. Both link to the full arcade at `/arcade/` and `/zh/arcade/`. The two entrances share the same articles, notes, projects, theme and saved outfit. Ordinary links such as `/blog/agent-rsi/` open with the personal site navigation. Their arcade equivalents (`/arcade/blog/agent-rsi/` or `/zh/arcade/blog/agent-rsi/`) keep the cabinet interface, including after a reload or language change. The path determines the presentation, so the two views can stay open in separate tabs.
The site is configured for `https://remote-controlled-man.github.io/`.

## Run locally

Requires Node.js 22.23.4 or newer; Node.js 24 is used in deployment.

```sh
npm ci
npm run dev
```

Open the local address printed by Astro. To verify the production build:

```sh
npm run verify
npm run preview
```

## Write a post or note

Start a draft from the project root. Pick a stable, lowercase name with hyphens. The command refuses to replace existing work. Use one of these examples.

```sh
npm run draft -- article what-i-tried
npm run draft -- note after-the-run
```

- Each article draft starts with `en.md`, `zh.md` and an `assets/` folder in `src/content/articles/<slug>/`. Fill in each title, summary, and Markdown body. Use level-two headings for chapters. Keep the shared date and optional references in one file. See [an example with sources](src/content/articles/agent-next-change/en.md). The slug becomes the URL under `/blog/`. The name `articles` is reserved for the archive.
- Date a reference by when the cited version became available. If a later postscript cites a newer source, date the postscript in both translations and put `postscript: true` next to that source’s `date`. [See an example](src/content/articles/rsi-credit/en.md). The content check flags newer sources without this marker.
- To connect an article to a project, add `project: skillfit` (or another existing project ID) next to the shared date. The article and project link to each other in both languages and layouts.
- For links to other posts, add `related: [agent-rsi, rua-rsi]` next to the shared date. Use article slugs once. The site picks the title and URL for the reader’s language and layout.
- Each note lives in `src/content/notes/<slug>.md`. Replace the two headings with the English and Chinese titles, in that order. Write plain text below each, separating paragraphs with blank lines. A source link is optional. For another page on this site, set `link.url` to the English path (for example `/blog/agent-rsi/`). The Chinese version goes to the corresponding Chinese page. See [an example](src/content/notes/lightrag-retry-budget.md).
- Check the date before removing `draft: true`. The starter uses today's date in Hong Kong. Set it to the relevant date of the work in YYYY-MM-DD format. A draft on either translation hides the pair from the site. Draft files in a public repository are still readable there.
- Start `npm run dev` for local preview. Remove the draft flag when both languages are ready. The homepage, blog, arcade index, and sitemap update from the files. Notes share the timeline URL with individual anchors.
- Run `npm run check:content` for edits to manuscripts and their images. This checks formatting, builds the static site and compares both layouts and languages, latest links, dates, archives, sources and sitemap against the files. It runs locally and publishes nothing. If formatting needs attention, use `npx prettier --write` followed by the path of the file you edited.

### Illustrations and comparisons

Keep each article’s images in `src/content/articles/<slug>/assets/`. The draft command adds an empty `.gitkeep` so Git preserves the directory before the first image is added. Both translations can reference the same image using `./assets/`. Use a standalone Markdown image where the reader needs it. Translate the alt text and optional caption in each file. Astro sets the image dimensions and generates the URL for both layouts.

```md
![The parcel moves beyond the gripper.](./assets/conveyor.svg 'At 20 cm/s it travels 10 cm in half a second.')
```

For a bar chart, use a fenced `chart` block in each manuscript. Use the same order and numbers in both languages, with at least two nonnegative values. The caption is optional. [See the model call comparison](src/content/articles/agent-rsi/en.md).

````md
```chart
title: Total model calls
values:
  Direct: 7
  With recap: 17
caption: Both runs passed all 68 checks.
```
````

Use `npm run check:content` for these edits. CI takes the same short path for manuscripts, `assets/.gitkeep` and PNG, JPEG, WebP, AVIF or SVG images directly inside the article’s `assets/` directory. Use lowercase filenames with letters, digits, hyphens or underscores. Changes to templates, styles or the Markdown processor run full verification.

## Update the site

- `src/data/site.ts` defines routes, bilingual copy, and project and resource links. The Astro collections in `src/content.config.ts` feed `src/data/articles.ts` and `src/data/journal.ts`.
- `src/components/Site.astro` renders direct pages. Readers can share an article, note, or project URL. Use `pathFor(view, locale, arcade)` to keep links in the active layout. The ordinary pages are canonical and listed in the sitemap. Arcade copies use the same source, with a content window and expanded reading on supported archives.
- `src/data/reader-routes.ts` is the shared rule for reading routes. Edit it when adding an archive that uses the in-cabinet reader.
- `src/layouts/Personal.astro` supplies common navigation, with `src/styles/home.css` for the personal site and `src/styles/pages.css` for its inner pages. The arcade uses `src/styles/site-shell.css` and `src/styles/reader.css`. Its main menu additionally loads `src/styles/arcade-shell.css` for startup, cabinet, menu, and scenery styles.
- `src/data/arcade-art.ts` lists the day and night scene assets. `src/data/arcade-harbor.ts` defines the boat courses, schedule, and wake timing. The browser tests check the foreground artwork against the sampled openings in `src/data/arcade-window-apertures.ts`.
- The photo supplied by Steven is in `src/assets/steven-huang.jpg` and appears on the About page.

Run the browser checks against the build after making interaction or layout changes:

```sh
npm run verify
npx playwright install chromium firefox webkit
npm run test:browser
```

The SVGO overrides keep its selector and parser dependencies up to date. Recheck them when upgrading Astro or SVGO. Before removing either pin, run `npm ls svgo css-select css-what domutils`, `npm audit` and a clean build. Compare the optimized SVG output with the previous build.

The shortwave game opens directly at `/arcade/#signal` or `/zh/arcade/#signal`. Old links ending in `/#signal` still work. The article, résumé, and other direct pages retain their ordinary links and text without JavaScript.

Project descriptions come from the public repositories. Keep public claims, evidence, and limitations aligned when updating copy. Do not add non-public internship details.

## GitHub Pages

Before pushing, check `git status --short --untracked-files=all` for missing or unrelated files. For a site release, run `npm ci` in a clean copy and run the checks for the changed files. Verify the built `dist/index.html`, the bilingual `404.html`, nested article URLs and `sitemap.xml`. The content checks follow local links and fragment targets across the generated HTML.

Use the user-site repository named `remote-controlled-man.github.io`. In **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**.

The [Pages workflow](.github/workflows/pages.yml) uses the [changed files](scripts/check-scope.mjs) across the entire push or pull request to choose the checks.

| Changes                                                                           | Checks                                                           | Deploy on `main` |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------- |
| Only `AGENTS.md` or `README.md` at the repository root, or both                   | Pushes skip the workflow. Pull requests only classify the files. | No               |
| Articles, notes or supported article assets, optionally with either root document | `npm run check:content`                                          | Yes              |
| Any other file, unknown comparison base or manual run                             | `npm run verify` and `npm run test:browser`                      | Yes              |

The documentation exception covers only those two exact paths. Files under `public/` ship with the site. A documentation-only push leaves any ongoing release alone, so the last Pages deployment can be older than the latest Git commit.

For a content push, CI also compares the current tree with the last successful Pages push to `main`. If a previous code change failed or was cancelled and is still pending, the new push runs the full suite. A missing baseline also triggers full checks.

Full checks build the site once. Six parallel jobs test the same Pages artifact with two workers each. Chromium and Firefox each run one job. Playwright splits desktop WebKit and mobile WebKit into two jobs each. All six must pass before deployment.

After Pages deploys, the same job checks `/revision.txt` against the commit and compares the live files with the [build hashes](scripts/pages-manifest.mjs). It covers both languages and layouts, the home and blog pages, changed articles and their images, the journal when notes change, and the scripts and styles linked from those pages. Without a comparison baseline it checks all published articles. No browser installation is needed.

Only mismatches and failed requests retry, after 2 seconds and then 5 seconds. A failed **Verify the live Pages release** step lists the affected paths. The site has already deployed and no automatic rollback occurs.

The four WebKit jobs use the [official Playwright image](https://playwright.dev/docs/docker) with browsers and Ubuntu dependencies preinstalled. They still run `npm ci` for project dependencies. When upgrading Playwright, match the image tag in [pages.yml](.github/workflows/pages.yml) to the `playwright-core` version in `package-lock.json`. The workflow test checks the match. Chromium and Firefox install their own browsers on the runner.

To compare setup times, include the Actions **Initialize containers** step. A fresh runner still pulls and unpacks the image.

The browser log lists every test duration. The [timing reporter](scripts/slow-steps.mjs) also prints the five slowest browser actions or assertions in each run and adds them to the GitHub Actions job summary. No trace files are uploaded.

After `npm run verify`, use the project and shard from the job name to reproduce it locally. This command runs the first half of mobile WebKit.

```sh
npm run test:browser -- --project=mobile-webkit --shard=1/2 --workers=2 --fully-parallel --forbid-only
```

Omit `--shard` to run the whole browser project. To match the WebKit jobs on a Linux machine without a GPU, prefix the command with `WEBKIT_SKIA_ENABLE_CPU_RENDERING=1`. This lets Skia paint directly on the CPU and avoids the overhead of software OpenGL. Leave it unset to compare with the default renderer.

Pull requests never deploy. To restore a previous site version, revert the relevant source commit and let the workflow redeploy it.

This repository is separate from the profile README repository. It does not change the existing `agent-context-memory-guide` project site. If a custom domain is added later, recheck that project's inherited domain and resource paths.

## Assets

Every file in `public/` is copied into the release. Keep unused source art in the local, Git-ignored `.asset-archive/` directory.

DM Sans and DM Mono are served locally. Their SIL Open Font License texts are included in `public/fonts/`.
Silkscreen is served locally for arcade lettering. Its license is included beside the font.

No analytics, remote fonts, or live GitHub API calls are required by the website.
