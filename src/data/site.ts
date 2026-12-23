import { blogPaths } from './reader-routes';
import { articleIds, type ArticleId } from './articles';

export type Locale = 'en' | 'zh';
const sectionRoutes = {
  home: '',
  arcade: 'arcade/',
  projects: 'projects/',
  notes: 'notes/',
  ...blogPaths,
  about: 'about/',
  life: 'life/',
  workbench: 'workbench/',
  skillfit: 'projects/skillfit/',
  'device-agent-arena': 'projects/device-agent-arena/',
};

export type View = keyof typeof sectionRoutes | ArticleId;
export const routes: Record<View, string> = {
  ...sectionRoutes,
  ...(Object.fromEntries(articleIds.map((id) => [id, `${id}/`])) as Record<
    ArticleId,
    string
  >),
};

export function pathFor(view: View, locale: Locale, arcade = false) {
  const root = locale === 'zh' ? '/zh/' : '/';
  const prefix =
    arcade && view !== 'home' && view !== 'arcade' ? routes.arcade : '';
  return root + prefix + routes[view];
}

const viewsByPath = new Map(
  (Object.keys(routes) as View[]).map((view) => [pathFor(view, 'en'), view]),
);

// Notes store one English path. Resolve it through the same routes as navigation.
export function noteHref(url: string, locale: Locale, arcade: boolean) {
  if (!url.startsWith('/')) return url;
  const view = viewsByPath.get(url);
  if (!view || view === 'workbench')
    throw new Error('Unknown note destination: ' + url);
  return pathFor(arcade && view === 'home' ? 'arcade' : view, locale, arcade);
}

export const profile = {
  github: 'https://github.com/remote-controlled-man',
  email: 'huangshuaidi666@gmail.com',
  linkedin: 'https://www.linkedin.com/in/steven-sidi-huang/',
};

export const copy = {
  en: {
    home: 'Home',
    desktop: 'Arcade',
    life: 'Life',
    work: 'Projects',
    blog: 'Blog',
    articles: 'Articles',
    journal: 'Notes',
    reading: 'Wiki',
    about: 'About',
    skip: 'Skip to content',
    language: '中文',
    languageLabel: 'Read this page in Chinese',
    theme: 'Switch to dark theme',
    heroTitle: 'I’m an algorithm engineer working on LLMs and AI agents.',
    intro:
      'I’m currently pursuing a master’s in computer science at the University of Hong Kong. I like working out, watching movies, and playing games.',
    aboutLink: 'About me',
    portraitAlt:
      'Steven Huang wearing sunglasses beside a sunlit stone stairway',
    openSource: 'Open-source contributions',
    pr: 'Merged PR',
    allContributions: 'All contributions',
    fullHistory: 'Contribution history',
    backToBlog: 'Back to blog',
    contact: 'Contact',
    projectsIntro:
      'skillfit compares agent configurations. DeviceAgent Arena evaluates agents on tasks that take several tool calls.',
    blogIntro:
      'Articles and short notes on agents, experiments and open source.',
    sources: 'Sources',
    journalIntro: 'Short observations from experiments and open-source work.',
    readingIntro: 'Language models and agents',
    aboutTitle: 'About me',
    aboutIntro:
      'I’m studying for a master’s in computer science at the University of Hong Kong.',
    aboutInterest:
      'Lately I’ve been looking at how agents use tools, how to evaluate them, and how they can learn from experience. I also contribute to open source and write about my work here.',
    aboutOutside:
      'In my free time, I like working out, watching films, and playing games.',
    education: 'EDUCATION',
    degree: 'M.Sc. in Computer Science',
    university: 'The University of Hong Kong',
    focus: 'CURRENT INTERESTS',
    focusItems: [
      'Agent harnesses & tool use',
      'Evaluation & reproducibility',
      'Agent self-improvement',
    ],
    back: 'Back to projects',
    overview: 'The problem',
    approach: 'The approach',
    evidence: 'Tests and results',
    resources: 'Project links',
    code: 'Source code',
    readCase: 'Details',
    noteExternal: 'Read the original',
    notFound: 'This page wandered off.',
    notFoundBody:
      'The address may have changed. You can head back to the arcade.',
    returnHome: 'Back to home',
  },
  zh: {
    home: '首页',
    desktop: '街机',
    life: '生活',
    work: '项目',
    blog: '博客',
    articles: '文章',
    journal: '随记',
    reading: '知识库',
    about: '关于',
    skip: '跳到正文',
    language: 'EN',
    languageLabel: 'Read this page in English',
    theme: '切换到深色主题',
    heroTitle: '我是一名算法工程师，主要做大模型和 Agent。',
    intro: '目前在香港大学读计算机科学硕士。平时喜欢健身、看电影和玩游戏。',
    aboutLink: '关于我',
    portraitAlt: 'Steven Huang 戴着墨镜，站在阳光下的石阶旁',
    openSource: '开源贡献',
    pr: '已合并 PR',
    allContributions: '全部贡献',
    fullHistory: '查看贡献记录',
    backToBlog: '返回博客',
    contact: '联系我',
    projectsIntro:
      'skillfit 用来比较 Agent 配置，DeviceAgent Arena 用来评测需要连续调用工具的任务。',
    blogIntro: '关于 Agent、实验和开源的文章与随记。',
    sources: '参考来源',
    journalIntro: '做实验、改代码时随手记下的发现。',
    readingIntro: '大语言模型与 Agent',
    aboutTitle: '关于我',
    aboutIntro: '目前在香港大学读计算机科学硕士。',
    aboutInterest:
      '最近比较关注 Agent 的工具使用、评测和自我改进。平时也参与一些开源项目，偶尔写写技术文章。',
    aboutOutside: '工作学习之外，喜欢健身、看电影和打游戏。',
    education: '教育背景',
    degree: '计算机科学硕士',
    university: '香港大学',
    focus: '目前关注',
    focusItems: ['Agent Harness 与工具使用', '评测与可复现性', 'Agent 自进化'],
    back: '返回项目',
    overview: '想解决的问题',
    approach: '做法',
    evidence: '实验与结果',
    resources: '项目链接',
    code: '项目代码',
    readCase: '详情',
    noteExternal: '阅读原文',
    notFound: '这一页走丢了。',
    notFoundBody: '地址可能已经改变，可以先回街机看看。',
    returnHome: '返回首页',
  },
} as const;

