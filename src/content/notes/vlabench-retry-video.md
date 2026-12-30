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

I made the first run crash after it wrote an .mp4 file but before it could collect the results. Then I turned off recording and tried again in the same directory.

The second run came back with a 100% success rate. There was even an .mp4 with success_True in its name.

Hang on. What video?

Turns out the script reads the outcome and progress from the video filename and uses them to update the score. The first run had crashed before it could clean up its temporary files. When the second run went looking for videos, it found the first one and took the credit.

The fix was simple enough. Give each run a fresh temporary directory.

I never started a robot simulator or called a model. I made the entire “video” with Python’s touch().

Zero bytes. Just enough to turn a failure into a success.

## 这次明明没录像，哪来的成功视频？

最近给小米机器人的 VLABench 评测脚本写了个测试。让同一道挑水果的题跑两遍，结果是我自己写死的，第一次成功，第二次失败。

第一次写出 .mp4 文件后，还没来得及汇总结果，我就故意让程序挂了。然后关掉录像，原地重跑。

第二次的成功率居然是 100%。目录里还躺着一个 .mp4，文件名里写着 success_True。

我都没开录像啊。

翻了下代码，评测脚本会从视频文件名里读出成功与否和任务进度，用来修正评测结果。上次程序挂得太早，临时目录里的录像没来得及清理。这次重跑又用的同一个目录，就把上次的成绩捡回来了。

改起来倒挺简单，每次启动评测都给它一个新的临时目录。

写这个测试，我没跑机器人模拟器，也没调模型。那段「成功录像」是用 Python 的 touch() 创建的。

零字节，足够把一次失败变成成功了。
