---
date: 2026-09-23
link:
  url: https://github.com/mcp-use/mcp-use/pull/2632
  label:
    en: 'mcp-use #2632'
    zh: 'mcp-use #2632'
---

## The bug that “Hello World” would miss

I wrote a test for mcp-use with a whole web page that says “你好 🌍” and nothing else.

An MCP App can send its HTML as Base64. The client called atob and handed the result straight to the browser. The tags were fine. The Chinese characters and the little globe came out garbled.

I’d unpacked the bytes. I still had to read them as UTF-8. One pass through TextDecoder and the globe was back.

If I’d gone with the usual “Hello World”, the test would have passed before I fixed a thing.

## 这回还真不能写 Hello World

这次给 mcp-use 写了个测试，整个网页的正文就一句「你好 🌍」。

MCP App 可以把网页的 HTML 编成 Base64 再传过来。客户端用 atob 解开，直接交给浏览器显示。标签都对，中文和那个小地球却成了乱码。

atob 解开了 Base64，拿到的那串字节还得按 UTF-8 读。交给 TextDecoder 读一遍，中文和小地球就都回来了。

这个测试要是按习惯写个 Hello World，改之前的代码也能过。
