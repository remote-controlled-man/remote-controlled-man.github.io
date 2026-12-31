---
date: 2025-07-15
related: [coding-agents-2026, agent-rsi]
title: How much of the hour did AI save?
summary: A small timeout bug and the work that starts after Cursor gives me a patch.
sources:
  - title: METR — Developer productivity in early 2025 (arXiv v1)
    url: https://arxiv.org/abs/2507.09089v1
    date: 2025-07-15
---

The flag says `--timeout 0`. The command quits exactly 30 seconds later.

Here’s a small bug I’d use to think about how much time an AI assistant saves me. The tool defaults to 30 seconds and an explicit zero means “wait forever.” Cursor might have a patch ready in seconds. To review it, I still need to find the line where my zero turned into a 30.

## Where did the zero go?

Suppose the tool combines the command-line argument and the config like this.

```python
timeout = args.timeout or config.timeout or 30
```

Python treats `0` as false here. Pass `0` on the command line and this expression moves on to the value in the config file. If the config has no timeout set either, it falls back to 30.

Once I find that line, I have a pretty good idea what to change. The code should fall back to the config only if the flag was omitted. I’d write a regression test with a 10-second timeout in the config and `--timeout 0` on the command line. When the request goes out, it should have no timeout. Then I’d leave off the flag and check that the 10-second setting still applies.

![With a ten-second configuration, an explicit zero disables the timeout. Omitting the option keeps ten seconds.](./assets/timeout.svg 'Keep the configuration at ten seconds for both tests. Pass zero in the first and omit the flag in the second.')

A patch that changes that one bit of code is easy enough to read, especially once those tests pass. If it also changes the command-line default, touches config validation, and updates tests that were passing before, I have more reading to do. Whenever an expected result changes, I want to know what behavior the old test was protecting.

## The patch came back quickly. What took the rest of the time?

In METR’s July 2025 study, 16 experienced open-source developers worked on 246 real tasks in repositories they knew well. Each task was randomly assigned to allow or disallow AI tools. When AI was allowed, developers mainly used Cursor Pro with Claude 3.5 or 3.7 Sonnet. Afterward, they estimated they’d saved 20% of their time. Using the recorded times, the researchers estimated that allowing AI increased the time to finish by 19%.

```chart
title: METR · relative time to finish a task
values:
  Without AI · baseline: 100
  With AI · developers’ retrospective estimate: 80
  With AI · estimate from recorded time: 119
caption: Time without AI is set to 100. The other two values are relative to that baseline, in the same units.
```

How much of that extra 19% went into reviewing patches? I can’t tell from the total. I do know where I’d get stuck on this timeout bug.

If the patch also changed an old test for the 30-second default when the flag is absent, I’d put the patch down and go looking for what we promised users. A few lines appearing in the editor are hard to miss. Half an hour spent reading docs and deciding to leave a line alone is much easier to forget.

I’d also pay attention to how well those developers knew their repositories. If I already know where the settings are merged, going straight to that line might be faster than explaining the rules in a prompt. In a repo I’ve just opened, I’d be happy to ask Cursor where the flag is parsed, where the config is merged, and which functions carry the value to the request. With a few places to look, I can tell pretty quickly whether it gave me a useful lead.

## When I’d stop the clock

I’d pick a few small fixes I already need to make and decide up front which ones to do with AI. Once I’ve fixed a bug, I know where it lives. Doing the same one a second time gives that approach a head start.

I’d start the clock when I open the issue and stop once I’ve read the final diff and run the tests I need. If I throw out a patch and write it myself, that time still goes on the AI side. I’d also make a quick note about what took the longest. Even if two fixes both take an hour, I’d want to know whether I spent it finding the code or checking edits I hadn’t asked for. That tells me more about when to reach for Cursor next time.

For this timeout bug, I’d ask Cursor to point me to where the zero gets lost. Then I’d see if I could pin it down with a test. If there are two lines left to change by then, I’ll probably just change them.
