---
date: 2026-12-23
link:
  url: https://github.com/remote-controlled-man/roborundiff/blob/33de1584c4e7dca62eafdb67be5f40f4267dc5fa/docs/evidence.md#what-can-you-learn-from-the-underlying-tool-call
  label:
    en: RoboRunDiff · The measurements and the agent’s calculation
    zh: RoboRunDiff · 查看这次测量和换算的原始记录
---

## How did the agent turn 53 mm into 5.3 mm?

I was using RoboRunDiff, a tool I wrote, to dig through some RoboTwin evaluation logs when I came across a bell and a loaf of bread.

The robot had to put them side by side on a table. Neither one could sit 50 mm or more ahead of the other.

The agent said it was done. The evaluator gave it a zero.

RoboRunDiff flagged the disagreement, so I went back a step. Just before declaring success, the agent had taken the trouble to measure the gap. Rounded off, the two positions along the front-to-back axis were 0.303 m and 0.250 m.

The agent worked out that they were 5.3 mm apart. Well within the limit.

I got out my calculator.

0.303 − 0.250 = 0.053.

Sure enough, 5.3. Centimeters.

By its own numbers, it was 3 mm over the limit. Somehow it had given itself more than 40 mm to spare.

I was all set to end this note with a line about a robot doing all that work only to flunk grade-school math.

Then I had to go and look at the raw tool output again.

There was another reference point in the same measurement. Use that one and the gap comes out to 40.7 mm. That’s under 50 mm even with the decimal point in the right place.

I can tell you the agent got the math wrong. I still can’t tell you whether that’s why the robot got a zero.

Now I’m tempted to add a little feature to RoboRunDiff. Pull up the frame the agent was looking at and put a dot on each of the two points it used.

Next time it tells me it measured something, I want to see where it put the two ends of the ruler.

## 53 毫米，怎么到了 Agent 嘴里就剩 5.3 毫米了？

最近用自己写的 RoboRunDiff 翻 RoboTwin 的一批机器人评测记录，翻到一道挺有意思的题。

桌上有个铃铛和一条面包，要把它俩左右摆好，前后错开的距离得小于 50 毫米。

Agent 说摆好了，评测给了个零分。

顺着 RoboRunDiff 标出来的那条记录往回翻，Agent 在宣布成功之前，还挺认真地量了一下距离。两个位置的坐标，取完近似值，一个是 0.303 米，一个是 0.250 米。

它算出来，前后相差 5.3 毫米，满足要求。

我拿计算器按了一遍。

0.303 − 0.250 = 0.053。

5.3 倒是没错，单位是厘米。

明明超了 3 毫米，经它这么一算，还富余四十多毫米。

写到这里，很想来一句，折腾了这么半天，机器人最后输在了小学数学上。

可惜又翻了一眼工具返回的原始数据。

同一次测量里还有另一个参考点，换那个点来算，前后相差 40.7 毫米。这回哪怕单位换算对了，也在 50 毫米以内。

所以现在能确定的是，Agent 确实算错了。至于机器人最后为什么没得分，还不能全赖这道算术题。

我倒是想给 RoboRunDiff 加个小功能，把 Agent 拿来算距离的两个点，直接标在当时的画面上。

下次它再跟我说量过了，我得先看看它这把尺子两头搁哪儿了。
