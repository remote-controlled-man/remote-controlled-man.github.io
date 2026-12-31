import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../dist/', import.meta.url);
const readPage = (path) => readFile(new URL(`${path}index.html`, root), 'utf8');

test('visitors can read every section and project in English or Chinese and switch without losing the page', async () => {
  for (const path of [
    '',
    'arcade/',
    'projects/',
    'notes/',
    'blog/',
    'journal/',
    'about/',
    'life/',
    'projects/skillfit/',
    'projects/replyfold/',
    'projects/roborundiff/',
    'projects/device-agent-arena/',
  ]) {
    for (const lang of ['en', 'zh']) {
      const route = lang === 'en' ? path : `zh/${path}`;
      const html = await readPage(route);
      assert.match(
        html,
        lang === 'en' ? /<html[^>]*lang="en"/ : /<html[^>]*lang="zh-CN"/,
      );
      const counterpart = lang === 'en' ? `/zh/${path}` : `/${path}`;
      assert.ok(
        html.includes(`href="${counterpart}"`),
        `${route} needs its translated counterpart`,
      );
      assert.match(html, /<h1[\s>]/);
      assert.match(html, /<main[\s>]/);
      assert.match(html, /<body data-desktop-view=/);
      if (path && path !== 'arcade/') {
        assert.ok(
          html.includes('class="home-nav"') &&
            !html.includes('desktop-document'),
          `${route} keeps the public navigation without the cabinet window`,
        );
        const prefix = lang === 'en' ? '' : 'zh/';
        const cabinet = await readPage(prefix + 'arcade/' + path);
        assert.ok(cabinet.includes('class="desktop-window desktop-document"'));
        assert.ok(!cabinet.includes('class="home-nav"'));
        assert.ok(
          cabinet.includes(
            'href="/' + (prefix ? '' : 'zh/') + 'arcade/' + path + '"',
          ),
        );
        assert.ok(
          cabinet.includes(
            'rel="canonical" href="https://remote-controlled-man.github.io/' +
              route +
              '"',
          ),
        );
      }
    }
  }
});

test('the new bilingual home gives readers direct links and keeps the arcade optional', async () => {
  for (const prefix of ['', 'zh/']) {
    const home = await readPage(prefix);
    assert.ok(home.includes('href="/' + prefix + 'arcade/"'));
    assert.ok(home.includes('href="/' + prefix + 'blog/"'));
    assert.ok(home.includes('href="/' + prefix + 'about/"'));
    assert.ok(home.includes('href="/' + prefix + 'projects/"'));
    assert.ok(!home.includes('/arrival.js'));
    for (const project of [
      'transformers/pull/50616',
      'LightRAG/pull/4404',
      'openlit/pull/1591',
    ])
      assert.ok(home.includes(project));
    const arcade = await readPage(prefix + 'arcade/');
    assert.ok(arcade.includes('href="/' + prefix + '"'));
  }
});

test('the sitemap exposes both language versions at the chosen GitHub Pages origin', async () => {
  const xml = await readFile(new URL('sitemap.xml', root), 'utf8');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => match[1],
  );
  assert.equal(new Set(urls).size, urls.length);
  for (const path of [
    '',
    'arcade/',
    'blog/',
    'blog/articles/',
    'journal/',
    'projects/',
    'about/',
    'life/',
    'notes/',
    'projects/skillfit/',
    'projects/replyfold/',
    'projects/roborundiff/',
    'projects/device-agent-arena/',
  ]) {
    for (const prefix of ['', 'zh/'])
      assert.ok(
        urls.includes(
          'https://remote-controlled-man.github.io/' + prefix + path,
        ),
      );
  }
  for (const prefix of ['', 'zh/']) {
    for (const slug of ['agent-rsi', 'skydive-cua-rua', 'articles']) {
      assert.ok(
        urls.includes(
          `https://remote-controlled-man.github.io/${prefix}blog/${slug}/`,
        ),
      );
    }
  }
  assert.ok(urls.includes('https://remote-controlled-man.github.io/'));
  assert.ok(
    urls.includes(
      'https://remote-controlled-man.github.io/zh/projects/device-agent-arena/',
    ),
  );
  for (const url of urls) {
    assert.equal(
      new URL(url).origin,
      'https://remote-controlled-man.github.io',
    );
    await readPage(new URL(url).pathname.slice(1));
  }
});

test('the desktop offers one Blog and a separate Wiki for source material', async () => {
  const articlePath = 'blog/agent-rsi/';
  for (const [prefix, otherPrefix, lang, blogTitle, readingTitle, outcome] of [
    ['', 'zh/', 'en', 'Blog', 'Wiki', /65 checks[\s\S]*68 out of 68/],
    ['zh/', '', 'zh-CN', '博客', '知识库', /65 项[\s\S]*全部 68 项/],
  ]) {
    const [home, blog, reading, article] = await Promise.all([
      readPage(prefix + 'arcade/'),
      readPage(`${prefix}blog/`),
      readPage(`${prefix}notes/`),
      readPage(`${prefix}${articlePath}`),
    ]);
    const link = `href="/${prefix}${articlePath}"`;
    assert.ok(home.includes(`href="/${prefix}arcade/blog/"`));
    assert.ok(!home.includes(`href="/${prefix}arcade/journal/"`));
    assert.ok(blog.includes(`<h1>${blogTitle}</h1>`));
    assert.ok(blog.includes(link), `${lang} blog needs an article link`);
    assert.ok(reading.includes(`<h1>${readingTitle}</h1>`));
    assert.ok(reading.includes('LLM Paper Wiki'));
    assert.ok(
      reading.includes(prefix ? 'GitHub 论文笔记' : 'Paper notes on GitHub'),
    );
    assert.ok(reading.includes(prefix ? '专题网站' : 'Topic guide'));
    assert.match(
      reading,
      /href="https:\/\/github.com\/remote-controlled-man\/llm-paper-wiki"[^>]*target="_blank"/,
    );
    assert.match(
      reading,
      /href="https:\/\/remote-controlled-man\.github\.io\/agent-context-memory-guide\/"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/,
    );
    assert.ok(
      !reading.split('<main')[1]?.split('</main>')[0].includes(link),
      `${lang} reading is for source material`,
    );
    assert.ok(article.includes(`<html lang="${lang}"`));
    assert.match(article.split('<div class="post-body">')[1], outcome);
    assert.ok(
      article.includes(
        `class="language-link panel-tab reader-language" href="/${otherPrefix}${articlePath}"`,
      ),
      `${lang} article needs a link to the same article in the other language`,
    );
    assert.ok(article.includes(`href="/${prefix}blog/" data-reader-back`));
  }
});

