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

Across 36 tasks, I saved 89 calls to Qwen. Then I counted the 122 calls to the little model. Total calls went up 12.6%.

Now I want to try skipping the little model too. If the rules already know which tool to call and which ID belongs in the box, why not just fill it in?

## 查个进度也得问大模型吗？

Agent 刚提交完一个任务，手里已经有了任务编号。接下来要查进度，把编号传过去就行。就这一步，能不能少问一次 Qwen？

我在 DeviceAgent Arena 里试了一下。碰到这类操作，先让小模型 FunctionGemma 270M 选工具、填参数。没通过规则校验，再交给 Qwen。

36 个任务跑完，Qwen 确实少调了 89 次。可我又调了 122 次小模型。两边一加，总调用次数反而多了 12.6%。

现在我倒想把小模型也拿掉试试。既然规则都知道该调哪个工具、填哪个编号了，干嘛不让它直接填呢？
