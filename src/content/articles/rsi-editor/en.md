---
date: 2026-12-30
related: [agent-rsi, rua-rsi]
title: Does a smarter agent get better at improving itself?
summary: Three tests were waiting for the same word in an error message. What should my agent write down for next time?
sources:
  - title:
      en: Recursive self-improvement of AI research agents · AIDE²
      zh: AIDE² · AI 研究 Agent 的递归自我改进
    url: https://arxiv.org/abs/2609.26457
  - title:
      en: AIDE² · The ignition test, section 3.6 and Figure 7
      zh: AIDE² · Ignition Test 实验设计与结果（第 3.6 节、图 7）
    url: https://arxiv.org/html/2609.26457#S3.SS6
  - title:
      en: 'Waiting for Gödel: Do Self-Improving Agents Improve at Improving?'
      zh: Waiting for Gödel · 如何比较两个版本改进 Agent 的能力
    url: https://arxiv.org/abs/2612.06167
---

Two parameters used the same key. The tool rejected the configuration and told me which two. My coding agent’s first patch got all of that right and still failed three of the 68 checks. All three wanted the word `duplicate` in the error message. The task never mentioned it.

What should the agent write down for next time?

“Use the word `duplicate` for duplicate keys in this project.” Sure. That’ll get it through those three checks.

“Always ask me how to phrase a validation error.” That might work too. I’d give that rule a week before I got sick of answering the same question every time we added a parameter.

Here’s the line I’d keep.

> Before you change an error message, check whether any tests or scripts depend on the wording.

All three rules might get full marks on the original task. Try a different tool, one where nobody cares how the error reads, and I know which one I’d rather live with.

Give the agent five more rounds of work, then show it the same failure. **Would it pick a better rule than it did on day one?**

## Leave the first agent in charge of the notes

Last time I was trying to settle a different question. I had two agents working from the same code and conversation history, both using the same model. One spent eight extra model calls reviewing its work and saving what it could reuse. Could it earn those calls back on the next task?

![The direct run took 7 calls. The other run spent 8 on notes and 5 on a patch that passed 65 checks. Four more calls brought it to 68, the same as the direct run.](./assets/calls.svg 'By the first submission the second agent had spent 13 calls and still had three failing checks. Each square is a call. Blue is the recap, green the first patch and orange the revision.')

It didn’t this time. But say it went on to save a few calls on each of the next ten tasks. I’d still have no idea whether it had got any better at writing the notes.

Imagine I save a copy of my day-one agent and put it in charge of the project’s `AGENTS.md`. Every night it gets the day’s transcripts and decides what to put in the file. Every morning a fresh session reads the file before getting to work.

On Monday night it spots a few test runs that never got off the ground and adds the command to install dependencies. On Tuesday it catches someone editing a generated file and adds the path to the source.

A month in, the agents reading those notes might be making far fewer mistakes. The one writing them is still the copy I saved on day one.

I could even ask it to draft ten versions a night, test them all and keep a new one only when it beats yesterday’s. I might get a lovely rising pass rate that way. What would that curve tell me about the writer?

That’s the question that got me reading about recursive self-improvement (RSI). If I put the improved agent in charge of the next round of changes, can it do a better job than the one I started with?

## Give them the same code to fix

Comparing how much progress they made on day one and day eight seems a little unfair to day eight. Fixing one obvious bug might have been worth a few points at the start. By the end of the week, all the easy fixes could be gone.

In September the authors of AIDE² described an AI research agent that rewrote its own code. The system accepted seven changes in eight days, including changes to how it searched for solutions and how it saved and compressed context. Some of the gains carried over to tasks that played no part in picking the changes.

Toward the end of the paper there’s an experiment called the _ignition test_. The researchers made two copies of one of the improved versions, AIDE 47. They let AIDE 47 keep working on one copy. They brought back the original, human-designed agent to work on the other. Same job, different researcher.