test('standalone Markdown illustrations have a caption, alternative text and a local source', async () => {
  for (const prefix of ['', 'zh/', 'arcade/', 'zh/arcade/']) {
    const page = await readPage(prefix + 'blog/skydive-cua-rua/');
    const content = page
      .split('<div class="post-body">')[1]
      .split('<section class="post-sources">')[0];
    const figure = Array.from(
      content.matchAll(/<figure class="post-art">([\s\S]*?)<\/figure>/g),
      (m) => m[1],
    ).find((f) => f.includes('/conveyor.'));
    assert.ok(figure, prefix + ' missing the conveyor illustration');
    assert.match(figure, /<img [^>]*alt="[^"]+"/);
    assert.match(figure, /<img [^>]*src="\/_astro\//);
    assert.match(
      figure,
      prefix.startsWith('zh/')
        ? /<figcaption>[^<]*10 厘米/
        : /<figcaption>[^<]*10 cm/,
    );
  }
});

test('the manuscripts show model calls, relative time and audio frame counts in both layouts', async () => {
  for (const [prefix, calls, time, frames] of [
    [
      '',
      'Total model calls',
      'METR · relative time to finish a task',
      /100 frames.*13 placeholders.*200 padded frames.*100 unpadded frames.*26/,
    ],
    [
      'zh/',
      '模型调用总次数',
      'METR · 完成任务的相对用时',
      /100 帧.*13 个.*200 帧.*26 个.*100 帧.*26 个/,
    ],
  ]) {
    for (const mode of ['', 'arcade/']) {
      const audio = await readPage(`${prefix}${mode}blog/qwen-audio-options/`);
      const audioFigure = audio.match(
        /<figure class="post-art">[\s\S]*?<\/figure>/,
      )?.[0];
      assert.match(audioFigure?.match(/alt="([^"]+)"/)?.[1] ?? '', frames);
      for (const [id, title, values] of [
        ['agent-rsi', calls, [7, 17]],
        ['where-did-the-hour-go', time, [100, 80, 119]],
      ]) {
        const rendered = await readPage(`${prefix}${mode}blog/${id}/`);
        const figure = rendered
          .split('<div class="post-body">')[1]
          .split(
            /<section class="post-sources"|<a class="resource-link"|<\/article>/,
          )[0]
          .match(/<figure[^>]*class="post-fig"[^>]*>[\s\S]*?<\/figure>/)?.[0];
        assert.ok(figure?.includes(title));
        for (const value of values)
          assert.ok(figure.includes(`>${value}</dd>`));
      }
    }
  }
});

test('old arcade bookmarks redirect before home styles or external scripts can block them', async () => {
  for (const prefix of ['', 'zh/']) {
    const home = await readPage(prefix);
    const redirect = home.indexOf('location.replace(');
    const firstResource = home.search(
      /<link[^>]*stylesheet|<script[^>]*\bsrc=/,
    );
    assert.ok(redirect >= 0 && redirect < firstResource, '/' + prefix);
  }
});

test('the arcade map leads to each location and the character leads to a bilingual profile and résumé', async () => {
  for (const prefix of ['', 'zh/']) {
    const home = await readPage(prefix + 'arcade/');
    assert.ok(home.includes('Remote Controlled Man'));
    assert.ok(home.includes('data-terminal-entry'));
    assert.ok(home.includes('data-pc-desktop'));
    assert.ok(home.includes('data-arcade-stage'));
    assert.match(
      home,
      /<a[^>]*data-arcade-character[^>]*>[\s\S]*?<span class="arcade-figure" aria-hidden="true">/,
    );
    assert.ok(!home.includes('data-pc-taskbar'));
    assert.ok(!home.includes('data-pc-minimize'));
    assert.ok(!home.includes('steven-huang.'));
    assert.ok(home.includes('data-pc-start-menu'));
    assert.ok(home.includes('data-pc-action="open"'));
    assert.ok(home.includes('data-pc-action="back"'));
    assert.ok(home.includes('data-pc-window-template'));
    assert.ok(!home.includes('data-arcade-launcher'));
    assert.ok(!home.includes('data-workbench'));
    assert.equal((home.match(/<li[^>]* data-boot-block=/g) ?? []).length, 6);
    for (const path of ['about/', 'blog/', 'projects/', 'life/', 'notes/']) {
      assert.ok(
        home.includes(`href="/${prefix}arcade/${path}" data-pc-app`),
        path,
      );
    }
    const [about, life, retired] = await Promise.all([
      readPage(`${prefix}about/`),
      readPage(`${prefix}life/`),
      readPage(`${prefix}workbench/`),
    ]);
    assert.ok(about.includes('alt="Steven Huang '));
    assert.ok(about.includes('href="#resume"'));
    const resume = about.slice(about.indexOf('id="resume"'));
    assert.ok(resume.includes(prefix ? '简历' : 'Résumé'));
    assert.ok(resume.includes(prefix ? '蚂蚁集团' : 'Ant Group'));
    assert.ok(resume.includes('huggingface/transformers/pull/'));
    assert.ok(
      about.includes(prefix ? '香港大学' : 'The University of Hong Kong'),
    );
    for (const id of ['films', 'games']) assert.ok(life.includes(`id="${id}"`));
    assert.doesNotMatch(
      life,
      /training-template|nhs\.uk|criterion\.com|ashorthike\.com/,
    );
    assert.doesNotMatch(life, /封面预览|Cover preview|星露谷|Stardew Valley/);
    assert.equal((life.match(/<article\b/g) ?? []).length, 6);
    assert.match(retired, /http-equiv="refresh"/);
    assert.ok(retired.includes(`url=/${prefix}`));
  }
});

test('the startup terminal and both profile sections are available in each language', async () => {
  for (const asset of [
    'arcade-harbor-day.webp',
    'arcade-harbor-night.webp',
    'arcade-waterfront-day.webp',
    'arcade-waterfront-night.webp',
    'arcade-room-foreground-day.webp',
    'arcade-room-foreground-night.webp',
  ]) {
    const art = await readFile(new URL(asset, root));
    assert.equal(art.toString('ascii', 8, 12), 'WEBP');
  }

  await assert.rejects(readFile(new URL('arcade-character-pixel.webp', root)), {
    code: 'ENOENT',
  });
  for (const name of ['signal-room-day.jpg', 'signal-room-dusk.jpg']) {
    const art = await readFile(new URL(name, root));
    assert.equal(art.readUInt16BE(0), 0xffd8);
  }
  const sprite = await readFile(new URL('signal-character.png', root));
  assert.equal(sprite.toString('ascii', 1, 4), 'PNG');

  for (const [prefix, startup, launch, internship, section] of [
    [
      '',
      'Arcade system',
      'Launch main program',
      'Ant Group',
      'Selected projects',
    ],
    ['zh/', '街机系统', '启动主程序', '蚂蚁集团', '代表项目'],
  ]) {
    const home = await readPage(prefix + 'arcade/');
    const about = await readPage(`${prefix}about/`);
    assert.ok(home.includes('class="console-backdrop" aria-hidden="true"'));
    assert.ok(home.includes(startup));
    assert.ok(home.includes(launch));
    assert.ok(about.includes('data-profile-sheet'));
    assert.ok(about.includes('panel-toolbar'));
    assert.match(about, /href="#resume"[^>]*data-profile-tab/);
    assert.equal([...about.matchAll(/<h1\b/g)].length, 1);
    const profileContact = about.match(
      /<footer class="profile-contact"[^>]*>([\s\S]*?)<\/footer>/,
    )?.[1];
    assert.ok(profileContact?.includes('mailto:'));
    assert.ok(profileContact?.includes('GitHub'));
    assert.ok(profileContact?.includes('LinkedIn'));
    const intro = about.slice(
      about.indexOf('class="profile-intro"'),
      about.indexOf('class="profile-resume"'),
    );
    const resume = about.slice(about.indexOf('class="profile-resume"'));
    assert.ok(intro.includes('alt="Steven Huang '));
    assert.ok(resume.includes(internship));
    assert.ok(resume.includes(section));
    assert.ok(!resume.includes('steven-huang.'));
  }
});

test('the main menu keeps the scenery decorative and the named character opens the profile', async () => {
  for (const [prefix, menu, label] of [
    ['', 'Main menu', 'About me · Steven Huang'],
    ['zh/', '主菜单', '关于我 · Steven Huang'],
  ]) {
    const home = await readPage(prefix + 'arcade/');
    const character = home.match(/<a[^>]*data-arcade-character[^>]*>/)?.[0];
    assert.ok(character?.includes(`href="/${prefix}arcade/about/"`));
    assert.ok(character.includes(`aria-label="${label}"`));
    assert.match(home, new RegExp(`<h2[^>]*>${menu}</h2>`));
    assert.ok(home.includes('class="arcade-scenery" aria-hidden="true"'));
    assert.ok(character.includes('data-pc-shortcut'));
    const scene = home.slice(0, home.indexOf('id="arcade-wardrobe"'));
    assert.equal(
      (scene.match(/class="arcade-figure" aria-hidden="true"/g) ?? []).length,
      2,
    );
    assert.equal((scene.match(/class="arcade-figure-wrist"/g) ?? []).length, 2);
    assert.ok(!home.includes('steven-arcade.webp'));
    const stage = home.match(
      /<nav[^>]*data-arcade-stage[^>]*>([\s\S]*?)<\/nav>/,
    )?.[1];
    assert.ok(stage);
    assert.doesNotMatch(stage, /data-character-action/);
    assert.match(home, /data-character-action="wave"/);
  }
});

test('the bilingual arcade embeds a full beam board and its controls', async () => {
  for (const [prefix, name, fire] of [
    ['', 'Signal Relay', 'Fire'],
    ['zh/', '短波接力', '发射'],
  ]) {
    const home = await readPage(prefix + 'arcade/');
    assert.ok(home.includes(`data-pc-name="${name}"`));
    assert.equal(
      (home.match(/<button[^>]*data-signal-cell/g) ?? []).length,
      36,
    );
    assert.match(home, new RegExp(`data-signal-fire> *${fire} *</button>`));
    assert.ok(home.includes('data-signal-relays'));
  }
});

test('articles, notes, and projects share a window structure and work as direct pages', async () => {
  for (const prefix of ['', 'zh/']) {
    const [desktop, blog, journal, article, projects, project] =
      await Promise.all(
        [
          'arcade/',
          'blog/',
          'journal/',
          'blog/agent-rsi/',
          'projects/',
          'projects/skillfit/',
        ].map((path) => readPage(`${prefix}${path}`)),
      );
    assert.ok(desktop.includes('data-pc-reader'));
    assert.ok(desktop.includes('data-boot-sequence'));
    assert.match(
      desktop,
      /data-pc-screen[^>]*>[\s\S]+data-pc-workspace[\s\S]+data-terminal-entry/,
    );
    assert.ok(!desktop.includes('data-arcade-cabinet'));
    assert.match(desktop, /data-pc-app="signal"/);
    assert.match(desktop, /<audio[^>]*data-boot-audio[^>]*rcm-startup\.wav/);
    for (const page of [blog, journal, article, projects, project]) {
      assert.ok(page.includes('data-reader-app'));
      assert.ok(page.includes('reader-toolbar panel-toolbar'));
    }
    for (const [page, id] of [
      [article, 'blog'],

      [project, 'projects'],
    ]) {
      assert.match(
        page,
        new RegExp(`href="/${prefix}${id}/"[^>]*data-reader-back`),
      );
    }
    for (const page of [blog, projects]) {
      assert.ok(page.includes('class="reader-row'));
    }
    assert.ok(journal.includes(`href="/${prefix}blog/"`));
    assert.ok(journal.includes('data-note-document'));
  }
});

test('both intros have one START prompt and an interactive title character', async () => {
  for (const [prefix, menu, start, chapters, progress, hello, expand] of [
    [
      '',
      'Main menu',
      'Press START',
      'Chapters',
      'Reading progress',
      'Say hi',
      'Expand reader',
    ],
    ['zh/', '主菜单', '按 START', '章节', '阅读进度', '打个招呼', '展开阅读'],
  ]) {
    const [home, article, journal] = await Promise.all(
      ['arcade/', 'arcade/blog/agent-rsi/', 'arcade/journal/'].map((path) =>
        readPage(prefix + path),
      ),
    );
    assert.ok(home.includes(`data-stage-select="${menu}"`));
    assert.match(
      home,
      new RegExp(`data-boot-start-prompt>\\s*${start}\\s*</button>`),
    );
    assert.doesNotMatch(
      home,
      /RCM Personal Computer|RCM 个人电脑|Starting desktop|正在进入桌面|街机已就绪|街机已经准备好了|The arcade is ready|准备好了吗|READY\?|data-boot-line/i,
    );
    const roomMenu = home.match(
      /<nav[^>]*data-arcade-stage[^>]*>([\s\S]*?)<\/nav>/,
    )?.[1];
    assert.ok(roomMenu, 'the arcade menu is rendered');
    assert.doesNotMatch(roomMenu, /station-(?:cover|byline|name|feature)/);
    const icons = roomMenu.match(
      /<ul class="arcade-locations"[^>]*>([\s\S]*?)<\/ul>/,
    )?.[1];
    assert.ok(icons, 'the menu displays a grid of icons');
    assert.equal((icons.match(/data-pc-shortcut/g) ?? []).length, 5);
    for (const route of ['blog', 'projects', 'life', 'notes']) {
      assert.ok(icons.includes(`href="/${prefix}arcade/${route}/"`), route);
    }
    assert.match(icons, /href="#signal"/);
    assert.ok(home.includes('data-stage-transition'));
    assert.ok(home.includes('data-boot-reveal'));
    assert.match(
      home,
      new RegExp(`class="console-mascot"[^>]+aria-label="${hello}"`),
    );
    const titleScreen = home.slice(home.indexOf('data-terminal-entry>'));
    const welcome = titleScreen.slice(
      0,
      titleScreen.indexOf('data-boot-sequence'),
    );
    assert.match(
      welcome,
      /Remote<\/span>\s*<span[^>]*>Controlled<\/span>\s*<span[^>]*>Man<\/span>/,
    );
    assert.doesNotMatch(welcome, /Steven|Huang|算法工程师|algorithm engineer/i);
    assert.match(
      roomMenu,
      /<div class="arcade-map"[^>]*>\s*<div class="arcade-scenery" aria-hidden="true">/,
    );
    for (const screen of [roomMenu, welcome]) {
      assert.match(
        screen,
        /class="arcade-scene-outside">(?:(?!class="arcade-scene-reflection")[\s\S])*class="arcade-scene-rain"/,
      );
    }
    assert.match(
      roomMenu,
      /class="arcade-ferry-wake"><\/div>\s*<div class="arcade-ferry-hull"[^>]*>/,
    );
    assert.match(roomMenu, /class="arcade-ferry-reflection"><\/div>/);
    assert.doesNotMatch(welcome, /arcade-ferry-/);
    assert.doesNotMatch(
      titleScreen,
      /<span[^>]*> *(?:Say hi|打个招呼) *<\/span>/,
    );
    assert.ok(
      titleScreen.indexOf('data-boot-start-prompt') <
        titleScreen.indexOf('class="console-mascot"'),
    );
    assert.ok(home.includes('class="arcade-scene-rain"'));
    assert.ok(
      article.includes(
        `class="reader-separate panel-tab" aria-label="${expand}"`,
      ),
    );
    assert.ok(
      article.includes('<summary class="panel-tab">' + chapters + '</summary>'),
    );
    assert.ok(article.includes('aria-label="' + progress + '"'));
    assert.ok(journal.includes('data-reader-filter'));
  }
});

test('both blogs and bylines date articles by the work they discuss', async () => {
  const posts = [
    [
      'agent-rsi',
      '2026-11-25',
      [
        'https://arxiv.org/abs/2608.04003v1',
        'https://arxiv.org/abs/2608.02636v1',
      ],
    ],
    [
      'skydive-cua-rua',
      '2026-12-17',
      [
        'https://openai.com/index/computer-using-agent/',
        'https://openai.com/index/meet-skydive/',
        'https://arxiv.org/abs/2612.17172v1',
        'https://arxiv.org/abs/2612.25287v1',
      ],
    ],
    [
      'coding-agents-2026',
      '2026-10-28',
      [
        'https://blog.github.com/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/',
        'https://survey.stackoverflow.co/2026/ai/data',
        'https://survey.stackoverflow.co/2026/methodology',
        'https://metr.org/blog/2026-02-24-uplift-update/',
      ],
    ],
    [
      'qwen-audio-options',
      '2026-11-17',
      [
        'https://github.com/huggingface/transformers/pull/50616',
        'https://github.com/huggingface/transformers/blob/44a7a2090208be1f8b10d3db27a430b52887365d/tests/models/qwen3_omni_moe/test_processing_qwen3_omni_moe.py#L81',
        'https://github.com/huggingface/transformers/blob/44a7a2090208be1f8b10d3db27a430b52887365d/src/transformers/models/qwen3_omni_moe/processing_qwen3_omni_moe.py',
      ],
    ],
    [
      'opencode-idle',
      '2026-10-13',
      [
        'https://github.com/openlit/openlit/pull/1591',
        'https://github.com/openlit/openlit/blob/6b97612e58d1e9253ac0d0ab89230da1008638de/agent-guides/coding-agents-convention.md',
        'https://github.com/openlit/openlit/blob/6b97612e58d1e9253ac0d0ab89230da1008638de/cli/internal/coding/hook/opencode/idle_refresh_test.go',
        'https://github.com/openlit/openlit/blob/6b97612e58d1e9253ac0d0ab89230da1008638de/cli/internal/coding/hook/opencode/message.go',
      ],
    ],
    [
      'who-can-approve',
      '2026-12-01',
      [
        'https://arxiv.org/abs/2611.38759v1',
        'https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request',
        'https://docs.github.com/en/rest/pulls/reviews#list-reviews-for-a-pull-request',
        'https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-pull-request-reviews-before-merging',
      ],
    ],
    ['agent-next-change', '2026-11-06', ['https://arxiv.org/abs/2611.07166v1']],
    [
      'where-did-the-hour-go',
      '2025-07-15',
      ['https://arxiv.org/abs/2507.09089v1'],
    ],
    [
      'too-much-context',
      '2025-07-14',
      ['https://www.trychroma.com/research/context-rot'],
    ],
    [
      'tools-an-agent-can-read',
      '2024-11-13',
      [
        'https://arxiv.org/abs/2405.15793v3',
        'https://arxiv.org/abs/2407.01489v2',
        'https://github.com/pylint-dev/pylint/issues/5840',
        'https://github.com/pylint-dev/pylint/pull/5859',
      ],
    ],
  ];

  for (const [prefix, otherPrefix] of [
    ['', 'zh/'],
    ['zh/', ''],
  ]) {
    const blog = await readPage(`${prefix}blog/`);
    const articles = await readPage(`${prefix}blog/articles/`);
    for (const html of [blog, articles]) {
      const main = html.split('<main')[1].split('</main>')[0];
      for (const [slug, date] of posts) {
        const row = main
          .split('<li>')
          .find((part) =>
            part.includes(`class="reader-row" href="/${prefix}blog/${slug}/"`),
          );
        assert.ok(row?.includes(`<time datetime="${date}">`), slug);
      }
    }
    const yearSections = [
      ...blog.matchAll(/<h2[^>]*>(\d{4})<\/h2>([\s\S]*?)(?=<h2|<\/main>)/g),
    ];

    for (const [slug, date, sources] of posts) {
      const path = `blog/${slug}/`;
      const section = yearSections.find(([, year]) => date.startsWith(year));
      assert.ok(section?.[2].includes(`href="/${prefix}${path}"`), path);
      const article = await readPage(`${prefix}${path}`);
      assert.ok(
        article.includes(
          `class="language-link panel-tab reader-language" href="/${otherPrefix}${path}"`,
        ),
        path,
      );
      const header = article.match(
        /<header class="page-intro">([\s\S]+?)<\/header>/,
      )?.[1];
      assert.ok(header, path);
      const byline = header.match(/<p>([\s\S]+?)<\/p>/)?.[1];
      assert.ok(byline, path);
      assert.match(
        byline.replace(/<[^>]+>/g, '').trim(),
        /^Steven Huang\s*·\s*[^·]+$/,
      );
      assert.match(byline, /<\/time>\s*$/);
      assert.ok(byline.includes(`<time datetime="${date}">`), path);
      assert.doesNotMatch(byline, /整理于|发表于|Written|Published on/i);
      const body = article.match(
        /<div class="post-body">([\s\S]*?)<\/div>/,
      )?.[1];
      assert.ok(body, path);
      assert.doesNotMatch(body, /href="https?:/i, path);
      const sourceSection = article.match(
        /<section class="post-sources">([\s\S]+?)<\/section>/,
      )?.[1];
      assert.ok(sourceSection, path);
      assert.deepEqual(
        Array.from(sourceSection.matchAll(/href="([^"]+)"/g), (m) => m[1]),
        sources,
        path,
      );
      const listedSources = [
        ...sourceSection.matchAll(
          /href="([^"]+)"[^>]*>[^<]+<\/a>\s*<time datetime="(\d{4}-\d{2}-\d{2})"/g,
        ),
      ];
      assert.deepEqual(
        listedSources.map(([, url]) => url),
        sources.filter((url) => !url.startsWith('https://docs.github.com/')),
        path,
      );
      const cutoff = slug === 'agent-rsi' ? '2026-08-05' : date;
      assert.ok(
        listedSources.some(([, , sourceDate]) => sourceDate === cutoff),
        path,
      );
      for (const [, url, sourceDate] of listedSources) {
        assert.ok(sourceDate <= cutoff, `${url} postdates ${cutoff}`);
      }
    }
  }
});

