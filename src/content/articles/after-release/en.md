---
date: 2026-12-31
related: [rua-rsi, skydive-cua-rua]
title: The robot had it dialed in. Then it let go.
summary: With the gripper on the knob, the power meter read 1.26 mW. Once the fingers opened, it read 0.0954 mW. For the next run, I’d like to see what happens if the robot grips the knob and never turns it.
sources:
  - title: 'Wei Xiao et al. · SAGE-PhyRUA: Physical Self-Improvement for Precision Manipulation and Force Control'
    url: https://arxiv.org/abs/2612.43622v1
    date: 2026-12-27
  - title:
      en: How an off-center grip can push the mount and deflect the beam (Figure 1)
      zh: 夹爪没对准时，支架和光束会怎么偏（图 1）
    url: https://arxiv.org/html/2612.43622v1#S1.F1
  - title:
      en: Power readings before and after release, and how the robot learned to let go (§5.3)
      zh: 松手前后的光功率，以及机械臂怎么调整松手的动作（第 5.3 节）
    url: https://arxiv.org/html/2612.43622v1#S5.SS3
  - title:
      en: When to try a different grip and what another attempt costs (§7)
      zh: 什么时候该换个抓法，再试一次的代价（第 7 节）
    url: https://arxiv.org/html/2612.43622v1#S7
---

You know that charging cable that only works if you bend the plug a little to the left? There’s the little lightning bolt in the corner of your phone.

Let go and it’s gone.

Say I buy a robot one day and ask it to fix the cable. Five minutes later it tells me it’s done. I walk over and there it is, still holding the plug at just the right angle.

I’d probably ask it to take its hand off first.

An experiment in a paper I read recently, SAGE-PhyRUA, reminded me of that cable.

The researchers put a robot arm to work on an optics bench. The job was to line up a beam of light with the end of a very thin optical fiber. Turn a little adjustment knob and the beam moves. A power meter tells you how you’re doing. The more light you get into the fiber, the higher the reading.

Sounds like a pretty good job for an agent.

Turn a little to the left. Reading went up? Keep going. Went down? Back up a bit. A few passes and you should have a pretty good idea where the peak is.

Here are two readings the researchers recorded in round 31.

![In round 31, optical power averaged 1.26 mW with the gripper holding the knob and 0.0954 mW after release.](./assets/round-31.svg 'Still holding on the left, fingers open on the right. Both bars use the same scale for the mean optical power in round 31.')

The reading dropped about 92% when the robot let go.

My first thought was that one of the fingers must have nudged the knob back as it opened.

There’s a trickier possibility. This could happen even if the knob never turned back at all.

## The hand that’s still there

On this setup, a shift of less than a micrometer can affect the alignment.

The robot had already moved equipment around and installed screws with an ordinary two-finger gripper. Now it had to turn this little knob with the same pair of fingers.

If the grip is slightly off center, one finger touches the knob first. As the fingers close, that one can give the whole mount a little shove sideways.

The beam moves.

And with a bit of luck, it moves in a direction that sends more light into the fiber.

The meter is working perfectly. More light really is getting through. The robot really has found a spot where the reading is high. Keeping it there might just require the robot to spend the rest of the afternoon leaning on the mount.

If I’d written the first version of the code, I’d probably have logged the angle and the power reading at every step. Find the row with the highest power, turn the arm back to that angle, done.

I’d even have taken a few samples at each stop and averaged them, just in case one stray high reading threw off the search.

I could have taken a hundred samples. As long as the gripper kept pushing on the mount, every single one could have been high.

Give me a few days with those logs and I could probably get the robot to turn more precisely and find the peak a little faster. I’d have a robot that was very, very good at finding the wrong spot.

## First, grip the knob without turning it

How much can the robot change the reading just by closing its fingers?

If I had an afternoon with this setup, I’d start with a pretty boring experiment.

Bring the arm up to the knob. Read the meter. Close the fingers, wait a bit and read it again. Open the fingers without turning the knob, back away and take one more reading.

Move the grip over a little and repeat.

Suppose I got these two runs. I made up the numbers.

