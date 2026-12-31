---
date: 2026-10-15
related: [rsi-credit, where-did-the-hour-go]
project: skillfit
title: The Skill’s pass rate went from 75% to 100%. Why didn’t I upgrade?
summary: One extra pass came down to the return value of write(). The first thing I checked was which version had scored 75%.
sources:
  - title:
      en: 'Development run · compact v3 vs. v4'
      zh: '开发集对照 · compact v3 与 v4'
    url: https://github.com/remote-controlled-man/skillfit/blob/2cbe5f907e5bedb32501a5d13d77288c662ca1bd/evidence/2026-10-13-debugging-completed-development.md
    date: 2026-10-13
  - title:
      en: 'The minipass checks for write() and output order'
      zh: 'minipass 的 write() 返回值和输出顺序检查'
    url: https://github.com/remote-controlled-man/skillfit/blob/2cbe5f907e5bedb32501a5d13d77288c662ca1bd/benches/contrib/oss-minipass/verifiers/cases.mjs#L75-L80
  - title:
      en: 'Validation on p-map and quick-lru'
      zh: '在 p-map 和 quick-lru 上的独立验证'
    url: https://github.com/remote-controlled-man/skillfit/blob/2cbe5f907e5bedb32501a5d13d77288c662ca1bd/evidence/2026-10-14-debugging-independent-validation.md
    date: 2026-10-14
  - title:
      en: 'The rules for the next eight tasks'
      zh: '新一轮对照的任务和停止条件'
    url: https://github.com/remote-controlled-man/skillfit/blob/2cbe5f907e5bedb32501a5d13d77288c662ca1bd/docs/plans/2026-10-15-independent-comparison-proposal.md
    date: 2026-10-15
  - title:
      en: 'The p-timeout failure and the decision to stop'
      zh: 'p-timeout 失败记录与停止决定'
    url: https://github.com/remote-controlled-man/skillfit/blob/2cbe5f907e5bedb32501a5d13d77288c662ca1bd/evidence/2026-10-15-independent-comparison-regression-stop.md
    date: 2026-10-15
---

Four bugs. Three fixes with the old debugging Skill, four with the new one.

A Skill here is a set of instructions Codex reads when it’s tracking down a bug. I tried editing those instructions and compared the two versions with skillfit, a tool I wrote.

That looks like an easy decision. But when a bug I’ve never seen lands on my desk tomorrow, which Skill should I give Codex?

Put the column headings back on the table and you can see the problem. The 75% belonged to my third revision. The 100% belonged to my fourth. **The original Skill I was thinking of replacing wasn’t in that comparison.**

![On October 13, v3 fixed three of four bugs and v4 fixed four. The next day the original and v4 both passed 40 of 40 runs.](./assets/comparisons.svg 'The 3/4 score belongs to v3. The next comparison put v4 up against the original on eight fresh bugs, five runs each.')

## We got abcd. Why did the fix fail?

I started with Matt Pocock’s `diagnosing-bugs`. I wanted to see if I could cut down on repeated instructions to inspect and verify things, and save some tokens along the way. I called the local drafts v3 and v4. Only `SKILL.md` changed.

On October 13, I compared them on four historical bugs in minipass. Codex got one attempt with each version on each bug, starting from the same code with the same prompt. A fix had to pass all six checks for the task to count.

One bug involved chunks arriving out of order. Write `a`, `b`, `c`, `d` through a slow proxy and you should get `abcd` at the other end. The patch from the v3 run got that right. It passed a longer sequence of Greek letters too.

Here’s the bit it missed, with setup and cleanup left out.

```js
source.write('a');
source.on('readable', () => source.pipe(dest));
const ok = source.write('b');
```

The `readable` handler can connect the destination while that second `write()` is still on the stack. By the time it returns, the stream is flowing and the caller should get `true`. Save the flag before the callback runs and you can deliver the right bytes while handing the writer a stale answer.