test('both versions of the 2024 article render the bug example and the decision about the next step', async () => {
  for (const [prefix, lastHeading] of [
    ['', 'Which decision would I hand over?'],
    ['zh/', '哪一步值得让 Agent 自己选？'],
  ]) {
    const article = await readPage(`${prefix}blog/tools-an-agent-can-read/`);
    const body = article.match(/<div class="post-body">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(body, prefix);
    const example = body.match(/<pre[^>]*>([\s\S]*?)<\/pre>/)?.[1];
    assert.ok(example, 'the two comments are presented as a code example');
    const code = example.replace(/<[^>]*>/g, '');
    assert.ok(code.includes('# YES: check this later'));
    assert.ok(code.includes('# ???: check this too'));
    const headings = [...body.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map(
      ([, text]) => text,
    );
    assert.equal(headings.length, 3);
    assert.equal(headings.at(-1), lastHeading);
  }
});

test('the Blog timeline mixes complete notes with articles and supports direct filters', async () => {
  for (const prefix of ['', 'zh/']) {
    const [blog, articles, notes] = await Promise.all(
      ['blog/', 'blog/articles/', 'journal/'].map((path) =>
        readPage(prefix + path),
      ),
    );
    const wikiLink = `href="/${prefix}notes/"`;
    const main = (html) => html.split('<main')[1].split('</main>')[0];
    for (const [html, route] of [
      [blog, 'blog/'],
      [articles, 'blog/articles/'],
      [notes, 'journal/'],
    ]) {
      const page = main(html);
      assert.ok(page.includes(`href="/${prefix}${route}" aria-current="page"`));
      assert.ok(!page.includes(wikiLink));
    }
    const stream = main(blog);
    for (const page of [stream, main(notes)]) {
      assert.doesNotMatch(
        page,
        /skillfit-replay|rsi-error-message|skillfit\/pull\/152/,
      );
      const known = [
        'lightrag-retry-budget',
        'mcp-app-utf8',
        'device-arena-two-counts',
      ];
      const ids = Array.from(
        page.matchAll(/<article[^>]* id="([^"]+)"[^>]*data-note-document/g),
        (m) => m[1],
      );
      assert.deepEqual(
        ids.filter((id) => known.includes(id)),
        known,
      );
    }
    assert.ok(
      stream.indexOf('skydive-cua-rua/') <
        stream.indexOf('id="lightrag-retry-budget"'),
    );
    assert.ok(stream.includes(`href="/${prefix}blog/agent-rsi/"`));
    const projects = await readPage(prefix + 'projects/');
    assert.ok(main(projects).includes(`href="/${prefix}projects/skillfit/"`));
  }
});

test('readers can switch languages and follow all three notes to their sources', async () => {
  for (const [prefix, otherPrefix, title] of [
    ['', 'zh/', 'Blog'],
    ['zh/', '', '博客'],
  ]) {
    const [home, journal] = await Promise.all([
      readPage(prefix + 'arcade/'),
      readPage(`${prefix}journal/`),
    ]);
    assert.ok(home.includes(`href="/${prefix}arcade/blog/"`));
    assert.match(journal, new RegExp(`<h1(?:\\s[^>]*)?>${title}</h1>`));
    assert.ok(
      journal.includes('href="https://github.com/HKUDS/LightRAG/pull/4404"'),
    );
    assert.ok(
      journal.includes('href="https://github.com/mcp-use/mcp-use/pull/2632"'),
    );
    assert.ok(journal.includes('/docs/V2_7_LAYERED_EXPERIMENT_REPORT.md"'));
    assert.ok(
      journal.includes(`class="language-link" href="/${otherPrefix}journal/"`),
    );
  }
});

test('the original project notes tell their stories in short paragraphs in both languages', async () => {
  for (const prefix of ['', 'zh/']) {
    const examples = prefix
      ? ['限流', '你好 🌍', '任务编号']
      : ['rate limit', '你好 🌍', 'task ID'];
    for (const path of ['blog/', 'journal/']) {
      const html = await readPage(prefix + path);
      const ids = [
        'lightrag-retry-budget',
        'mcp-app-utf8',
        'device-arena-two-counts',
      ];
      for (const [index, id] of ids.entries()) {
        const note = html.split('id="' + id + '"')[1]?.split('</article>')[0];
        assert.ok(note, id);
        assert.ok((note.match(/<p>/g) ?? []).length >= 3, examples[index]);
        assert.ok(note.includes(examples[index]), examples[index]);
      }
    }
  }
});

test('the portfolio and résumé link to the new case studies in the active layout', async () => {
  for (const prefix of ['', 'zh/', 'arcade/', 'zh/arcade/']) {
    const list = await readPage(prefix + 'projects/');
    const resume = await readPage(prefix + 'about/');
    for (const [slug, repositories] of [
      ['replyfold', ['opencode-mcp-output', 'mcp-output-probe']],
      ['roborundiff', ['roborundiff']],
    ]) {
      const path = prefix + 'projects/' + slug + '/';
      for (const page of [list, resume]) {
        assert.ok(page.includes('href="/' + path + '"'), path);
      }
      const detail = await readPage(path);
      for (const repo of repositories)
        assert.ok(
          detail.includes(
            'href="https://github.com/remote-controlled-man/' + repo + '"',
          ),
          repo,
        );
      assert.ok(
        detail.includes('href="/' + prefix + 'projects/" data-reader-back'),
      );
      if (!prefix.includes('arcade/'))
        assert.ok(
          detail.includes(
            'href="/' + prefix + 'projects/" aria-current="page"',
          ),
        );
      assert.match(detail, /role="img" aria-label="[^"]+"/);
    }
  }
});

test('the contribution total and public upstream history agree across layouts', async () => {
  for (const prefix of ['', 'zh/']) {
    const home = await readPage(prefix);
    const total = prefix
      ? /([0-9]+) 个已合并 PR · ([0-9]+) 个上游项目/
      : /([0-9]+) merged PRs · ([0-9]+) upstream projects/;
    const summary = home.match(total)?.[0];
    assert.ok(summary);
    for (const mode of ['', 'arcade/']) {
      const list = await readPage(prefix + mode + 'projects/');
      assert.ok(list.includes(summary));
      for (const pr of [
        'comet-ml/opik/pull/9592',
        'HKUDS/ViMax/pull/101',
        'punkpeye/fastmcp/pull/706',
        'Panniantong/Agent-Reach/pull/965',
        'samanhappy/mcphub/pull/1921',
        'HKUDS/LightRAG/pull/5473',
      ]) {
        assert.ok(list.includes('href="https://github.com/' + pr + '"'), pr);
      }
      const url = list.match(
        /class="text-link history-link" href="([^"]+)"/,
      )?.[1];
      const filter = new URL(url).searchParams.get('q').split(' ');
      for (const term of [
        'is:pr',
        'is:merged',
        'is:public',
        'author:remote-controlled-man',
        '-user:remote-controlled-man',
      ])
        assert.ok(filter.includes(term), term);
    }
  }
});

