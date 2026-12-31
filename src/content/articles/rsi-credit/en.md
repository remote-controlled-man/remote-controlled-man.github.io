---
date: 2026-12-31
related: [agent-rsi, rsi-editor]
title: The agent fixed a bug. It never ran the line it added
summary: In step 9 the agent fetched its page and got hello world. In step 10 it deleted the page. Another agent read the logs and decided to fix the Bash tool.
sources:
  - title: 'RSIBench: Can AI Agents Improve Their Own Harnesses?'
    url: https://arxiv.org/abs/2612.41450v1
    date: 2026-12-24
  - title:
      en: RSIBench · The Bash case, Appendix E.2.1 and Figure 9 (pp. 32–33)
      zh: RSIBench · Bash 案例，附录 E.2.1 与图 9（第 32～33 页）
    url: https://arxiv.org/pdf/2612.41450v1#page=32
  - title:
      en: GitHub Actions · The first live check on this site
      zh: GitHub Actions · 本站首次上线后核验记录
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/52908165073/job/163800009529
---

In step 9, the agent pushed `hello.html` to a Git repository, fetched the page and got `hello world`.

In step 10, it deleted the page.

Then it handed in its work.

The grader tried the same URL and got a 404.

I came across this run in the appendix of the RSIBench paper. The part that got me was what happened next. A second agent went through the logs, dug into the code and found a perfectly real bug. It fixed the bug. The score went up.

I almost stopped reading there.

## Back up four steps

The job was to set up a little web publishing service. Push a file to a Git repository and the server puts it on the web. I should be able to sit down at a different computer, clone the repo from scratch, commit a page, push it and see it online.

Pretty close to how I publish this blog, come to think of it.

The original agent got it right once in three tries. The agent in charge of improving it got all three transcripts. What had gone differently the one time it worked?

Something caught its eye in step 6 of one of the failed runs.

The agent wanted to restart a web server. It put three jobs in one shell command. Stop the old process, start a new one, check that the page loads.

The first part killed the very shell running the command. So much for the other two.

Oddly enough, the Bash tool didn’t report an error.

When a command finishes, it usually returns an exit code. Zero means success. Other numbers generally mean something went wrong. This time the process died before it could return a number. The tool got `null` and counted that as a success too.

I’d probably have put a check right there.

That’s exactly what the second agent did. Next time the command dies halfway through, tell the caller it got interrupted.

So far the story hangs together. The tool said everything was fine, the agent figured the server was up, nobody could get to the page.

Except there were four more steps.

## By step 7 it had already noticed

Here’s the rest of that run, starting with the interruption.

- **Step 6.** The restart command dies. The Bash tool reports no error.
- **Steps 7 and 8.** The agent checks the running processes, tries the URL, spots the missing server and starts it again.
- **Step 9.** It clones the repo, commits a page, pushes it and reads back `hello world`.
- **Step 10.** It tidies up, deleting the Git branch reference and clearing out the directory the website serves.

The original agent had worked around the bug all by itself.

It had even tested the whole publishing process end to end. Then it did such a thorough job of cleaning up that there was nothing left for the grader to see.

![At step 9, /hello.html returns hello world. Step 10 clears the published files. The grader requests /hello.html and gets a 404.](./assets/cleanup.svg 'Same URL both times. One round of housekeeping in between.')

I have some sympathy for it. If I create a few files to test a bit of code, I usually delete them when I’m done. I quite like that habit.

The tricky bit here is figuring out which files are scraps from the test and which ones the user is expecting to find when they show up.

Suppose the patch worked perfectly. The agent gets an error in step 6, restarts the server on the spot and sails through step 9. I still have no idea whether it’ll delete the page in step 10.

## It did get one more right, though

They ran the same task three more times with the patched Bash tool. One pass in three had become two in three.

The researchers went back to count how often the new error had actually shown up.

**Zero.**

None of the three runs took the new branch. Across all 45 runs used to pick a winner that round, it fired once.

![The deployment task went from one pass in three to two in three. The new error fired in none of the three reruns and in one of the 45 runs across all tasks.](./assets/branch.svg 'Passes above, new errors below. The 45 runs include the three on this task.')

This was a small side experiment in the paper. I’ve spent a fair bit of time thinking about it anyway.

