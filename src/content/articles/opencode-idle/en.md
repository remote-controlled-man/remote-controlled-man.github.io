---
date: 2026-10-13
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

After a turn in OpenCode, I can take a look at the diff and then tell it, in the same conversation, that it missed a test. In between, OpenCode sends a `session.idle` event. That was an easy event to mislabel in the OpenLIT integration. If I marked the session complete as soon as I saw it, the dashboard would have a verdict while the same session was about to pick up again.

## A turn can stop and the conversation can continue

The merged integration treats `session.idle` as a boundary in the run loop. It can show up after an error or a cancellation, too. There’s another event that sounds final, `session.deleted`. It says the saved conversation was deleted. From those events I can tell how a run stopped or what happened to a conversation. Whether the user’s task is done is still an open question.

In minimal capture mode, the adapter writes snapshots on idle or error events to show activity and usage. When the conversation resumes, the same session can keep updating. These snapshots leave the session outcome unset. Otherwise I could click into a “successful” session on a dashboard and find that the last thing it did was stop after a tool error.

## What do two snapshots add up to?

One test starts with 100 input tokens and two tool calls. By the end of the next turn the session is at 140 input tokens and three calls. The snapshots use two different kinds of counters.

- The input token field reports the new usage. The snapshots carry 100 and then 40. The sum is 140.
- The tool-call field reports the count so far. The snapshots carry 2 and then 3. The maximum is 3.

![The snapshots report 100 and 40 new input tokens, alongside tool counts of two and three so far.](./assets/snapshots.svg 'Within one session, sum the input tokens to get 140. Take the maximum for tools because the second count already includes the first two calls.')

Token usage and cost are deltas. Duration and tool calls are cumulative. I’d put that detail next to the dashboard query. Both values come from the same snapshot, and it’s easy to write `SUM` for both if you go by the field names. The tests also send an error followed by an idle event and check that the refresh doesn’t count the earlier usage again.

Duplicate usage can come from the messages themselves. An assistant message can be updated several times. The adapter waits for a completion timestamp and uses the message ID to recognize an update it already counted. Switching capture modes adds another wrinkle. If usage was sent on a standalone span, the next snapshot has to exclude it from its delta. One event in isolation would tell me very little about either case.

## What would I put under “success”?

I’d keep usage, execution errors, and acceptance of the task separate. A tool call can fail and the agent can still finish another way. A turn can end cleanly and the user can open the app to find the feature still broken. To report a task success rate, I’d want the task’s own check, such as whether the patch passed the specified regression. From the hook I can say the turn stopped and report what it used. I can leave the success field empty.

The integration leaves message and reasoning bodies out of the telemetry. To check that the 140 above adds up, I need the event order, the session ID, and the counters. To explain a failing test, I’d go back to the test and diff. I’d rather have that evidence attached to a patch than try to infer an outcome from the conversation.

The PR also covers installation and event delivery. The bit I’d save for the next integration is the question I want to ask before writing a query. Is this value for one turn, or for the session so far? A two-turn example is a good way to see whether I’ve answered it correctly.
