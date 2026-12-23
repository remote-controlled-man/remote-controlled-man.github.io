---
date: 2026-11-25
title: Is a coding agent’s recap worth the extra calls?
summary: I tried having a coding agent write down what worked and counted the calls it took to finish the next task.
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

## Two fewer calls to a first patch, ten more to finish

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

If I’d stopped at the first submission and written down “five versus seven,” the recap would have looked like a saving. The acceptance results tell me where that difference came from. The patch arrived in fewer calls and still needed a revision. Even without the eight calls for the recap, reaching the same acceptance result took five plus four calls on this run. Some of that work followed a clarification. I wouldn’t budget four calls for every wording problem on the strength of this one.

## A second comparison, on a lake simulation

I also tried a temperature simulation for one familiar lake. All four runs kept the scripts and history from earlier work and finished all four of their follow-up goals. After the split, the run that started straight away used 16 model calls. The three variants with an extra learning step used 21, 25, and 25, counting learning. These were tasks in the same lake simulation family, including a synthetic change in conditions. I’d treat it as a second observation.

```chart
title: Lake simulation · model calls after the split
values:
  Direct: 16
  Learning run A: 21
  Learning run B: 25
  Learning run C: 25
caption: All four runs finished four goals. A, B and C follow the order above and include each run’s extra learning steps.
```

The coding comparison covers one follow-up with one run per group. The lake comparison has several follow-ups that are closely related. I can account for what happened in those windows. To learn how long the notes stay useful, I’d need to repeat the comparison on more tasks and in more than one project.

## What I’d measure next

PAST-Bench compares matched runs with retained experience turned on and off and finds that the gains vary by capability. Both of my runs kept their existing history. I wanted to know how much there was to gain from writing up a method when the agent could already look back at the work.

I’d keep that full-history baseline and carry both runs through a third and fourth task. At each step I’d record which part of the notes actually got used, what passed at delivery, and how many requests had accumulated. If I give the recap run extra budget, I can give the direct run the same budget to spend on a check or another attempt. Another study compared evolved skills with extra attempts and got different results across tasks. I’d like to make the same accounting choice explicit in these runs.

The figures here are anonymized summaries of the initial and final acceptance records. They let me trace the difference between seven and seventeen. Repeating the experiment would also require the original tasks and tests. The bit I’m most curious about is what happens the third time the agent opens those notes. Is there a step it can actually skip?