I can easily imagine stopping at `abcd` when reviewing the fix. If I’m writing the caller, though, the very next line of my code uses that boolean to decide whether to pause.

In v4 I added a reminder to check public return values, especially when callbacks can change state before a function returns. This time the patch passed the sixth check. The other three tasks stayed green.

That one check took the pass rate from 75% to 100%. **I’d seen the failure, revised the instructions in light of it, then tried the same task again.** That was enough for me to keep working with v4. I still needed a comparison against the Skill I actually used.

## A tie would be fine if it saved enough tokens

The independent validation report dated October 14 compares v4 with the original on eight previously selected bugs in p-map and quick-lru. Five attempts per version per bug. Both versions passed all 40 runs.

I’d be willing to switch for a reliable 10% saving even if we didn’t fix an extra bug. The measure I picked was **uncached input tokens per successful run**. Add up all the uncached input, including anything spent on failed attempts, and divide by the number of successes. On these eight tasks, v4 saved 16.82%.

That looked comfortable until I went down the list. The async concurrency task saved over a third. A cache expiry task used slightly more with v4. Five runs on the same bug tell me something about repeatability, but I still only have eight different bugs.

Before the run, I’d set a rule for how much uncertainty I’d accept. Resample whole tasks, keeping the five attempts on each side together. Even the low end of the resulting 95% interval for savings had to reach 10%.

The interval ran from 7.69% to 26.26%. The report said `inconclusive`, which I think gets it right. I measured a 16.82% saving on this batch. The part I couldn’t back up was the “at least” in “at least 10%.”

![The 95% interval for savings on uncached input runs from 7.69% to 26.26%, with a point estimate of 16.82%. It straddles 10%.](./assets/savings.svg 'The dashed line is the 10% threshold I set in advance. The lower bound falls short by 2.31 percentage points.')

## The next comparison stopped after twelve runs

On October 15, I tried another set of bugs, again comparing the original with v4. Both went five for five on the first task. The second involved p-timeout, which lets callers supply their own timer functions. On the first pair, the original passed six checks and v4 passed three.

```chart
title: p-timeout · checks passed on the first pair of patches
values:
  Original: 6
  v4: 3
caption: Six checks per patch. These are the first two attempts on this one bug, one per version.
```

One difference is easy to skim past in a diff. Here are the two ways the patches called the timer, with the arguments shortened.

```js
// Patch produced with the original Skill
customTimers.setTimeout.call(undefined, callback, delay);

// Patch produced with v4
customTimers.setTimeout.call(globalThis, callback, delay);
```

Ordinary timers worked with the v4 patch. But a caller can supply a function created in a different JavaScript environment. Forcing the current environment’s global object on that function as its `this` can break the call.

I used Node’s `vm` to create a pair of timer functions in a different environment and tried both patches offline. With the original Skill’s patch, the promise fulfilled and the timer was cleared. With v4’s patch, the promise rejected. That check helped explain the failure. It didn’t count as another scored task.

One attempt by Codex with one version of the Skill counted as a run. I’d allowed up to 80 runs across both versions. We stopped after 12, and this time skillfit said `reject`. One failure can’t tell me that v4 is generally worse. It did meet the stopping rule I’d set up front. **On the same task, the new patch broke something the original handled correctly.** Even a perfect run on every remaining task would leave that caller with a broken timer.

Another number in this run is easy to read backwards. Across six attempts apiece, v4 used almost 6% less uncached input in total. All six attempts with the original passed. With v4, only five attempts passed.

Call the original’s total 100 units and v4’s about 94. Per successful fix, the original used `100 ÷ 6 ≈ 16.7` units. With v4 I get `94 ÷ 5 = 18.8`. I’m still paying for the failed attempt. Each successful fix actually took about 13% more uncached input with v4.

I’m keeping the original. I’d hate to lose that reminder about return values, though. Next time I edit the instructions I want to run these two cases side by side. I want the right answer from `write()`, and I want the caller of p-timeout to be able to bring their own timers.
