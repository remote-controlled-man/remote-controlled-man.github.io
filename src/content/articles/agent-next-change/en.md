---
date: 2026-11-06
related: [who-can-approve, too-much-context]
title: Can the agent build on its own first draft?
summary: Add a setting, rename it, and keep old configs working. How do I find the round that broke the behavior?
sources:
  - title: Multi-step SWE (arXiv v1)
    url: https://arxiv.org/abs/2611.07166v1
    date: 2026-11-06
---

The config says `7`. The first batch has 32 rows. I’d go looking for that 32 in the defaults.

Take a little CSV tool that processes 32 rows at a time. I’d give a coding agent three changes, one at a time. First add a `batch_size` setting so I can ask for seven rows. Then rename it to `rows_per_batch`. Finally, make sure anyone upgrading can still use an old config file.

Now the old file loads without a complaint, but I get the default batch size. Before digging through three revisions, I’d change just the name of the setting. With the value still at `7`, how many rows come back?

## What I’d keep after each round

I’d use the same 40-row CSV each time, run the tool the way I normally would, and count the rows in the first batch. With only seven input rows, a batch size of 7 and the default of 32 would both give me seven rows.

![Out of 40 CSV rows, the first batch contains seven with the new setting and 32 by default.](./assets/batch-size.svg 'One cell per row. The bright cells form the first batch. With only seven input rows, both runs would look identical.')

- In round one, I’d set `batch_size` to `7` and expect seven rows in the first batch. Then I’d run with an empty config to check the default of 32.
- In round two, I’d set `rows_per_batch` to `7` and expect seven rows again. I’d also rerun the empty-config check.
- In round three, I’d try the old key, the new key and an empty config. For a file with both names, I’d agree on a winner first. If the new key wins, I’d give the old one `7` and the new one `11`. I want eleven rows back.

I’d save each revision with the checks I actually ran. A note that says “tests passed” won’t tell me two days later whether I verified that the config loaded or that the tool really processed the file in batches of seven.

I’d borrow the way November’s Multi-step SWE preprint hands off the work. Each step starts from the code the agent left behind at the previous step, and each has its own checks. I’d do the same thing here over three rounds and keep the intermediate versions around so I can rerun them.

## How many rows did the new key give me?

**Seven?** Then this revision can still use the new key. I’d look at the compatibility code. Say the loader fills in the default of 32 for the new key before it looks for the old one. By the time it finds the 7, the new key already has a value and wins the tie. The user only wrote one setting and somehow lost an argument with a default.

**Still 32?** Now I’d go back to the second revision and try that same file with the new key.

If I get 32 there too, but the old key worked in round one, I’d open the diff for the rename. The loader might read `rows_per_batch` perfectly well while the code that splits up the rows still looks for `batch_size`. It can’t find it, so it uses 32.

If I get seven in round two, round three broke a working setting. Both names now fail. I’d check which value reaches the batcher, 7 or 32, and follow the path the two settings share.

## Did round two break the old config?

It depends on what I asked for. If I asked for a rename in round two and only brought up compatibility in round three, I’d judge round two on whether the new setting still controls the batch size. The old config goes into the checks in round three, when I ask the agent to support it.

If the rename was where it first went wrong, I can give the agent a specific failure. “On the second revision, set the new key to `7` and feed it a 40-row file. The first batch has 32 rows. Does the value reach the code that splits the file?”

![Old key only, new key only, both, neither. The first batch should contain 7, 7, 11 and 32 rows respectively.](./assets/key-priority.svg 'Round three, same 40-row CSV. A dash means the key is absent. The right column gives the expected first batch size if the new key wins.')

Once I’ve fixed the rename, I’d take all four files back to round three. I’d start with the first row. Does the old file from the start of this post finally give me seven rows without my changing a thing?
