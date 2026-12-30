---
date: 2026-12-30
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

In my last experiment, a coding agent wrote up some notes, then tackled a new validation rule for a little config tool. Its first patch passed 65 of 68 checks. The other three were all looking for the same word in an error message. The task never mentioned it.

What should the agent write down for next time?

“Use this wording for config conflicts in this project.” Sure. Keep the word.

“Ask me how to phrase the error every time you change a validation rule.” That might get the tests to pass, too. If I had to answer that question every time I added a flag, I’d delete the rule by Friday.

Here’s the one I’d keep.

> Before you change an error message, check whether any tests or scripts depend on the wording.

All three rules might get full marks on the original task. Try a different tool, one where nobody cares how the error reads, and I know which one I’d rather live with.

Give the agent five more rounds of work, then show it the same failure. **Would it pick a better rule than it did on day one?**

## Leave the first agent in charge of the notes

Last time I was trying to settle a different question. I had two agents working from the same code and conversation history, both using the same model. One spent eight extra model calls writing up what it had learned. Could it earn those calls back on the next task?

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

If I ran my experiment again, I’d save the agent I started with and call it A0. Over five rounds of work I’d let it change its workflow, its tools and even the way it reviews its own work. I’d keep the model fixed and save the version at the end as A5.

First I’d pick a project neither of them has seen. Say it has an agent that keeps botching changes to command-line tools. Call that agent B. I want to see whether the editors can pick a useful rule outside the project they practiced on.

I’d make three copies of B. Leave one alone and give the others to A0 and A5, one apiece. Both editors get the same code, the same transcripts of B’s failures, the same external permissions and the same budget for reading and editing. A5 gets to keep the tools and routines it built along the way. Either editor can hand back an empty diff.

**The three copies of B take the test.** I’d bring out the new tasks only once the edits were in and run each copy several times. I want the untouched copy in there just in case both editors make B worse.

Remember the rule about asking me every time? If I dutifully answer each question, that rule might get a perfect score. So I’d also count how often B interrupts me and check which questions it could have answered by reading the tests. I’d rerun the old tasks to see what broke. I’d also keep two costs separate. What did the edit cost up front? What does it cost each time I use it?

Then I’d give A0 another shot at a fresh copy of B, with the same budget and one extra thing to read. The raw transcripts from the five rounds that produced A5.

![Four copies of B take the same new tests. One stays unchanged. A0 edits one, A5 edits another, and A0 gets five rounds of logs to edit the last one. The results are unknown.](./assets/editors.svg 'An experiment I haven’t run yet. A0 still does the editing in the bottom row. All it gets from A5 is the history.')

If A0 catches up, I’d want to know what it found in those logs. If A5 still wins consistently, I’d start taking away its new tools and routines one at a time to see which ones mattered.

All that would tell me how well they can fix somebody else’s agent. To get back to the title, I’d replace B with identical copies of A5. Give one to the day-one agent. Let A5 carry on working on the other. Then see how the two copies fare on fresh tasks.

I haven’t run these comparisons. In the original config experiment I only ran each condition once. I can’t even tell how many of the extra calls came down to the agent happening to take a detour that day.

## The diff I’d love to open

When I first started using coding agents, every time something went wrong I added a line to the instructions. Eventually it took several screens just to tell the agent how to work.

Some of those rules date back to a version of the code that might not even exist anymore. Others make perfect sense on their own. Put them together and I get three questions about a two-line change.

If I hand over the upkeep of that file, the diff I’d be happiest to open one morning might be the one deleting dozens of lines I’d written very carefully.

I’d like the agent to pull up the last few months of runs and show me which rules the tools already take care of, which ones only ever came up on one old project, and which one kept making it stop to ask me questions it could have answered itself.

Then I’d want to see the results of running the very tasks that made me write those rules in the first place, this time with the rules gone.

All still green.

**Two earlier posts**

- <a href="/blog/agent-rsi/" target="_blank" rel="noopener">Is a coding agent’s recap worth the extra calls? ↗</a>
- <a href="/blog/rua-rsi/" target="_blank" rel="noopener">Let the robot run through it in its head first ↗</a>
