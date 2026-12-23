---
date: 2026-11-17
title: Where did Qwen3-Omni’s audio options go?
summary: A Transformers fix I could check with a tiny processor, an array of zeros, and two counts.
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

The processor extracts audio features and inserts audio placeholder tokens into the input sequence. Before the patch, this call returned 100 feature frames and 13 placeholders. With the patch, it returned 200 frames and 26 placeholders. My favorite part of the regression is the second case. Take away the padding options and leave the top-level window setting. There are 100 feature frames again, and still 26 placeholders. A check on the feature shape alone would miss what happened to the window setting.

```chart
title: Audio feature frames
values:
  Before the fix · 13 placeholder tokens: 100
  After the fix · 26 placeholder tokens: 200
caption: Both calls asked the processor to pad 16,000 silent samples to 32,000.
```

## Where did the options stop?

The Qwen3-Omni processor was already pulling out the audio options and copying them so it could add the window size. At the handoff to the base processor, it passed along the video options and left the audio options behind. The rest of preprocessing could still run and return a reasonable-looking tensor with the defaults. When a setting seems to have no effect, I like to follow it from the call site. Here the audio feature extractor could do everything right with the arguments it received.

The patch forwards the audio options. There’s also a separate path for estimating how many audio tokens a given length will produce. That helper has to see the same window setting, or it can give a different count from the processor. The patch handles the top-level option in Qwen3-Omni’s estimator. If the caller already set the window inside the audio options, that value takes precedence.

Keeping both forms matters here. Some callers put the window size in the audio options, and others pass it directly. The PR records checks for both forms and for the case where the two disagree. When I change an adapter like this, that last case gives me a way to catch a change in precedence while fixing the call that brought me there.

![Before the fix 100 frames yielded 13 placeholders. After the fix, 200 padded frames and 100 unpadded frames both yielded 26.](./assets/window.svg 'From top to bottom, the original call, the fixed call and the fixed call with only the window setting. Compare the two 100-frame rows.')

## What I’d keep in the test

The regression uses the real processor with a tiny test configuration. It checks the feature frame count, counts the actual placeholders in the input, and calls the token estimator separately. It also checks that the caller’s dictionary still contains exactly what went in. The processor needs a place to put the window setting. The caller might use that same dictionary again on the next call.

Those checks cover the preprocessing path in the PR. The next time an option goes in and the output looks like the default, I’d look for an input where those two cases are easy to tell apart. An array of zeros was enough here. I just had to know which numbers to look at.