test('the desktop links to projects and the merged contributions stay in order', async () => {
  const featured = [
    'https://github.com/huggingface/transformers/pull/50616',
    'https://github.com/HKUDS/LightRAG/pull/4404',
    'https://github.com/openlit/openlit/pull/1591',
  ];
  const other = 'https://github.com/mcp-use/mcp-use/pull/2632';

  for (const prefix of ['', 'zh/']) {
    const [home, projects] = await Promise.all([
      readPage(prefix + 'arcade/'),
      readPage(`${prefix}projects/`),
    ]);
    const links = [
      ...projects.matchAll(/href="(https:\/\/github\.com\/[^"]+\/pull\/\d+)"/g),
    ];
    assert.deepEqual(
      links.slice(0, 3).map(([, url]) => url),
      featured,
    );
    assert.ok(home.includes(`href="/${prefix}arcade/projects/"`));
    assert.ok(home.includes(`href="/${prefix}arcade/notes/"`));
    assert.match(projects, /<section[^>]* id="open-source"/);
    const href = projects.match(
      /class="text-link history-link" href="([^"]+)"/,
    )?.[1];
    assert.ok(href);
    const history = new URL(href.replaceAll('&amp;', '&'));
    assert.equal(
      history.origin + history.pathname,
      'https://github.com/search',
    );
    assert.equal(history.searchParams.get('type'), 'pullrequests');
    assert.match(
      history.searchParams.get('q'),
      /is:merged author:remote-controlled-man/,
    );
    for (const url of [...featured, other]) {
      assert.ok(projects.includes(`href="${url}"`));
    }
  }
});

