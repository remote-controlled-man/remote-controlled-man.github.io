---
date: 2026-12-30
title: Let the robot run through it in its head first
summary: A robot arm has had time to practice sorting six blocks. Just before it gets a turn at the real table, someone moves all six. What did it get out of practice?
sources:
  - title:
      en: RUA-RSI · Rehearsal and the handoff to the live agent, §§3.4–3.5
      zh: RUA-RSI · 如何排练，再把经验交给真机（第 3.4–3.5 节）
    url: https://arxiv.org/html/2612.43061v1#S3.SS4
  - title:
      en: Franka arm · Trial setup, cube sorting and the foam die, Appendix I
      zh: Franka 机械臂 · 试验流程、积木分类和泡沫骰子（附录 I）
    url: https://arxiv.org/html/2612.43061v1#A9
  - title:
      en: Successes and time on the real arm, Table A7
      zh: 真机成功次数和执行用时（表 A7）
    url: https://arxiv.org/html/2612.43061v1#A9.T7
  - title:
      en: Cost of rehearsal and limits of the simulation, §5
      zh: 排练成本与模拟环境的局限（第 5 节）
    url: https://arxiv.org/html/2612.43061v1#S5
---

Six blocks on a table, two red, two yellow, two green. Three bowls next to them. Give a robot arm a job. Sort the blocks into the bowls by color.

Show it a few photos of the table and give it some time to prepare. It can build a simulation from the photos and try a few pickups. Which way should it come in? How wide should it open the gripper? Once it’s holding a block, how does it get past the rim of the nearest bowl?

When it’s had enough practice, move all six blocks.

Okay, go.

I stopped at that detail when I was reading the RUA-RSI paper. The bowls stayed put, but someone randomized the positions of the blocks before every trial. So much for all those coordinates the agent had taken the trouble to measure.

![The same three bowls appear on both tables. All six blocks have moved. A dashed outline marks the red block’s old position on the right.](./assets/rearranged.svg 'One possible shuffle. Reach for the red block on the right using the coordinates from the left and the gripper closes on air.')

What, exactly, had it been practicing?

## I gave a coding agent some extra time once

A while back I ran a little experiment on recursive self-improvement, or RSI. The idea sounded reasonable enough to me.

A coding agent has just finished a change. It’s taken a few wrong turns, figured things out and finally got the tests to pass. While all of that is still in context, why not have it write down what worked? Maybe it’ll save itself a few detours on the next change.

I took a programming task with several stages and made two copies of the code and conversation at the end of stage one. One agent went straight to work on the next stage. The other wrote a recap first.

The first agent passed every test in 7 model calls. The other spent 8 calls on the recap, 5 on its first attempt and another 4 dealing with feedback from the tests. That came to 17.

At the time I was mostly interested in how many tasks it would take to earn back those 8 calls.

After reading RUA-RSI, I wanted to go back and see what the agent had actually done with them.

Both agents already had the code and the full conversation. If a familiar problem came up, the first agent could scroll back and look it up too. How much could the second one learn by going over the same material ahead of time?

The robot arm gets to do something a little different.

## Some things you have to try

Suppose there’s a foam die on the table. It’s too wide for the gripper to pick up, and you want the arm to roll it over.

I’d probably give it a shove from the side. Looking at a photo, I couldn’t tell you whether it would tip over or just slide a few inches across the table.

There’s a task like this in the appendix. The agent tried the sideways push in its simulation. The die slid. Pressing down on the top face near one edge got it to roll.

![On the left a sideways push leaves one pip facing up. On the right the die rolls onto another face, bringing four pips to the top.](./assets/slide-roll.svg 'The die moved in both cases. The pips are illustrative. They give you a way to tell at a glance which move actually turned it over.')

Now there’s something I’d write down.

Going in, the agent had a few photos, the instructions and whatever it already knew about how things move. Now it had also seen one way its first idea could fail.

Of course, the friction of the simulated tabletop was a guess. The real foam might give a little more or less under pressure. The very same move could still fail on the real table.

If I were leaving a note for the next agent, I’d write something like this.

> Press down near the edge of the top face. Check how many pips are showing on top afterward. If the die just slid, move the contact point before you try again. Don’t keep pushing in the same direction.

The second half is the bit I’d most want to keep.

The agent already knows it’s supposed to turn the die over. What I want it to know is how to tell whether that last move worked, and what else it could try if it didn’t.

