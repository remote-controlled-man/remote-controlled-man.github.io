---
date: 2026-11-25
title: Is a coding agent’s recap worth the extra calls?
summary: The first patch took five model calls to write. Why had I already spent thirteen by the time I got it?
sources:
  - title: PAST-Bench (arXiv v1)
    url: https://arxiv.org/abs/2608.04003v1
    date: 2026-08-04
  - title: Rethinking Self-Evolving Agent Skills (arXiv v1)
    url: https://arxiv.org/abs/2608.02636v1
    date: 2026-07-31
---

When a coding agent finishes a task, it already has the code, the tests, and the conversation where it worked through the problem. It can go back to all of that when the next task arrives. If I ask it to stop and write down the methods it could reuse, could the next task save enough model calls to pay for the recap?

This was one of my experiments on recursive self-improvement, or RSI. Here, learning meant turning past work into notes the agent could use on a later task. The underlying model stayed the same.

## Both runs picked up from the same point

The main case was a configuration-processing tool built in stages. The first stage was done. The next task added a validation rule and had to preserve the earlier behavior. I started both runs from the code and session history left by the first stage. Both had the same model and tools. Both could write tests, edit the code, and adapt the way they worked.

One run got the next task and started right away. The other spent eight model calls going back through the previous work and writing down reusable methods. I froze those notes before giving it the same next task. At that point, the notes could only draw on work the agent had already done. Both submissions went through the same acceptance checks.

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

The three failures are the part I wanted to look at again. The first patch already rejected the conflicting config and pointed to the conflict. Three checks were looking for the same word in the error message. The task description hadn’t made that exact wording a requirement. Both runs had also kept all 37 checks from the previous stage passing. Once the wording convention was clear, the revised patch passed the original checks.

“Five versus seven” works if I start counting when the agent starts writing code. By the time I got the first patch, though, the tally was 13 to 7. By the time both patches passed, it was 17 to 7.

Even if someone had handed me the notes for free, writing and revising the patch took nine calls. With one run each, I can’t tell whether the recap changed how the agent worked or it just happened to pick different wording. I wouldn’t set aside four calls for every wording issue on the strength of this one.

## A second comparison, on a lake simulation

Maybe I was asking too much of the notes after just one task. I looked at another experiment where the agents had several chances to reuse what they’d learned.

Four runs of a temperature simulation for the same lake all kept their earlier scripts and history. Each finished four more goals. From the split, the direct run used 16 calls. The other three used 21, 25 and 25, including their extra learning steps. They still hadn’t earned those calls back.

All four goals concerned one familiar lake. Some changes in conditions were synthetic. I can’t tell from these runs how much would carry over to a different lake, let alone another project.

## What I’d measure next

PAST-Bench compares tasks with and without retained experience and finds the payoff varies by capability. I want a tougher comparison for the notes. The other agent gets to keep the full conversation. If it can find the answer by scrolling back two lines, what did I buy for eight calls?

I’d keep both agents on the coding project for a third and fourth task, repeat the runs and use the same checks for each pair. I’d keep a running total of requests from the split through acceptance. One study tried giving an agent extra attempts as an alternative to evolving its skills. I’d like to give the direct agent the same extra budget and let it spend that on tests or another patch.

The figures here are anonymized summaries of the initial and final acceptance records. They let me trace the difference between seven and seventeen. Repeating the experiment would also require the original tasks and tests. The bit I’m most curious about is what happens the third time the agent opens those notes. Is there a step it can actually skip?
