---
date: 2026-10-13
related: [coding-agents-2026, agent-rsi]
title: OpenCode went idle. Is it done?
summary: What I learned about session status and token counts while adding OpenCode to OpenLIT.
sources:
  - title:
      en: 'OpenLIT #1591 — OpenCode integration'
      zh: 'OpenLIT #1591 · 接入 OpenCode'
    url: https://github.com/openlit/openlit/pull/1591
    date: 2026-10-13
  - title:
      en: OpenLIT’s coding agent event conventions at merge
      zh: OpenLIT 编程 Agent 事件约定
    url: https://github.com/openlit/openlit/blob/6b97612e58d1e9253ac0d0ab89230da1008638de/agent-guides/coding-agents-convention.md
    date: 2026-10-13
  - title:
      en: OpenCode snapshot and error-path tests
      zh: OpenCode 快照和异常路径测试
    url: https://github.com/openlit/openlit/blob/6b97612e58d1e9253ac0d0ab89230da1008638de/cli/internal/coding/hook/opencode/idle_refresh_test.go
    date: 2026-10-13
  - title:
      en: OpenCode message handling
      zh: OpenCode 消息处理实现
    url: https://github.com/openlit/openlit/blob/6b97612e58d1e9253ac0d0ab89230da1008638de/cli/internal/coding/hook/opencode/message.go
    date: 2026-10-13
---

Reading a diff takes a moment. By the time I’ve spotted a missing test and asked OpenCode to add it in the same conversation, it may already have sent a `session.idle` event.

When I was wiring OpenCode into OpenLIT, I could see how easily that event might end up in a column called “completed.” I’d still be reading the diff and the dashboard would already have a verdict.

## A turn can stop and the conversation can continue

The merged integration treats `session.idle` as a boundary in the run loop. It can show up after an error or a cancellation, too. There’s another event that sounds final, `session.deleted`. It says the saved conversation was deleted. An idle event alone won’t even tell me why the agent stopped. Whether the user’s task is done is still an open question.

In minimal capture mode the integration updates a snapshot on idle or error. When I come back with another question, the same session gets another update. I can leave the outcome blank. I’d still like the dashboard to count the work from the first turn just once.

## What do two snapshots add up to?

Take one session from the tests. At the first stop the agent has used 100 input tokens and called two tools. At the next stop it’s up to 140 input tokens and three calls. Here’s what reaches the dashboard.

- The input token field reports the new usage. The snapshots carry 100 and then 40. The sum is 140.
- Tool calls are cumulative. The snapshot says two, then three. Within that session, take the maximum. The first two are already in the three.

![The snapshots report 100 and 40 new input tokens, alongside tool counts of two and three so far.](./assets/snapshots.svg 'Within one session, sum the input tokens to get 140. Take the maximum for tools because the second count already includes the first two calls.')

Write `SUM` for both columns and the token count comes out right, but you’ve invented two tool calls. I’d put the distinction right next to the query. Usage and cost are increments. Duration and tool calls are running totals.

Another order worth testing is an error followed by an idle event. Two refreshes, one charge for the work.

![One completed message, m1. The error refresh reports 100 input tokens and the idle refresh adds zero.](./assets/error-idle.svg 'A separate example. The first refresh accounts for all 100 input tokens in m1. With no new usage before idle, the next refresh adds zero.')

Duplicate usage can come from the messages themselves. An assistant message can be updated several times. The adapter waits for a completion timestamp and uses the message ID to recognize an update it already counted. Switching capture modes adds another wrinkle. If usage was sent on a standalone span, the next snapshot has to exclude it from its delta. One event in isolation would tell me very little about either case.

## What would I put under “success”?

The integration leaves message and reasoning bodies out of the telemetry. To check that 140 I need the event order, session ID and counters. To decide whether the patch works, even the entire conversation wouldn’t be enough.

A tool can fail and the agent can find another way to finish. A turn can end perfectly cleanly and I can open the app to find nothing changed. Back in that first conversation, did it ever add the missing test? Did the test pass?

Until I have that evidence I’m happy to leave the success column blank.
