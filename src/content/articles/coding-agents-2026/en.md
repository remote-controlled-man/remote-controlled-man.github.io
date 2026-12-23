---
date: 2026-10-28
title: Coding agents in 2026, after the first draft
summary: More PRs start with an agent. What can the public numbers tell me about the work that follows?
sources:
  - title: GitHub Octoverse 2026
    url: https://blog.github.com/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/
    date: 2026-10-28
  - title:
      en: Stack Overflow 2026 Developer Survey — AI data
      zh: Stack Overflow 2026 开发者调查 · AI 数据
    url: https://survey.stackoverflow.co/2026/ai/data
    date: 2026-10-06
  - title:
      en: Stack Overflow 2026 Developer Survey — Methodology
      zh: Stack Overflow 2026 开发者调查 · 调查方法
    url: https://survey.stackoverflow.co/2026/methodology
    date: 2026-10-06
  - title:
      en: METR — Developer productivity follow-up
      zh: METR 开发者生产力研究后续进展
    url: https://metr.org/blog/2026-02-24-uplift-update/
    date: 2026-02-24
---

Looking back at coding agents in 2026, there’s one thing I want to know about an ordinary afternoon. Say I’d usually make one change, and now I can hand off two. At the end of the day, do I have another patch ready to merge, or another diff to read? I went through a few of this year’s public reports. Each measures a different part of that afternoon.

## How many PRs start with an agent?

In GitHub’s 2026 Octoverse, 17% of PRs in March were identified as starting with an agent’s first draft. By September, the share was over 40%. That’s the origin of the first draft as far as GitHub can detect it. Someone might ask an agent to explain two functions and then write the patch themselves. That kind of help may never appear in this count. The report’s data window ends on September 30.

Stack Overflow asked people what they used. Of the 17,464 respondents to its question about AI tools at work, 65.9% selected coding assistants or coding agents. The survey recruited through Stack Overflow’s website, blog, and mailing list. I read that as a picture of how these respondents work. Alongside the GitHub numbers, it gives me a sense of how common everyday use and agent-drafted PRs have become. I still have to look elsewhere to find out which tasks got faster.

## Why the clock got harder to read

METR posted an update to its developer productivity experiment in February. In the earlier study, tasks could be randomly assigned to allow or disallow AI. In the follow-up, some developers were unwilling to take on work without AI, and some were already running several agents in parallel. Timing each task became harder. The researchers saw some evidence of a shift, with much less confidence about the size. I’d read the two studies together. The 2025 one captures the people, tools, and work at that point. When you repeat the setup, the people willing to take part and the way they work may both have changed.

Say I hand off one task at two o’clock and another five minutes later. Both drafts come back at 2:20. That’s 35 minutes if I add the waits, and 20 on the wall clock. I still have to see how much of my own time it takes to go through the patches. If the second one has a failure that’s hard to reproduce, I might spend another half hour on it. Getting both drafts back is one thing I can clock. Getting the changes ready to submit is another.

![Task A runs from 14:00 to 14:20. Task B runs from 14:05 to 14:20, entirely within A.](./assets/parallel.svg 'Both drafts arrive in 20 minutes. Adding 20 and 15 would count the overlap twice.')

## What I’d write down now

For a small comparison of my own, I’d record when the task started, when it was ready to submit, and how much time I spent reading diffs, adding tests, and undoing extra edits. If two jobs ran at once, I’d also record the elapsed time for that whole stretch. Then if I open more PRs, I can go back and see whether less time went into waiting or I just left all the reading for the end.

An open-source PR also has the wait for someone to review it. I might have a patch ready the same day and hear back a few days later. I’d record time from submission to merge separately. Then if a PR lands quickly, I can look back and see whether it was easy to verify, whether the maintainer happened to be online, or whether I really spent less time on my part.

I’d keep an example of what counts as done, too. Say a config setting gets renamed. Can an old file still load, and which value wins when a file has both names? Once two workflows have passed the same check, I’m willing to compare their times. What I want to know at the end of the year is which kinds of work I can reliably hand off. A real change and a record of the checks I ran get me closer to that answer.