function harborBoatStyles(html, type) {
  const style = html.match(
    new RegExp(`class="arcade-boat arcade-boat--${type}" style="([^"]+)"`),
  )?.[1];
  assert.ok(style, `the menu renders the ${type}`);
  return Object.fromEntries(
    style
      .split(';')
      .filter(Boolean)
      .map((declaration) => declaration.split(':').map((part) => part.trim())),
  );
}

function harborCurve(css) {
  return css
    .match(/^linear\((.+)\)$/)[1]
    .split(',')
    .map((stop) => {
      const [level, phase] = stop.trim().split(/\s+/);
      return { level: Number(level), phase: parseFloat(phase) };
    });
}

function harborCurveValue(stops, phase) {
  const next = stops.findIndex((stop) => stop.phase >= phase);
  if (next === 0) return stops[0].level;
  const { phase: left, level: low } = stops[next - 1];
  const { phase: right, level: high } = stops[next];
  return low + ((phase - left) / (right - left)) * (high - low);
}

test('the harbor separates the sea, the moving traffic, and the room foreground', async () => {
  for (const lang of ['', 'zh/']) {
    const html = await readPage(lang + 'arcade/');
    assert.match(
      html,
      /class="arcade-harbor-view"[\s\S]*?class="arcade-harbor-ripples"[\s\S]*?class="arcade-scene-outside"[\s\S]*?class="arcade-boat arcade-boat--ferry"[\s\S]*?class="arcade-ferry-water-reflection"[\s\S]*?class="arcade-scene-rain"[\s\S]*?class="arcade-interior-foreground"/,
    );
    for (const [hook, art] of [
      ['arcade-harbor-view', 'arcade-waterfront'],
      ['arcade-interior-foreground', 'arcade-room-foreground'],
      ['arcade-boat arcade-boat--ferry', 'arcade-passenger-ferry'],
    ]) {
      assert.match(
        html,
        new RegExp(`class="${hook}" style="[^"]*/${art}-night\\.webp`),
      );
      assert.match(
        html,
        new RegExp(`class="${hook}" style="[^"]*/${art}-day\\.webp`),
      );
    }
    assert.equal(
      (html.match(/class="arcade-ferry-water-reflection"/g) ?? []).length,
      5,
    );
    assert.match(
      html,
      /data-arcade-dark="[^"]*arcade-room-foreground-night\.webp[^"]*arcade-passenger-ferry-night\.webp/,
    );
  }
});

