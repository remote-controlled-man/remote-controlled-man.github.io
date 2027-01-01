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
  replyfold: 'projects/replyfold/',
  roborundiff: 'projects/roborundiff/',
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

// Public merged PRs outside my own repositories, including those not featured below.
const upstream = { prs: 236, projects: 45, asOf: '2027-01-01' };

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
    intro:
      'I’m a computer science master’s student at the University of Hong Kong. I work on LLMs and AI agents, and I enjoy building things in the open.',
    aboutLink: 'About me',
    portraitAlt:
      'Steven Huang wearing sunglasses beside a sunlit stone stairway',
    openSource: 'Open-source contributions',
    contributionTotal: `${upstream.prs} merged PRs · ${upstream.projects} upstream projects`,
    contributionDate: `As of ${upstream.asOf}`,
    pr: 'Merged PR',
    allContributions: 'All contributions',
    fullHistory: 'Contribution history',
    backToBlog: 'Back to blog',
    contact: 'Contact',
    projectsIntro:
      'Tools for comparing agent Skills, inspecting MCP results, and testing robots and device agents.',
    blogIntro:
      'Articles and short notes on agents, experiments and open source.',
    sources: 'Sources',
    journalIntro: 'Short observations from experiments and open-source work.',
    readingIntro: 'Language models and agents',
    aboutTitle: 'About me',
    aboutInterest:
      'Lately, I’ve been exploring how agents use tools, how we evaluate them, and how they improve with experience. Alongside my own projects, I contribute to open-source software and write about what I learn along the way.',
    aboutOutside:
      'Outside of tech, I enjoy working out, watching movies, and playing video games.',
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
    intro:
      '我在香港大学读计算机科学硕士，平时研究大模型和 Agent，也喜欢写代码、做开源。',
    aboutLink: '关于我',
    portraitAlt: 'Steven Huang 戴着墨镜，站在阳光下的石阶旁',
    openSource: '开源贡献',
    contributionTotal: `${upstream.prs} 个已合并 PR · ${upstream.projects} 个上游项目`,
    contributionDate: `截至 ${upstream.asOf}`,
    pr: '已合并 PR',
    allContributions: '全部贡献',
    fullHistory: '查看贡献记录',
    backToBlog: '返回博客',
    contact: '联系我',
    projectsIntro:
      '用同一批任务比较 Skill，检查模型收到的 MCP 工具输出，复盘机器人和设备操作中的失败。',
    blogIntro: '关于 Agent、实验和开源的文章与随记。',
    sources: '参考来源',
    journalIntro: '做实验、改代码时随手记下的发现。',
    readingIntro: '大语言模型与 Agent',
    aboutTitle: '关于我',
    aboutInterest:
      '最近比较关注 Agent 的工具使用、评测和自进化。除了做自己的项目，我也经常参与其他开源项目的开发。这里会记录一些研究和开发过程中遇到的问题，以及我对它们的思考。',
    aboutOutside: '平时喜欢健身、看电影和打游戏。',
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
        'Compare two versions of a Skill on the same tasks. See what started failing and how token use and runtime changed.',
      problem:
        'I wanted to see what changes when I add a Skill or edit a rule. Does the agent do the same task better? How many tokens does it take?',
      approach:
        'Run both versions in Codex CLI, Claude Code, or Kimi Code. The report pairs the results by task so you can compare checks, Skill triggers, elapsed time, and tokens.',
      evidence:
        'In the offline demo, the pass count rises from two to four out of five. The new version also puts code review comments in a user-facing changelog. The demo uses simulated answers to show how one regression can hide behind a higher score.',
      links: ['Case study', 'Measurement methodology', 'Evaluation reports'],
    },
    zh: {
      title: 'skillfit',
      summary:
        '用新旧两版 Skill 跑同一批任务，找出哪些任务改完反而失败了，逐题对比耗时和 token 用量。',
      problem:
        '加一个 Skill 或改一条规则以后，同一个任务能做得更好吗？token 会用得更多吗？',
      approach:
        '在 Codex CLI、Claude Code 或 Kimi Code 中分别跑两版配置，按任务配对。每一对都能看到通过了哪些检查、触发了哪些 Skill，以及各自的耗时和 token 用量。',
      evidence:
        '离线演示用了五组模拟回答。旧版通过两题，新版通过四题，却把代码评审意见写进了给用户看的更新日志。只看通过率，很容易漏掉这次退步。',
      links: ['复现案例', '评测方法', '评测报告'],
    },
    urls: [
      'https://github.com/remote-controlled-man/skillfit/blob/main/benches/contrib/oss-mcp-use-utf8/README.md',
      'https://github.com/remote-controlled-man/skillfit/blob/main/docs/reference/metrics.md',
      'https://github.com/remote-controlled-man/skillfit/blob/main/docs/reference/evaluation-reports.md',
    ],
  },
  {
    id: 'replyfold' as const,
    tags: ['OpenCode', 'MCP', 'JavaScript'],
    github: 'https://github.com/remote-controlled-man/opencode-mcp-output',
    en: {
      title: 'Replyfold',
      summary:
        'MCP Output Probe shows what reaches the model after a tool call. Replyfold keeps text, images, and JSON together in OpenCode.',
      problem:
        'A chart tool returned SVG text, a PNG, and structured JSON. The call succeeded, but the next model request was missing part of the chart. Which part depended on how OpenCode called the tool.',
      approach:
        'I built MCP Output Probe to compare tool results with outgoing requests. Replyfold is the OpenCode plugin that puts the missing pieces back for selected tools without changing the MCP server.',
      evidence:
        'In an ECharts test with OpenCode 2.6.6, Direct dropped the JSON and Code Mode dropped the SVG text. With Replyfold, both requests carried all three. A local endpoint recorded the requests. I didn’t evaluate the model’s answers.',
      links: ['MCP Output Probe', 'Recorded requests', 'Setup guide'],
    },
    zh: {
      title: 'Replyfold',
      summary:
        '用 MCP Output Probe 查出模型收到了哪些工具输出，再用 Replyfold 让 OpenCode 传齐文字、图片和 JSON。',
      problem:
        '图表工具一次返回了 SVG 文本、PNG 图片和结构化 JSON。调用显示成功，模型收到的内容却少了一部分。换一种调用方式，丢的又是另一部分。',
      approach:
        '我先写了 MCP Output Probe，对照工具原始输出和发给模型的请求。再用 Replyfold 这个 OpenCode 插件，为选定的工具补回漏掉的内容，MCP 服务端不需要改动。',
      evidence:
        '在 OpenCode 2.6.6 的 ECharts 测试里，Direct 漏了 JSON，Code Mode 漏了 SVG 文本。启用插件后，两种模式都传齐了三项。测试在本地记录请求，衡量的是内容有没有送到，回答质量还要另测。',
      links: ['MCP Output Probe', '实测请求', '配置指南'],
    },
    urls: [
      'https://github.com/remote-controlled-man/mcp-output-probe',
      'https://github.com/remote-controlled-man/opencode-mcp-output/blob/main/docs/real-tools.md',
      'https://github.com/remote-controlled-man/opencode-mcp-output/blob/main/docs/guide.md',
    ],
  },
  {
    id: 'roborundiff' as const,
    tags: ['Python', 'Robotics', 'Regression testing'],
    github: 'https://github.com/remote-controlled-man/roborundiff',
    en: {
      title: 'RoboRunDiff',
      summary:
        'Compare robot evaluation logs episode by episode. Find regressions and cases where an agent reported success but the evaluator disagreed.',
      problem:
        'In a RoboTwin shoe placement task, both runs scored zero and ended the same way. One agent reported failure. The other said it had succeeded. The score alone hid the difference.',
      approach:
        'The offline CLI matches episodes by starting scenario. It compares the evaluator’s verdict with the agent’s last claim and points to the event in the log where the claim was made.',
      evidence:
        'I checked 3,200 pairs of existing logs from three public simulation studies. In the 900 LIBERO pairs, the total fell by seven successes. Looking at each pair revealed eight gains and fifteen losses.',
      links: ['Reproduce the comparisons', 'Log formats'],
    },
    zh: {
      title: 'RoboRunDiff',
      summary:
        '对比两次机器人评测，找出哪些任务退步了，哪些任务没做成却报了成功。',
      problem:
        '在 RoboTwin 的一次摆鞋任务里，两次运行都得了零分，结束原因也相同。第一次 Agent 说失败了，第二次却说成功了。只看分数会错过这个变化。',
      approach:
        '这个命令行工具在本地按起始场景配对日志，逐次核对评测结果和 Agent 最后的自述。两者对不上时，可以直接找到 Agent 当时报告结果的那条记录。',
      evidence:
        '我对照了三个公开仿真实验的 3,200 对日志。以其中 900 对 LIBERO 记录为例，成功次数从 857 降到 850。看起来只少了 7 次，实际有 15 次从成功变为失败，另有 8 次从失败变为成功。',
      links: ['复算三组结果', '日志格式'],
    },
    urls: [
      'https://github.com/remote-controlled-man/roborundiff/blob/main/docs/evidence.md',
      'https://github.com/remote-controlled-man/roborundiff/blob/main/docs/formats.md',
    ],
  },
  {
    id: 'device-agent-arena' as const,
    tags: ['Python', 'Stateful tasks', 'Reproducibility'],
    github: 'https://github.com/remote-controlled-man/device-agent-arena',
    en: {
      title: 'DeviceAgent Arena',
      summary:
        'Test how agents follow device instructions in Chinese, recover from tool failures, and leave the device in the right state.',
      problem:
        'Some tasks take several tool calls. Each action can change what the agent needs to do next. A tool might fail in the middle, or the agent might need more information before it can continue.',
      approach:
        'FunctionGemma proposes an action. A validator checks it against the visible state, with Qwen as a fallback. A text simulator can inject failures, and the evaluator checks both the sequence of actions and the final state.',
      evidence:
        'On 36 development tasks, the compound agent passed all checks on 31 tasks, compared with 22 for Qwen alone. The tasks were held out of training but shared its instruction templates, so this result applies to that development set.',
      links: ['Experiment report', 'Reproduction guide', 'Architecture'],
    },
    zh: {
      title: 'DeviceAgent Arena',
      summary:
        '模拟设备操作和工具故障，结合每一步操作和设备最终状态，判断 Agent 有没有完成中文指令。',
      problem:
        '有些任务要连续调用好几个工具。前一步改了状态，下一步得跟着调整。中途还可能遇到工具报错，或者缺一条关键信息。',
      approach:
        '先让 FunctionGemma 提议下一步，用当前可见的状态校验，必要时交给 Qwen 处理。文本模拟器可以模拟工具故障，评测时同时检查操作轨迹和最终状态。',
      evidence:
        '36 个开发集任务中，单独使用 Qwen 有 22 个通过全部检查，组合方案有 31 个。这些任务没有参与训练，但和训练任务共用指令模板，结果只代表这套开发集。',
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
    project: 'MCP Go',
    number: '#1718',
    url: 'https://github.com/mark3labs/mcp-go/pull/1718',
    en: 'Fixed a rounding error that turned resource ID 9007199254740993 into 9007199254740992 when forwarding MCP metadata.',
    zh: '修复了 MCP 资源转发时的精度问题。元数据里的 ID 原本是 9007199254740993，转发后末位却变成了 2。',
    category: 'RELIABILITY',
  },
  {
    project: 'AxonHub',
    number: '#3195',
    url: 'https://github.com/looplj/axonhub/pull/3195',
    en: 'Preserved the order of text and images in Gemini responses, including when combining streamed chunks.',
    zh: '合并 Gemini 的流式响应时保留图文顺序，避免把图片前后的两段文字拼在一起。',
    category: 'RELIABILITY',
  },
  {
    project: 'RAGFlow',
    number: '#24360',
    url: 'https://github.com/infiniflow/ragflow/pull/24360',
    en: 'Fixed the CLI document count. Requesting one row from a three-document dataset now shows all three in the total.',
    zh: '修复命令行分页时的文档计数。一个数据集有 3 份文档，即使每页只列 1 份，总数也会显示 3。',
    category: 'TOOLING',
  },
  {
    project: 'RUA',
    number: '#559',
    url: 'https://github.com/Hebbian-Robotics/rua/pull/559',
    en: 'Kept a robot’s task history from picking up events from another robot when both exports lacked robot IDs.',
    zh: '合并任务记录时，如果两台机器人都没有 ID，过去会把一台的操作记到另一台名下。现在会按导出来源区分。',
    category: 'RELIABILITY',
  },
  {
    project: 'RAG-Anything',
    number: '#534',
    url: 'https://github.com/HKUDS/RAG-Anything/pull/534',
    en: 'When image captioning fails, the next query retries it instead of reusing an answer that missed the image.',
    zh: '图片描述生成失败后，再问同一个问题会重新读图，避免一直复用缺少图片信息的答案。',
    category: 'RELIABILITY',
  },
  {
    project: 'GPT Researcher',
    number: '#2542',
    url: 'https://github.com/assafelovic/gpt-researcher/pull/2542',
    en: 'Kept usable SearxNG results when one hit had a malformed URL or a non-text snippet.',
    zh: '一条搜索结果的网址或摘要格式有误时，保留同一批里其他可用的 SearxNG 结果。',
    category: 'RELIABILITY',
  },
  {
    project: 'Opik',
    number: '#9592',
    url: 'https://github.com/comet-ml/opik/pull/9592',
    en: 'Reused values the Python SDK had already converted when it had to switch JSON encoders during a dataset upload.',
    zh: '上传数据集时，如果 Python SDK 中途切换 JSON 编码器，已经转好的值可以直接复用，避免重复转换得到不同结果。',
    category: 'EVALUATION',
  },
  {
    project: 'FastMCP',
    number: '#706',
    url: 'https://github.com/punkpeye/fastmcp/pull/706',
    en: 'Made callable tools appear in the tool list when their schema accepts objects alongside other types.',
    zh: '修复工具能调用却不出现在列表里的问题。现在能识别同时允许对象和其他类型的工具声明。',
    category: 'TOOLING',
  },
  {
    project: 'MCPHub',
    number: '#1921',
    url: 'https://github.com/samanhappy/mcphub/pull/1921',
    en: 'Kept the idle timer from shutting down an on-demand server while it was still returning a prompt.',
    zh: '获取提示词的请求还在处理时，避免空闲计时器提前关闭按需启动的服务。',
    category: 'RELIABILITY',
  },
  {
    project: 'ViMax',
    number: '#101',
    url: 'https://github.com/HKUDS/ViMax/pull/101',
    en: 'Kept storyboard shots editable after the project reached the web interface’s 400-file display limit.',
    zh: '项目超过网页端的 400 个文件展示上限后，仍能编辑和重新生成分镜。',
    category: 'TOOLING',
  },
  {
    project: 'DeepTutor',
    number: '#3688',
    url: 'https://github.com/HKUDS/DeepTutor/pull/3688',
    en: 'Preserved asterisks in formulas and underscores in fill-in-the-blank questions when exporting Anki cards.',
    zh: '修复 Anki 导出时把算式中的星号和填空题的下划线误当成排版标记的问题。',
    category: 'TOOLING',
  },
  {
    project: 'DeepTutor',
    number: '#3821',
    url: 'https://github.com/HKUDS/DeepTutor/pull/3821',
    en: 'Fixed edits and deletions for recurring events across daylight saving changes and for events just one second apart.',
    zh: '修复切换夏令时或两次日程仅隔一秒时，无法单独编辑或删除某次重复日程的问题。',
    category: 'RELIABILITY',
  },
  {
    project: 'Agent Reach',
    number: '#965',
    url: 'https://github.com/Panniantong/Agent-Reach/pull/965',
    en: 'Stopped Reddit network block pages from being returned as successful reads.',
    zh: '识别 Reddit 的网络拦截页，避免把拦截提示当成成功读取的帖子。',
    category: 'RELIABILITY',
  },
  {
    project: 'LightRAG',
    number: '#5473',
    url: 'https://github.com/HKUDS/LightRAG/pull/5473',
    en: 'Excluded hidden RTF text so an old price and its replacement no longer run together in extracted documents.',
    zh: '提取 RTF 正文时跳过隐藏文字，避免文档里的旧价格和新价格被拼成一个数字。',
    category: 'RELIABILITY',
  },
  {
    project: 'AgentField',
    number: '#1069',
    url: 'https://github.com/Agent-Field/agentfield/pull/1069',
    en: 'Added an offline check for missing provider CLIs and their versions in the TypeScript SDK.',
    zh: '给 TypeScript SDK 增加离线检查，启动前就能发现缺失的命令行工具并查看已安装的版本。',
    category: 'HARNESS',
  },
  {
    project: 'MCP-Use',
    number: '#2632',
    url: 'https://github.com/mcp-use/mcp-use/pull/2632',
    en: 'Fixed UTF-8 decoding so MCP Apps display Chinese text and emoji correctly.',
    zh: '让 MCP App 正确显示中文和 Emoji。',
    category: 'TOOLING',
  },
  {
    project: 'LLM',
    number: '#1845',
    url: 'https://github.com/simonw/llm/pull/1845',
    en: 'Kept endpoint configuration valid when updating YAML lists.',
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