export const projects = [
  {
    id: 'skillfit' as const,
    tags: ['TypeScript', 'CLI', 'Paired evaluation'],
    github: 'https://github.com/remote-controlled-man/skillfit',
    en: {
      title: 'skillfit',
      summary:
        'Run two agent configurations on the same tasks and compare the results, what gets triggered, and how many tokens each uses.',
      problem:
        'I wanted to see what changes when I add a Skill or edit a rule. Does the agent do the same task better? How many tokens does it take?',
      approach:
        'With the npm CLI, you can run the same tasks with the old and new configurations. The report shows which checks passed, what the agent used, and how many tokens each run took.',
      evidence:
        'The repo has cases you can rerun and reports from small trials, including cases where a change didn’t help.',
      links: ['Case study', 'Measurement methodology', 'Evaluation reports'],
    },
    zh: {
      title: 'skillfit',
      summary:
        '在同一批任务上跑两套 Agent 配置，比较任务结果、触发情况和 token 用量。',
      problem:
        '加一个 Skill 或改一条规则以后，同一个任务能做得更好吗？token 会用得更多吗？',
      approach:
        '用 npm 安装后，可以拿同一批任务跑原配置和新配置。报告里能看到哪些检查通过了、Agent 用到了哪些配置，以及各用了多少 token。',
      evidence:
        '仓库里有可以复跑的案例和小规模试验报告，也收录了改完配置后结果没有变好的案例。',
      links: ['复现案例', '评测方法', '评测报告'],
    },
    urls: [
      'https://github.com/remote-controlled-man/skillfit/blob/main/benches/contrib/oss-mcp-use-utf8/README.md',
      'https://github.com/remote-controlled-man/skillfit/blob/main/docs/reference/metrics.md',
      'https://github.com/remote-controlled-man/skillfit/blob/main/docs/reference/evaluation-reports.md',
    ],
  },
  {
    id: 'device-agent-arena' as const,
    tags: ['Python', 'Stateful tasks', 'Reproducibility'],
    github: 'https://github.com/remote-controlled-man/device-agent-arena',
    en: {
      title: 'DeviceAgent Arena',
      summary:
        'Tests how agents use tools to complete tasks described in Chinese. It records each action and checks the final state.',
      problem:
        'Some tasks take several tool calls. Each action can change what the agent needs to do next. A tool might fail in the middle, or the agent might need more information before it can continue.',
      approach:
        'I run these tasks in a text simulator that can also simulate tool failures. The evaluator checks the simulator’s final state and the agent’s full sequence of actions.',
      evidence:
        'The experiments use a small development suite that shares instruction templates with the training tasks. The report and reproduction guide describe which tasks were run.',
      links: ['Experiment report', 'Reproduction guide', 'Architecture'],
    },
    zh: {
      title: 'DeviceAgent Arena',
      summary:
        '一个中文工具调用评测环境。它会记录 Agent 每一步做了什么，也检查最后的状态。',
      problem:
        '有些任务要连续调用好几个工具。前一步改了状态，下一步得跟着调整。中途还可能遇到工具报错，或者缺一条关键信息。',
      approach:
        '我用文本模拟器跑这些任务，也用它模拟工具故障。评测时会检查模拟器最后的状态，再回看 Agent 每一步做了什么。',
      evidence:
        '实验用的是一套小型开发集，和训练任务共用指令模板。具体跑了哪些任务，可以看实验报告和复现指南。',
      links: ['实验报告', '复现指南', '系统设计'],
    },
    urls: [
      'https://github.com/remote-controlled-man/device-agent-arena/blob/main/docs/V2_7_LAYERED_EXPERIMENT_REPORT.md',
      'https://github.com/remote-controlled-man/device-agent-arena/blob/main/docs/REPRODUCING_V2_7.md',
      'https://github.com/remote-controlled-man/device-agent-arena/blob/main/docs/ARCHITECTURE_V2_7.md',
    ],
  },
];