test('the scheduled boats stay apart and have both directions, on distinct lanes at different speeds', async () => {
  const html = await readPage('zh/arcade/');
  const traffic = ['launch', 'coaster', 'ferry', 'tug', 'junk'].map((type) => {
    const style = harborBoatStyles(html, type);
    assert.ok(
      style['--arcade-ferry-course'],
      'the crossing includes time offscreen',
    );
    return {
      from: parseFloat(style['--arcade-ferry-from']),
      to: parseFloat(style['--arcade-ferry-to']),
      cycle: parseFloat(style['--arcade-ferry-duration']),
      delay: parseFloat(style['--arcade-ferry-delay']),
      width: parseFloat(style['--arcade-ferry-width']),
      height: parseFloat(style['--arcade-ferry-height']),
      lane: parseFloat(style['--arcade-ferry-waterline']),
      wakeSpeed: parseFloat(style['--arcade-wake-period']),
      wake: harborCurve(style['--arcade-wake-curve']),
      course: harborCurve(style['--arcade-ferry-course']),
    };
  });
  assert.deepEqual(
    traffic.map((boat) => boat.cycle),
    Array(traffic.length).fill(traffic[0].cycle),
  );
  const headings = traffic.map((boat) => Math.sign(boat.to - boat.from));
  for (const heading of [-1, 1]) {
    assert.ok(
      headings.filter((value) => value === heading).length >= 2,
      'at least two boats sail in each direction',
    );
  }

  const lanes = traffic.map((boat) => boat.lane).sort((a, b) => a - b);
  const speeds = traffic
    .map((boat) => {
      const crossing = (boat.cycle * boat.course[1].phase) / 100;
      return Math.abs(boat.to - boat.from) / crossing;
    })
    .sort((a, b) => a - b);
  for (let i = 1; i < traffic.length; i++) {
    assert.ok(lanes[i] - lanes[i - 1] >= 1, 'separate the waterlines');
    assert.ok(speeds[i] - speeds[i - 1] >= 0.08, 'vary the visible speed');
  }
  assert.equal(
    new Set(traffic.map((boat) => boat.wakeSpeed)).size,
    traffic.length,
  );
  for (const boat of traffic) {
    const end = boat.course[1].phase;
    assert.equal(harborCurveValue(boat.wake, 0), 0);
    assert.ok(harborCurveValue(boat.wake, end / 2) > 0.8);
    assert.equal(harborCurveValue(boat.wake, end + 1), 0);
  }
  const seen = new Set();
  for (let t = 0; t < 2 * traffic[0].cycle; t += 0.25) {
    const visible = traffic.flatMap((boat) => {
      const phase =
        ((Math.max(0, t - boat.delay) % boat.cycle) / boat.cycle) * 100;
      const center =
        boat.from +
        (boat.to - boat.from) * harborCurveValue(boat.course, phase);
      if (center + boat.width / 2 < 30.7 || center - boat.width / 2 > 97.7)
        return [];
      seen.add(boat);
      return [{ ...boat, center }];
    });
    // Boats on separate waterlines may pass if their silhouettes stay clear.
    for (const [index, first] of visible.entries()) {
      for (const second of visible.slice(index + 1)) {
        const horizontalGap =
          Math.abs(first.center - second.center) -
          (first.width + second.width) / 2;
        const verticalGap =
          Math.max(first.lane - first.height, second.lane - second.height) -
          Math.min(first.lane, second.lane);
        assert.ok(
          horizontalGap >= 3 || verticalGap >= 0.04,
          `the hulls pass too close at t=${t}`,
        );
      }
    }
  }
  assert.equal(
    seen.size,
    traffic.length,
    'all boats eventually cross the windows',
  );
});

