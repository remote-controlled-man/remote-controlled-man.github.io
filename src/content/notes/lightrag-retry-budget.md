---
date: 2026-11-14
link:
  url: https://github.com/HKUDS/LightRAG/pull/4404
  label:
    en: 'LightRAG #4404'
    zh: 'LightRAG #4404'
---

## How did three tries turn into nine?

I made every request in a test of LightRAG’s Claude integration hit the rate limit. LightRAG was supposed to give up after three tries. I counted nine HTTP requests.

On each try the Anthropic SDK sent the request, got a 429 and retried twice. By the time LightRAG got around to its second try, three requests had already gone out. Three rounds of that and there were my nine.

I left those retries to the SDK. Next time I’m tempted to add a retry loop, I’ll read the SDK docs first.

## 说好最多试三次，怎么就变成九次了？

给 LightRAG 的 Claude 接口写测试，我让服务端每次都回 429，模拟一直被限流。按代码里的写法，最多试三次就该停了。结果数了数，发出去九个请求。

原来 LightRAG 每试一次，Anthropic 的 SDK 就先发一遍，碰到这种 429 默认再试两遍。等 LightRAG 觉得「要不再试一次」的时候，底下已经发了三遍。外面跑三轮，正好九个。

改完以后，碰到限流就交给 SDK 处理了。下次再想顺手加个重试，我得先翻翻人家的 SDK。
