---
date: 2026-11-17
related: [mcp-tool-output, agent-next-change]
title: Where did Qwen3-Omni’s audio options go?
summary: The same silent clip, 100 frames both times. Why did one take up 13 slots and the other 26?
sources:
  - title:
      en: 'Transformers #50616 — Audio option forwarding'
      zh: 'Transformers #50616 · 音频参数传递'
    url: https://github.com/huggingface/transformers/pull/50616
    date: 2026-11-17
  - title:
      en: Qwen3-Omni regression test at merge
      zh: Qwen3-Omni 回归测试
    url: https://github.com/huggingface/transformers/blob/44a7a2090208be1f8b10d3db27a430b52887365d/tests/models/qwen3_omni_moe/test_processing_qwen3_omni_moe.py#L81
    date: 2026-11-17
  - title:
      en: Qwen3-Omni processor implementation
      zh: Qwen3-Omni 处理器实现
    url: https://github.com/huggingface/transformers/blob/44a7a2090208be1f8b10d3db27a430b52887365d/src/transformers/models/qwen3_omni_moe/processing_qwen3_omni_moe.py
    date: 2026-11-17
---

I passed 16,000 zero-valued samples to the Qwen3-Omni processor and asked it to pad the audio to 32,000. The output had 100 feature frames, the same as without padding. I could see the problem in preprocessing, before running the language model or asking it to recognize anything.

## Check the frames, then count the tokens

The call had two settings that mattered. The padding length was inside the audio options, and the window size was passed directly to the processor.

```python
audio_kwargs = {
    "padding": "max_length",
    "max_length": 32_000,
}
n_window = 25
```

The processor turns the audio into frames of features. It also reserves space for the audio in the text sequence. I can count those slots by counting the audio placeholder tokens.

Before the fix I got 100 frames and 13 slots. Once the options made it through, I got 200 frames and 26 slots. A neat doubling. I could almost convince myself that the frame count told me how many slots to expect.

![Before the fix 100 frames yielded 13 placeholders. After the fix, 200 padded frames and 100 unpadded frames both yielded 26.](./assets/window.svg 'From top to bottom, the original call, the fixed call and the fixed call with only the window setting. Compare the two 100-frame rows.')

Now look at the third row. I dropped the padding and kept just `n_window=25` at the top level. Back to 100 frames, still 26 slots. If all I tested was whether padding got me to 200 frames, I could lose the window setting again and never notice.

## How far did the settings get?

The Qwen3-Omni processor was already pulling out the audio options and copying them so it could add the window size. At the handoff to the base processor, it passed along the video options and left the audio options behind. The rest of preprocessing could still run and return a reasonable-looking tensor with the defaults. When a setting seems to have no effect, I like to follow it from the call site. Here the audio feature extractor could do everything right with the arguments it received.

The patch forwards the audio options. There’s also a separate path for estimating how many audio tokens a given length will produce. That helper has to see the same window setting, or it can give a different count from the processor. The patch handles the top-level option in Qwen3-Omni’s estimator. If the caller already set the window inside the audio options, that value takes precedence.

Keeping both forms matters here. Some callers put the window size in the audio options, and others pass it directly. The PR records checks for both forms and for the case where the two disagree. When I change an adapter like this, that last case gives me a way to catch a change in precedence while fixing the call that brought me there.

![If audio_kwargs sets n_window to 40 and the top-level argument says 25, the nested 40 takes precedence.](./assets/window-priority.svg 'Illustrative values. Passing different numbers makes the precedence visible. Both processing and estimation should use 40.')

## What if I reuse the same dictionary?

The regression uses the real processor with a tiny configuration. It counts the frames and placeholders, checks the estimate, then takes one more look at the dictionary I passed in. Suppose I set a window size on my first call, reuse the dictionary on my second and expect the default. If the processor slipped that first window size into my dictionary, I just inherited a setting I never asked for. The test checks that the dictionary stays untouched.

How well does the model recognize speech? This test couldn’t tell you. I gave it sixteen thousand samples of absolute silence.