![Both groups start with AIDE 47. AIDE 47 drives changes in one group, the original human-designed agent in the other. Each group runs three seeds for 50 steps apiece.](./assets/ignition.svg 'Both groups ran all 50 steps and finished with similar mean scores. The original agent finished slightly ahead. “Human” refers to the agent designed by people. Setup from section 3.6 of AIDE².')

In Figure 7 of the paper, the group led by AIDE 47 got close to its own final score around step 20. The other group got close to its own around step 40. Those are two different finish lines. With only three seeds per group and quite a spread in the results, I wouldn’t divide 40 by 20 and call it twice as fast.

In December, _Waiting for Gödel_ tried a whole range of targets. The authors took agents at different stages of development and had the original and a later version try editing each one. Across five models and three benchmarks, self-modification improved scores on validation tasks. When the later agents took a turn as editors, though, their changes didn’t consistently beat the originals’ edits.

One result reminded me of those eight calls. The later agents tended to generate fewer tokens per edit. I’d still want to see how much they read and which tools they called before I tried to put a price on the savings.

## Who takes the test?

I’d like to try an experiment with rules like the ones at the top of this post. I’d save a copy of the agent that writes the rules on day one and call it **A0**. I’d give it five rounds of work, letting it change its tools, its workflow and the way it reviews its own work. I’d keep the underlying model fixed. The version I save after round five is **A5**.

Now I need a project neither version has seen. Picture a coding agent called **B** that works on command-line tools and keeps breaking error messages. I’d give both editors the same code and the same records of B’s failures. What rules would they leave for B?

I’d start with four identical copies of B.

1. **Leave one alone.** Both editors could make things worse. I’d like to be able to tell.
2. **Give one to A0.** What can the day-one editor figure out from B’s mistakes?
3. **Give one to A5.** It gets to use the tools and routines it built over those five rounds.
4. **Give A0 a fresh copy and the logs from all five rounds.** If reading the logs is enough to catch up, I’d be wary of giving all the credit to the new workflow.

Each editor gets the same external permissions and the same budget for reading and making changes. An empty diff is fine. I’d keep the new tasks under wraps until the edits were in. **The four copies of B do all the work on those tasks.**

![Four copies of B take the same new tests. One stays unchanged. A0 edits one, A5 edits another, and A0 gets five rounds of logs to edit the last one. The results are unknown.](./assets/editors.svg 'My proposed experiment. The bottom two rows compare the editor that built new tools and routines with the original editor reading the logs of those same five rounds.')

Take a task that calls for a new parameter and leaves the wording of the error up to B. The copy that asks me every time could get a perfect score if I oblige. So I’d run each copy several times on the same new tasks and count the interruptions too. How many questions could B have answered by reading the tests? I’d rerun the old tasks to see what broke and keep the cost of the edit separate from the cost of using it each time.

If A5 consistently produces a better B, I’d start taking away its new tools and routines one at a time to see which ones mattered. That still only tells me how good it is at fixing somebody else’s agent.

To get back to the title, I’d replace B with A5 itself. I’d hand one copy of A5 to the day-one editor and let A5 keep working on an identical copy. Then I’d try both on fresh tasks alongside the untouched A5. Can the fifth-round agent improve itself any further? How far would the day-one editor get with the same opportunity?

I haven’t run these comparisons. In the original config experiment I only ran each condition once. I can’t even tell how many of the extra calls came down to the agent happening to take a detour that day.

## The diff I’d love to open

When I first started using coding agents, every time something went wrong I added a line to the instructions. Eventually it took several screens just to tell the agent how to work.

Some of those rules date back to a version of the code that might not even exist anymore. Others make perfect sense on their own. Put them together and I get three questions about a two-line change.

If I hand over the upkeep of that file, the diff I’d be happiest to open one morning might be the one deleting dozens of lines I’d written very carefully.

I’d like the agent to pull up the last few months of runs and show me which rules the tools already take care of, which ones only ever came up on one old project, and which one kept making it stop to ask me questions it could have answered itself.

Then I’d want to see the results of running the very tasks that made me write those rules in the first place, this time with the rules gone.

All still green.
