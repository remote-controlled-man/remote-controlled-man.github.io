---
date: 2026-10-28
related: [where-did-the-hour-go, opencode-idle]
title: Coding agents in 2026, after the first draft
summary: Two patches, 35 minutes of agent time and 20 minutes on my watch. How much work have I actually saved?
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

Thirty-five minutes of agent work in twenty minutes on the clock. Did I save fifteen minutes?

Here’s the arithmetic. Give an agent a job at two and send off another at 2:05. Both patches come back at 2:20. The first job took twenty minutes. The second took fifteen, all of them while the first was still running.

![Task A runs from 14:00 to 14:20. Task B runs from 14:05 to 14:20, entirely within A.](./assets/parallel.svg 'Both drafts arrive in 20 minutes. Adding 20 and 15 would count the overlap twice.')

Those fifteen minutes tell me how long the two jobs overlapped. As for time saved, I haven’t even read the patches yet.

## How many PRs start with an agent?

GitHub’s 2026 Octoverse puts the share of PRs that started with an agent’s draft at 17% in March and over 40% by September. That’s what GitHub can detect. Ask an agent to explain two functions and then write the patch yourself and you might never turn up in that count.

Stack Overflow counted people. Of 17,464 respondents to its question about AI tools at work, 65.9% selected coding assistants or agents. Most recruitment went through Stack Overflow’s own site, blog and email lists.

Those numbers give me a sense of how common the tools have become. The part of my afternoon I’m curious about starts at 2:20.

## After 2:20

Say the first patch is ready to submit as soon as I finish reading it. The second one fails a test every now and then. I could spend half an hour just getting it to fail again. Where does that half hour go on the timesheet?

![Starting at 2:20, I spend five minutes reviewing A and thirty more reproducing the failure in B. Only A is ready at 2:55.](./assets/after-the-draft.svg 'Suppose I review the two drafts in order. Those 30 minutes only get me a reproducible failure. The clock is still running on B.')

Timing came up in METR’s February update on developer productivity. In the earlier study the researchers could randomly assign tasks to allow or disallow AI. In the follow-up some developers were reluctant to take work without AI. Others already had several agents going at once. Even a conscientious timekeeper could end up with those 35 minutes I started with.

The researchers saw some evidence of a shift but had much less confidence in its size. Both the people willing to take part and the way they work have changed. I’d hesitate to use last year’s figures to estimate the time I saved on these patches.

## Check back at closing time

I’d try a few afternoons with similar workloads, taking one job at a time on some days and running two in parallel on others. Each time I’d write down what counts as done before handing out the work. For the flaky test, say, I want to be able to reproduce the failure, explain it and rerun the test after the fix. That way I can’t decide at five o’clock that a first draft will do.

I’d record when each task started and when it was ready to submit, plus my own time reading the diff, adding tests and undoing extra changes. Count the afternoon once even when the jobs overlap. On an open-source project I’d keep the wait from submission to merge separate too. I don’t get to claim a productivity gain because a maintainer happened to be online.

If the first patch is in and I’m still chasing that flaky test, I’ve got one patch and a bug to look at tomorrow. If I can submit both, I want to know where running the jobs in parallel made room for the second one.

To find out how much time the agents saved me over doing the work myself, I’d need a few afternoons with the agents switched off.