## How close to the real thing does the simulation have to be?

When I used to think about robot simulation, I’d start making a mental list of all the things I’d want to get right. The shape and weight of each object, the friction, the camera position. As close as I could get them.

For practice, though, I’d deliberately get a few things wrong.

Take those six blocks again.

Say I’ve written a program that sorts all six. I’d move two of them right up against each other and run it again. Then I’d put one next to a bowl and see if the gripper clips the rim on the way down.

For good measure, I might wait until the gripper was almost there and nudge the block a few centimeters to one side.

None of that happened in the original photos. But it’s a good way to find out what assumptions I’ve quietly written into my program.

Maybe it takes one picture at the start, works out where all six blocks are and goes down the list. That works beautifully in the simulation. On the real table the gripper bumps the second block as it picks up the first. By the time it comes back for number two, there’s nothing there.

What I’d like the agent to take away from practice is a habit of looking at the table again before it reaches for the next block.

The RUA-RSI team tried something along those lines. They shifted objects in the simulated scene, even moving the target as the gripper approached, to see where the procedure first broke down. The agent on the real robot got a set of steps, checks and ways to recover when something went wrong.

There’s another detail I liked. When it’s time to use the real arm, they start a fresh agent session.

That agent can’t scroll back through all the trial and error that went into rehearsal. It has the instructions and the procedures it’s been handed, and it can take a fresh look at the table.

That’s a pretty good test of the notes.

## Would I bother if I only needed it once?

I went right back to doing the math when I got to the results.

On the block sorting task, the agent figuring things out on the real arm succeeded twice in five tries. The one that had rehearsed got all five.

Then I looked at the average time per attempt. 8.7 minutes versus 8.3.

A whole 24 seconds.

![Without rehearsal, the arm succeeded in two of five attempts and averaged 8.7 minutes. With rehearsal it succeeded in five of five and averaged 8.3 minutes.](./assets/live-trials.svg 'Top row, straight to the arm. Bottom row, after rehearsal. The times cover only the average run on the real arm. All five attempts in the bottom row shared one set of preparations.')

Both clocks started at the live stage. Building the simulation, trying things out and choosing a procedure all took time too. Across the study, the authors put rehearsal at about eight minutes per scene and roughly four times the cost of running the live agent. They don’t give that particular estimate for sorting blocks.

If I just wanted the arm to clear my desk once, I’d have a hard time justifying the wait on the strength of those 24 seconds.

It gets more interesting if the arm has the same job tomorrow and the day after, with the blocks in different places each time. In the paper, the researchers did the prep work once for each block task and used the selected procedure for all five trials.

There’s also something I barely thought about in my coding experiment.

If a test fails, the agent can edit the code and run it again. If the arm knocks a block under the table, somebody might have to get down on the floor, fish it out and set everything up for another go.

If a robot called me over every few minutes to give it a hand, I’d soon be tempted to put the blocks away myself.

The next time I watch a demo of a robot working through a series of tasks, I’ll be curious about the bits where someone walks over to stand something back up. Did those make the cut? Over a whole afternoon, how long did the arm work on its own, and how often did someone have to come over and help?

## Back to my RSI experiment

If I ran the coding experiment again, I’d add a third group.

I’d keep the original two and give the third agent the same 8 calls I spent on the recap. This time I’d ask it to try to break the code it just wrote.

Say it’s just added validation for a configuration option. Try loading a config file from an older release. Put the old and new names in the same file and give them conflicting values. Read the file in, save it again and see if anything quietly changed.

If it finds a bug, leave behind a test that reproduces it. If it discovers it has no idea which name should win when both are present, write that down too. Next time it can ask a little earlier.

Then I’d give all three groups the same follow-up task and see if any of those tests came in handy.

I’d add one restriction. The third agent can’t see the next task while it’s trying to break things. It’d be awfully easy to give it a head start on the assignment and count that as learning.

Would it save any calls? I have no idea. It might spend all 8 finding edge cases that never come up again.

Still, given a choice between another page of lessons learned and a test, I’d love to see it hand me a test that says something like this.

**This worked fine yesterday. I changed one input and it broke.**

If that test catches something on the next change that would’ve taken me half a day to track down, I’m happy to spend the 8 calls.

My earlier experiment · <a href="/blog/agent-rsi/" target="_blank" rel="noopener">Is a coding agent’s recap worth the extra calls? ↗</a>