export const contributions = [
  {
    project: 'Hugging Face Transformers',
    number: '#50616',
    url: 'https://github.com/huggingface/transformers/pull/50616',
    en: 'Fixed dropped audio options in Qwen3-Omni so padding takes effect and audio token estimates match the processed input.',
    zh: '修复 Qwen3-Omni 丢失音频参数的问题。指定的音频补齐长度现在能生效，token 估算也和处理结果一致。',
    category: 'MODELS',
  },
  {
    project: 'LightRAG',
    number: '#4404',
    url: 'https://github.com/HKUDS/LightRAG/pull/4404',
    en: 'Fixed overlapping Anthropic retries. With persistent retryable 429s, the default budget fell from 9 HTTP requests to 5.',
    zh: '修复 Anthropic 请求的重复重试。持续收到可重试的 429 时，默认请求上限从 9 次降到 5 次。',
    category: 'RELIABILITY',
  },
  {
    project: 'OpenLIT',
    number: '#1591',
    url: 'https://github.com/openlit/openlit/pull/1591',
    en: 'Added OpenCode support, including plugin installation and tracking for session and tool-call events.',
    zh: '给 OpenLIT 接入 OpenCode，支持插件安装，并记录会话和工具调用事件。',
    category: 'TOOLING',
  },
  {
    project: 'AgentField',
    number: '#1069',
    url: 'https://github.com/Agent-Field/agentfield/pull/1069',
    en: 'Check harness providers before launching an agent.',
    zh: '在 Agent 启动前检查 Harness Provider。',
    category: 'HARNESS',
  },
  {
    project: 'MCP-Use',
    number: '#2632',
    url: 'https://github.com/mcp-use/mcp-use/pull/2632',
    en: 'Render Chinese text and emoji correctly in MCP Apps.',
    zh: '让 MCP App 正确显示中文和 Emoji。',
    category: 'TOOLING',
  },
  {
    project: 'LLM',
    number: '#1845',
    url: 'https://github.com/simonw/llm/pull/1845',
    en: 'Keep endpoint configuration valid when updating YAML lists.',
    zh: '更新端点时，保持 YAML 列表配置有效。',
    category: 'RELIABILITY',
  },
];

export const wikiResources = [
  {
    icon: 'journal',
    url: 'https://github.com/remote-controlled-man/llm-paper-wiki',
    en: {
      title: 'LLM Paper Wiki',
      format: 'Paper notes on GitHub',
      summary: 'What I took away from papers on language models.',
    },
    zh: {
      title: 'LLM Paper Wiki',
      format: 'GitHub 论文笔记',
      summary: '读大模型论文时，记下值得回头再看的想法和实验。',
    },
  },
  {
    icon: 'reading',
    url: 'https://remote-controlled-man.github.io/agent-context-memory-guide/',
    en: {
      title: 'Agent Context & Memory',
      format: 'Topic guide',
      summary:
        'How agents decide what to keep in context and what to recall later.',
    },
    zh: {
      title: 'Agent 上下文与记忆',
      format: '专题网站',
      summary: '哪些信息留在上下文里，哪些存进记忆，下一次怎么取回来？',
    },
  },
];