test('the harbor reflection dims at each window frame and recovers in the open panes', async () => {
  for (const page of ['', 'zh/']) {
    const html = await readPage(page + 'arcade/');
    const style = harborBoatStyles(html, 'ferry');
    const stops = harborCurve(style['--arcade-ferry-glow-curve']);
    const crossing = harborCurve(style['--arcade-ferry-course'])[1].phase;
    const lightAt = (artX) =>
      harborCurveValue(stops, ((artX / 15.6 - 24) / 86) * crossing);

    for (const x of [570, 863, 1108]) {
      assert.ok(
        lightAt(x) > 0.96 ** 2,
        `the boat is in an open pane at x=${x}`,
      );
    }
    for (const x of [714, 1023, 1206, 1341, 1461]) {
      assert.ok(
        lightAt(x) < 0.86 ** 2,
        `a frame blocks part of the cabin at x=${x}`,
      );
    }
    assert.equal(
      harborCurveValue(stops, 90),
      0,
      'no light after the boat leaves',
    );
  }
});

test('direct reading pages leave cabinet styles on the arcade route', async () => {
  async function linkedStyles(path) {
    const html = await readPage(path);
    const sheets = [
      ...html.matchAll(/<link\b[^>]*href="(\/[^"]+\.css)"[^>]*>/g),
    ];
    assert.ok(sheets.length);
    return (
      await Promise.all(
        sheets.map(([, href]) =>
          readFile(new URL(href.slice(1), root), 'utf8'),
        ),
      )
    ).join('\n');
  }
  const [home, article] = await Promise.all([
    linkedStyles('zh/arcade/'),
    linkedStyles('zh/blog/agent-rsi/'),
  ]);
  assert.match(home, /\.pc-cabinet\b/);
  assert.match(home, /\.arcade-harbor-ripples\b/);
  assert.match(article, /\.reader-paper\b/);
  assert.doesNotMatch(article, /\.pc-cabinet\b|\.arcade-harbor-ripples\b/);
});