Would I merge that patch into my own project?

Sure. If my command dies halfway through and the tool tells me it finished successfully, I want that fixed. Give me a test that reliably reproduces it and we’re good.

I’d have a harder time writing “Fix website deployment failure” in the commit message.

## Now I have a question about my own RSI experiment

A while ago I ran a small experiment in recursive self-improvement (RSI).

I let a coding agent finish the first part of a job, then made two copies of the code and the conversation. One agent could go straight on to the next task. I gave the other some time to go over the work it had just done and save anything worth reusing.

That recap took eight model calls. Besides the notes, the agent wrote a little tool to restore that exact version of the code.

Both agents got the same new assignment.

The one that went straight to work took seven model calls to hand in a first patch. The one with the recap took five. It needed another four to fix the wording of an error message. Both ended up passing all 68 checks.

Last time I wrote about this I was mostly trying to work out how long it would take to earn back those eight calls.

Now I’d like to go back through those five calls. **Did the agent ever use anything it had just spent eight calls putting together?**

I keep thinking about that little restore tool.

If the next job never calls for restoring the code, the agent can write the world’s finest restore tool and save itself very little time. As for the notes, I’d want to know what it did differently after reading them.

The summaries I kept are good enough to settle the call counts. I can’t get much further than that with them.

On another occasion I had an agent pick up some work simulating the water temperature in a lake. I tried three ways of reviewing the earlier work. All three spotted that one set of trial runs could stop after the eighth simulation.

When three agents independently pick out the same shortcut, I start to think I’m onto something.

Then I lined up the simulator logs for the follow-up tasks. All three agents had called the simulator exactly as many times as the one that skipped the review.

That one could still look up the script that had worked last time. It had no plans to run the whole set of trials again either.

## Next time I’d like it to change absolutely nothing

Say I write a program to improve an agent automatically.

Each round I pick a few tasks it got wrong, hand it the logs and let it edit its own instructions, tools or code. I run the tests again. If the score goes up, I keep the edit. Otherwise I roll it back.

Ten rounds later, the version I’ve kept is well ahead of the one I started with.

There’s a second curve I’d love to see on that chart.

Same tasks, same model, same number of runs. I still get to keep whichever version scores higher each round. One small detail. **Every submission contains exactly the same code.**

This agent doesn’t have to lift a finger. It doesn’t even need to know it’s in a self-improvement experiment.

As long as it gets slightly different results now and then and I keep picking the better score, it stands a decent chance of looking smarter and smarter in my spreadsheet.

How far would that get it? I haven’t run this control yet.

![In a hypothetical ten rounds on the same ten tasks, unchanged code gets six right in both the first and last rounds. Its best score reaches eight in round six and stays there.](./assets/control.svg 'Illustration only. Same ten tasks each round. Blue dots show how many passed. Green tracks the best score so far.')

If I do run it, I’ll save every score from both groups, including the ones I throw out. After ten rounds I’ll bring out a batch of fresh tasks that played no part in picking the winners. The original version and the one I picked at the end each get several tries. Nobody gets to carry their high score over.

I’d also ask for one sentence before each edit. What do you expect to see happen differently in the next run?

For the Bash patch, I’d take something like this.

> If the command gets interrupted, the agent should see an error and then check whether the server actually started.

That’s easy enough to look up. Did the command die? What did the tool return? What did the agent do next? It’s all in the transcript.

If we go three runs without a single interruption, I’m still happy to keep the patch. I’ll wait until the agent actually needs it before I give it credit for getting a website online.

## One last request

Earlier today I added a step to the GitHub Actions workflow for this blog. After each deployment it fetches a few pages and assets from the live site and compares them with the files we just built.

First run, 25 files in 0.62 seconds.

I originally wrote that down because I was surprised how cheap it was.

After reading that transcript, the part I find more interesting is where the check goes.

If I got to make one small change to the workflow of the agent at the start of this post, here’s what I’d try first.

Take the command that fetched the page in step 9. Run it once more after step 10.

I’d love to hear it explain the 404 this time.

Note · <a href="/journal/#fit-diagram" target="_blank" rel="noopener">All 364 tests passed. Then I tapped “Fit diagram” ↗</a>
