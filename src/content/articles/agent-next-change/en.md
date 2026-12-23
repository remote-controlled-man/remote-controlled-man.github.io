---
date: 2026-11-04
title: Can the agent build on its own first draft?
summary: Add a setting, rename it, and keep old configs working. How do I find the round that broke the behavior?
sources:
  - title: Multi-step SWE (arXiv v1)
    url: https://arxiv.org/abs/2611.07166v1
    date: 2026-11-04
---

Say I ask an agent to change a little CSV tool that processes 32 rows at a time. First, I ask for a `batch_size` setting. Set it to `7` and the tool should process seven rows at a time. In round two, I decide `rows_per_batch` is clearer and ask for a rename. By round three, I remember that someone already has a config file with `batch_size` in it. That file still has to work after an upgrade.

I try the old config on the code from round three. The tool starts without complaint, but the first batch has 32 rows. I want to see what the new config does on the code from round two.

## What I’d keep after each round

I’d use the same 40-row CSV each time, run the tool the way I normally would, and count the rows in the first batch. With only seven input rows, a batch size of 7 and the default of 32 would both give me seven rows.

![Out of 40 CSV rows, the first batch contains seven with the new setting and 32 by default.](./assets/batch-size.svg 'One cell per row. The bright cells form the first batch. With only seven input rows, both runs would look identical.')

- In round one, I’d set `batch_size` to `7` and expect seven rows in the first batch. Then I’d run with an empty config to check the default of 32.
- In round two, I’d set `rows_per_batch` to `7` and expect seven rows again. I’d also rerun the empty-config check.
- In round three, I’d try each key on its own. I’d also decide what happens when both are set. If the new one takes precedence, I’d set the old key to `7` and the new one to `11`, then check for eleven rows.

I’d save each revision with the checks I actually ran. A note that says “tests passed” won’t tell me two days later whether I verified that the config loaded or that the tool really processed the file in batches of seven.

I’d borrow the way November’s Multi-step SWE preprint hands off the work. Each step starts from the code the agent left behind at the previous step, and each has its own checks. I’d do the same thing here over three rounds and keep the intermediate versions around so I can rerun them.

## Round three gives me 32 rows. Where do I look?

I’d try the new config on round three first. If both names give me 32, I’d go back to the round-two code and run the same check with `rows_per_batch` set to `7`.

Suppose I get seven rows with the old key in round one and already get 32 with the new key in round two. I’d start with the diff from the rename. It’s easy to update the config loader and miss a caller. The loader could read `rows_per_batch` just fine while the code that splits up the rows still looks for `batch_size`. When it can’t find that key, it uses 32. Round three could map the old key to the new one correctly and still hit the same fallback.

If the new key gives me seven rows in both rounds and the old key gives me 32 in round three, I’d look at the compatibility code added in round three. Did it pass along the old value before filling in the default? I see 32 rows either way. Those other runs tell me which code to read.

## Did round two break the old config?

It depends on what I asked for. If I asked for a rename in round two and only brought up compatibility in round three, I’d judge round two on whether the new setting still controls the batch size. The old config goes into the checks in round three, when I ask the agent to support it.

If I hand the bug back to the agent, I’d give it a result it can reproduce. “On the round-two revision, I set `rows_per_batch` to `7` and got 32 rows in the first batch. Check whether the value makes it to the code that splits up the rows.” After the fix, I’d run three configs again. One has the new key, one has the old key, and one has both with different values. Once all three give the expected batch size, I’d call the rename done.
