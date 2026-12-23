---
date: 2026-11-14
link:
  url: https://github.com/HKUDS/LightRAG/pull/4404
  label:
    en: 'LightRAG #4404'
    zh: 'LightRAG #4404'
---

## How did three tries turn into nine?

I ran into a funny bug in LightRAG’s Claude integration. I set up a test where every request hit the rate limit. LightRAG was supposed to give up after three tries. I counted nine HTTP requests.

Turns out the Anthropic SDK already retries a 429 twice by default. By the time LightRAG decided to give it a second try, the SDK had already sent three requests.

I left those retries to the SDK. Next time I’m tempted to add a retry loop, I’ll read the SDK docs first.

## 说好最多试三次，怎么就变成九次了？

最近给 LightRAG 修了个挺有意思的 bug。按代码里的写法，调 Claude 碰到限流，最多试三次就该停了。我在测试里让接口一直返回 429，结果一数，发出去了九个请求。

原来 Anthropic 的 SDK 收到 429，默认就会再试两次。等 LightRAG 觉得「要不再试一次」的时候，底下已经发了三遍了。

改完以后，碰到限流就交给 SDK 处理了。下次再想顺手加个重试，我得先翻翻人家的 SDK。
