---
date: 2026-09-03
link:
  url: https://github.com/remote-controlled-man/device-agent-arena/blob/59ccb554becca55f4d9b8aa8b1905a29f5f679f5/docs/V2_7_LAYERED_EXPERIMENT_REPORT.md
  label:
    en: V2.7 experiment report
    zh: V2.7 实验报告
---

## Do I need an LLM to check on a task?

Say an agent submits a job and gets a task ID back. All it needs to do next is pass that ID to the tool that checks the status. I wondered how often I could skip a call to Qwen on steps like that.

In DeviceAgent Arena, I let a smaller model, FunctionGemma 270M, pick the tool and fill in the arguments first. If either failed a rule check, Qwen took over.

Same 36 tasks. My calls to Qwen dropped from 261 to 172. Then I remembered to count the 122 calls to the smaller model. That brought me to 294 calls in all. I’d saved 89 calls to Qwen and made 33 more calls overall.

For steps where the rules can work out the only valid action, I’d like to skip the little model too. If I already know which tool to call and which ID goes in the box, why ask?

## 查个进度也得问大模型吗？

Agent 刚提交完一个任务，手里已经有了任务编号。接下来要查进度，把编号传过去就行。就这一步，能不能少问一次 Qwen？

我在 DeviceAgent Arena 里试了一下。碰到这类操作，先让小模型 FunctionGemma 270M 选工具、填参数。没通过规则校验，再交给 Qwen。

同样 36 个任务，原来得问 Qwen 261 次，这回只问了 172 次。少问了 89 次，挺好。

等我把小模型那 122 次也算进去，一共 294 次。还多问了 33 次。

有些步骤按规则就能推出唯一的答案。下回我想把小模型也拿掉试试。既然已经知道该调哪个工具、填哪个编号了，干嘛不直接填呢？
