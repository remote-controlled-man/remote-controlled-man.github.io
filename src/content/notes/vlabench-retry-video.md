---
date: 2026-12-30
link:
  url: https://github.com/XiaomiRobotics/Xiaomi-Robotics-1/pull/25
  label:
    en: 'Xiaomi Robotics #25'
    zh: 'Xiaomi Robotics #25'
---

## I turned recording off. Where did the video come from?

I wrote a test for the VLABench evaluation script in Xiaomi Robotics. It runs the same fruit selection task twice. I hardcoded the outcomes myself. The first run succeeds, the second fails.

On the first run, I made the script crash just after it saved the video, before it could collect the results. Then I turned off recording and ran the task again in the same directory.

The second run came back with a 100% success rate. It even had a video to prove it.

Hang on. What video?

Turns out the script reads the outcome and progress from the video filename and uses them to update the score. The first run had crashed before it could clean up its temporary files. When the second run went looking for videos, it found the first one and took the credit.

The fix was simple enough. Give each run a fresh temporary directory.

My favorite part of this test is that I never started a robot simulator or called a model. I made that video with Python’s touch().

Zero bytes. Just enough to turn a failure into a success.

## 这次明明没录像，哪来的成功视频？

最近给小米机器人的 VLABench 评测脚本写了个测试。让同一道挑水果的题跑两遍，结果是我自己写死的，第一次成功，第二次失败。

第一次故意让程序在保存完录像、汇总结果之前挂掉。然后关掉录像，原地重跑。

结果第二次的成功率是 100%，还多出来一段成功的视频。

我都没开录像啊。

翻了下代码，评测脚本会从视频文件名里读出成功与否和任务进度，用来修正评测结果。上次程序挂得太早，临时目录里的录像没来得及清理。这次重跑又用的同一个目录，就把上次的成绩捡回来了。

改起来倒挺简单，每次启动评测都给它一个新的临时目录。

还有个挺好玩的细节。写这个测试的时候，我没跑机器人模拟器，也没调模型。那段成功的视频是用 Python 的 touch() 创建的。

零字节，足够把一次失败变成成功了。
