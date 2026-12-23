---
date: 2026-12-15
title: From Skydive to Robot Use, how late is too late?
summary: A flash on my film shelf, a voice command and a moving parcel. How long can an agent trust what it just saw?
sources:
  - title: OpenAI — Computer-Using Agent
    url: https://openai.com/index/computer-using-agent/
    date: 2025-01-23
  - title: OpenAI — Meet Skydive
    url: https://openai.com/index/meet-skydive/
    date: 2026-12-14
  - title: PyRUA-Coder 1.0 (arXiv v1)
    url: https://arxiv.org/abs/2612.17172v1
    date: 2026-12-10
  - title: RUABench (arXiv v1)
    url: https://arxiv.org/abs/2612.25287v1
    date: 2026-12-15
---

I had an annoying little bug on the Life page of this site. Click the cover of _Interstellar_ and the projector is supposed to light up before you see my note on the film. What actually happened was that the note flashed up, the shelf came back, and _then_ the projector started.

Suppose I’d asked an agent to “open _Interstellar_ and check that the note displays correctly.” It could have said yes, sent me a perfectly good screenshot and been right.

I’d left something out of the test. **Before and after the fix, the same two screenshots would have passed.** A shelf at the start, a film note at the end.

![The expected sequence goes from the shelf to the projector to the review. In the faulty sequence the review briefly appears before the shelf returns.](./assets/frames.svg 'The top row shows the intended order. The two outlined frames below show the flash and the jump back. The first and last frames match.')

## What I’d like Skydive to catch

When OpenAI introduced its Computer-Using Agent (CUA) last year, it described a familiar loop. Look at a screenshot, decide where to click, click, then ask for another screenshot to see what happened. By the time that second image arrives, the one frame I care about might be gone.

On December 14, OpenAI introduced Skydive. A live video feed gives the model a view of the desktop even while an action is running. It can keep watching as the pointer moves and a window opens. With voice on, I can change my mind out loud as I watch it work.

I’d like to give it an instruction I can’t quite finish in advance. I’d start with “slow down the projector animation a bit.” As the sleeve slides off the shelf, I’d add “just _that_ part. Leave the light coming on at the speed it was.” If I wait for the whole thing to play out, I have to explain which bit I meant. Sitting next to someone, I’d just point. That’s the part of working together I’d love to get back.

Would Skydive actually spot the flash? I haven’t tried it. A video feed still samples the screen, and a particular frame the browser draws might never reach the model. The regression test on this site takes a more direct route. It records the shelf’s position, checks again immediately after the click, then checks on the next animation frame after the URL fragment changes. Until the projector covers the shelf, the note should stay hidden. Those few lines will run again the next time I tweak the animation.

## What was 26 times faster?

The clock for that number starts when new information appears on screen and stops when the model clicks in response. OpenAI used GPT-6.1 Terra on both sides, comparing Skydive with the Fast tier of the previous ChatGPT computer use feature. Skydive was 17 times faster on Default and 26 times faster on Fastest. For whole desktop tasks on OSWorld 2.1, OpenAI reports about two minutes per task, down from eleven, with similar accuracy.

For a job I can leave running in the background, nine minutes saved is easy to appreciate. If I’m sitting there watching, I have a different question. Say the agent is flipping through a few cover designs and I say “keep that one.” At half a second per cover it might be two images further along by the time I finish speaking.

Here’s a test I’d like to run on a CUA. Pick a random cover in the sequence and play the same recording each time, lining up the word “that” with the middle of the cover’s time on screen. Gradually speed up the slideshow. I’d be particularly interested in the mistakes. Are the wrong picks scattered all over the place, or does it keep picking the very next cover? In the second case I’d go straight to the timestamps on the audio, the frames and the clicks.

One feature I’d love in the next CUA is a bookmark for the word “that.” Mark the image the moment I say it, even if two more page turns are already queued. By the time I finish saying “the colours from that one with the lettering from the previous one,” it could pull up both designs. I’d probably leave voice on for the whole editing session.

## A parcel on a conveyor belt

Half a second is easy to picture on a conveyor. Say the belt travels at 20 centimetres a second. If half a second goes by between the camera seeing a parcel and the gripper closing, the parcel has moved 10 centimetres. Even a perfect estimate of its original position can leave the gripper closing on air.

![The gripper aims at the dashed box. Parcel 7 has moved to the right by the time it closes.](./assets/conveyor.svg 'At a constant speed, 20 cm/s × 0.5 s = 10 cm. The dashed outline marks the position in the camera frame.')

A Robot-Use Agent (RUA) takes in camera images and acts through an interface to a robot. People were already working on this before Skydive came out. PyRUA-Coder, posted on December 10, can put a sequence of moves into a short Python program that moves the arm, closes the gripper and lifts. I can see the appeal of saving a few round trips to the model. But if another box nudges the parcel sideways halfway through the program, who revises the remaining moves?

One task in the RUABench preprint asks a robot to pick a numbered parcel off a conveyor and put it in a basket. What caught my eye was a choice the authors made about the simulator. While the model thinks, does the belt keep moving?

In section 6.4, the authors turn the reasoning effort of GPT-6.2 Astra up from `low` to `xhigh`. With the simulation paused during inference, the mean subtask score goes up by **15.37 points**. With the simulation running in real time, the gain shrinks to **0.34 points**. Both numbers are averages across 73 simulated task configurations. They tell us little about the parcel task on its own.

```chart
title: RUABench · gain in mean subtask score (points)
values:
  Simulation paused during reasoning: 15.37
  Simulation running in real time: 0.34
caption: GPT-6.2 Astra, low to xhigh reasoning effort, averaged across 73 task configurations.
```

## What can we figure out ahead of time?

I’d still happily give the model an extra second to tell a 7 from a 1 if the parcels were sitting on a table. With a moving belt, I’d try to spend that second before the parcel arrives. Watch a few boxes go by. Where does the belt turn? At what angle are the numbers easiest to read? Once the target is within reach, I’d have a local tracker keep updating the arm’s aim. If it loses the parcel, let this one go. After a pickup, check the number again.

I’d deliberately put two nearly identical boxes on the belt, number 7 followed closely by number 9. Ask for number 7 and have the boxes overlap briefly in the camera’s view. It could put number 9 neatly into the basket and look great in a clip of the final grasp. Run the clip from the moment it read the label and you’d see where it switched boxes.

On a computer I can say “go back one.” Once number 7 is out of reach, it’s gone. I’d happily watch a robot demo a couple of times if the arm held back as the boxes crossed and the replay showed me exactly where it lost track of number 7.
