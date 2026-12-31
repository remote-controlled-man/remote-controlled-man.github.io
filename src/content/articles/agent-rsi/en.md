---
date: 2026-11-25
related: [rsi-editor, rsi-credit]
title: Is a coding agent’s recap worth the extra calls?
summary: The first patch took five model calls to write. Why had I already spent thirteen by the time I got it?
sources:
  - title: PAST-Bench (arXiv v1)
    url: https://arxiv.org/abs/2608.04003v1
    date: 2026-08-05
  - title: Rethinking Self-Evolving Agent Skills (arXiv v1)
    url: https://arxiv.org/abs/2608.02636v1
    date: 2026-08-05
---

My coding agent took five model calls to turn in a patch. When I counted from the end of the previous task, I got thirteen. The extra eight went into a review I’d asked it to do before it even saw the new task.

I was trying to answer a small question about recursive self-improvement (RSI). The agent still had the code, the tests and the whole conversation. If it went back over all that material while the work was fresh, how much work could it save itself next time?

## Both runs picked up from the same point

I picked a little tool that reads configuration files. The first stage was done. The next task was to add a validation rule without breaking the existing behavior. I started both runs from the same code and session history. They had the same model and tools, and both could look back through the full conversation, write tests and edit the code.

One got the new task right away. The other spent eight model calls reviewing the first stage. It wrote down methods it could reuse and made a small helper that could reconstruct that particular snapshot of the code. I’m counting both as part of the recap. Only when that work was finished did I give it the same task. I didn’t want the agent writing its notes with the next question in front of it. Both submissions went through the same checks.

I started the count where the runs split. They shared the nine calls it took to reach that point. From there, I counted the recap, implementation, and any revision prompted by feedback. The unit here is an actual model request. Dollars and elapsed time would need their own measurements.

## Five calls to write the patch, thirteen to hand it in

- **Start right away.** Seven calls, with all 68 checks passing on the first submission.
- **Write a recap first.** Eight calls to write the notes and five to submit the first patch. It passed 65 checks. Four more calls after feedback got it to 68 out of 68, for a total of **17 calls**.

```chart
title: Total model calls
values:
  Direct · first patch passed: 7
  With recap · 8 to recap + 5 to implement + 4 to revise: 17
caption: From the split until all 68 checks passed. Both runs shared the first nine calls, which are excluded.
```

All three failures came down to one word, `duplicate`.

If two parameters used the same key, the tool had to reject the configuration and name both parameters. The recap run’s first patch did both. The checks also expected the word `duplicate` in the error message. That detail was missing from the task description. I clarified the convention, the agent revised the message and the original checks passed. Both runs kept all 37 checks from the first stage green.

Five calls instead of seven looks promising until I remember one awkward detail. The recap alone cost eight calls. Even if the agent had written a perfect patch for free, the other run would still have finished one call ahead.

Even if someone had handed me the notes for free, writing and revising the patch took nine calls. With one run each, I can’t tell whether the recap changed how the agent worked or it just happened to pick different wording. I wouldn’t set aside four calls for every wording issue on the strength of this one.

## What if the notes get four chances to pay off?

Charging the entire cost of a recap to one task seemed a little harsh. So I went back to another experiment, this time simulating the water temperature of a lake. I had a working set of scripts and four more things to do with them.

All four agents kept the scripts and the history. One got straight to work. The other three tried different ways of reviewing the earlier work. All three independently spotted the same shortcut. One of the searches could have stopped after eight trials.

Did they run fewer simulations the next time around? The logs give a pretty clear answer. All four finished the original objectives, compared results year by year, split the existing data retrospectively and handled a synthetic change to the weather inputs. They all passed and **all four made exactly the same number of simulator calls.**

The shared setup took 16 model calls. I set those aside and started counting again at the split. The direct run took another 16. Including the recaps, even the cheapest of the other three took five more.

![The lake tasks took 16 model calls without a recap and 21, 25 and 25 with the three different recaps.](./assets/lake-calls.svg 'A went straight to work. The dashed line marks its 16 model calls. The last column shows how many more calls B, C and D made. Simulator use was identical.')

It’s easy to forget that the agent that skipped the review could still pull up a working script. Finding a shortcut only saves work if you were going to take the long way around again.

Every task was about the same familiar lake. I’d like to know how useful those scripts would be at a different lake. I didn’t test that here.

## What I’d measure next

PAST-Bench compares tasks with and without retained experience and finds the payoff varies by capability. I want a tougher comparison for the notes. The other agent gets to keep the full conversation. If it can find the answer by scrolling back two lines, what did I buy for eight calls?

I’d keep both agents on the coding project for a third and fourth task, repeat the runs and use the same checks for each pair. I’d keep a running total of requests from the split through acceptance. One study tried giving an agent extra attempts as an alternative to evolving its skills. I’d like to give the direct agent the same extra budget and let it spend that on tests or another patch.

The figures here are anonymized summaries of the initial and final acceptance records. They let me trace the difference between seven and seventeen. Repeating the experiment would also require the original tasks and tests. The bit I’m most curious about is what happens the third time the agent opens those notes. Is there a step it can actually skip?