![With no turn in either trial, the first grip gives 1.0, 1.8 and 1.0 mW. The second gives 1.0, 1.02 and 1.0 mW.](./assets/grip-only.svg 'Two hypothetical trials, one per row. From left to right, power in milliwatts before contact, while holding the knob still and after release.')

I’d go with the second grip when it came time to turn the knob. At least in these examples, closing the fingers that way barely moves the reading. I’d have a better chance of telling what the turn itself did.

I’d still have to try it. A nice light grip might just slip as soon as I tried to turn.

And if the reading kept failing to come back to the original 1.0 mW after release, I’d probably stop and take a look at the mount. Every attempt might be undoing some of the work I’d just done.

That’s the one number I kept wanting as I read about round 31.

We’ve got 1.26 mW with the fingers closed and 0.0954 mW once they opened. What did the meter say **before the arm got there**?

If it started at 0.01 mW, that’s a pretty good afternoon’s work. If it started at 0.5 mW, I’d rather the robot had left it alone.

Those two readings tell me the impressive number didn’t last. I need to go back one more step to tell whether the robot got anywhere.

## Why not let go after every turn?

That would tell me how much light I’d kept after each adjustment.

Then I’d have to grab the knob again.

Say I’ve finally found a good place to put those two fingers. Once I open them, there’s no guarantee they’ll land in exactly the same spot next time. Now I’ve got another variable to account for on every turn.

I like the compromise the researchers ended up with.

The arm can make several small turns in one grip, pausing between them to let the meter take samples. Once it finds a promising spot, it keeps hold of the knob while easing the pressure on the mount. Then it opens its fingers and takes a fresh set of readings.

![The knob stays at the same angle as the gripper eases sideways pressure and then opens. Below, the spot drifts away from the center of the fiber core.](./assets/unloading.svg 'The arrows show the sideways push easing before the fingers open. In this illustration, the light spot drifts away from the center of the fiber core (green circle) even though the knob stays at the same angle.')

While the robot is holding on, the meter helps it decide which way to turn next. Once it lets go, the meter tells it how well the whole attempt went.

Same instrument, two different questions.

In round 41, the robot got 3.423 mW after release, with no intervention recorded that round. For comparison, the manual reference was about 3.5 mW.

I wouldn’t count on getting that every time. Of the 18 rounds from 34 through 51, 17 produced a final reading and eight passed the researchers’ review. The goals changed between rounds, so I wouldn’t take eight out of 18 as the success rate for any one fixed task.

I’d love to go through the logs of the ones that didn’t pass. If the reading keeps climbing beautifully and collapsing on release, how many times does the agent try again before it decides to change its grip?

## I’m used to changing my mind when I write code

This happens a lot when I work on this site with Codex.

We try a version. Looks pretty good. We try one more. Actually, I liked the last one better.

Fine, go back.

As long as I’ve kept the previous version, it takes a few seconds to get it back. That’s half the reason I’m happy to ask Codex to try a few more ideas. If we mess it up, we can always undo it.

Now take the robot arm.

Suppose it’s got the power up to 3.2 mW and the reading is holding steady with the fingers off the knob. Looking at the last few runs, the agent thinks a tiny turn to the right might get it to 3.4 mW.

Do I let it try?

I used to think, sure, what’s the harm? If it gets worse, turn it back.

The arm could remember the angle, the position of the fingers, the force they applied and the reading on the meter. The moment it takes hold again, though, I might have lost that 3.2 mW for good.

On my computer I can save a copy of the whole project before I start messing around.

I could really use a `git checkout` for the optics bench.

If the next experiment only needs 3 mW, I’d probably call it a day. The extra bit of light would do me no good, and I could spend quite a while getting the alignment back.

If I came in today to find out how much light we could possibly get through this setup, by all means, give it another go.

Same arm, same reading, even the same next move available. I’d give it opposite advice depending on what I came in to do.

---

There’s one more test I’d like to give the robot.

Get everything lined up ahead of time. Wait until the meter is sitting happily at 3.2 mW. Then call the robot over and ask it to get the power above 3 mW.

Lay out all the tools. Give it every trick it’s picked up over dozens of rounds of turning that knob.

I’d like to see it come over, take a few readings, check that they’re steady and tell me I can go ahead with my experiment.

**Ideally, without ever touching the knob.**
