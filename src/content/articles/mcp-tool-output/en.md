---
date: 2026-12-23
related: [qwen-audio-options, opencode-idle]
project: replyfold
title: The screenshot worked. Did the model get the image?
summary: I sent the same 69-byte red PNG down three different paths. When I looked at the next request each client made, one had just the JSON.
sources:
  - title:
      en: MCP Output Probe · The 12 cases and how to reproduce them
      zh: MCP Output Probe · 12 组对照实验及复现方法
    url: https://github.com/remote-controlled-man/mcp-output-probe/blob/ad8c62541d41ec45279979fcb1ebaa13a43836c0/examples/compatibility.md
    date: 2026-12-20
  - title:
      en: MCP Output Probe · Captured calls and outputs
      zh: MCP Output Probe · 实际捕获的请求记录
    url: https://github.com/remote-controlled-man/mcp-output-probe/blob/ad8c62541d41ec45279979fcb1ebaa13a43836c0/examples/compatibility.json
  - title:
      en: Keeping the output schema, caption, PNG and JSON in one call
      zh: 保留结构化返回值的第二轮实验
    url: https://github.com/remote-controlled-man/mcp-output-probe/blob/ad8c62541d41ec45279979fcb1ebaa13a43836c0/examples/typed.md
    date: 2026-12-21
  - title:
      en: Replyfold · Screenshots, charts and PDF pages in OpenCode
      zh: Replyfold · Chrome、ECharts 和 PDF 工具实测
    url: https://github.com/remote-controlled-man/opencode-mcp-output/blob/6b6f506d261bf4931d04e358a38e6432ec45cc55/docs/real-tools.md
    date: 2026-12-21
  - title:
      en: How Replyfold matches return values to attachments
      zh: Replyfold · 返回值与附件的匹配设计
    url: https://github.com/remote-controlled-man/opencode-mcp-output/blob/6b6f506d261bf4931d04e358a38e6432ec45cc55/docs/design.md
    date: 2026-12-23
  - title:
      en: MCP specification · Structured content
      zh: MCP 官方规范 · Structured Content
    url: https://modelcontextprotocol.io/specification/2026-07-28/server/tools#structured-content
  - title:
      en: 'Codex #10334 · Images missing when a tool returns structured content'
      zh: 'Codex #10334 · 结构化结果存在时图片丢失的问题'
    url: https://github.com/openai/codex/issues/10334
  - title:
      en: 'OpenCode #64837 · Missing structured content on direct calls'
      zh: 'OpenCode #64837 · 直接调用时结构化结果丢失的问题'
    url: https://github.com/anomalyco/opencode/issues/64837
---

The JSON my tool returned tells you exactly how big the image is. One pixel wide, one pixel high. Good luck figuring out what color that pixel is.

I made it red to settle a question about screenshots.

Ask an agent to check whether the buttons in the top right of a page line up. The screenshot tool reports success. The agent says they look fine. I’d be tempted to quiz it. What color are the buttons? What’s next to them?

There’s an easier place to start. The screenshot has to pass through a client on its way to the model. I wanted to open the very next request the client sent and see if the picture was still there.

I wrote a little tool called MCP Output Probe to get a look at that request.

## Leave the model out of it

MCP is the protocol the client uses to talk to external tools. A single reply can carry several things at once.

A screenshot tool might give me a line saying it captured the current viewport, a PNG and a JSON object with the width, height and a few other details.

I wanted to put two things side by side. What came back from the MCP server? And what was the client about to send to the model?

I can see the first one easily enough in MCP Inspector. For the second I have to follow the result a little further. Somewhere in between, a client like Codex or OpenCode has to turn the MCP reply into something the model API accepts.

I wanted to know how much of the original survived that step.

It turns out I could do the whole experiment without running a model.

I set up a local server that spoke just enough of the OpenAI Responses API to get through one exchange. On the first request, it asked the client to call an MCP tool I’d written. When the client came back with the result, the server recorded the request, replied OK and called it a day.

I used the real Codex and OpenCode command-line clients. They actually ran the tool. **My test ends at the outgoing request.** There’s no model on the other end to tell me what’s in the picture.

![A local script asks the client to call an MCP tool. The tool sends its result to the client, which sends the next request to the script.](./assets/probe.svg 'Two places to look on the same call. ① What the tool returned. ② What the client sent in its next request. The script replies OK and stops.')

That also meant I could hold the tool call, its arguments and its result steady. I didn’t have to worry about a model taking a screenshot on the first run and deciding on the second that it could work things out from the HTML.

## A 69-byte picture

I didn’t want image size or a long conversation to complicate things. So I made the picture about as small as it could get.

One red pixel. A 69-byte PNG.

The tool returned three things.

- A line of text, `mcp-output-probe-text`.
- The red PNG.
- A JSON object in a field MCP calls `structuredContent`.

```json
{
  "width": 1,
  "height": 1,
  "marker": "mcp-output-probe-json"
}
```

I gave the caption and the JSON different markers so I could find each one in the request. For the image I looked for an actual image input, decoded it and compared all 69 bytes with the original.

The tool also wrote a little receipt every time it ran. If the client never called it, or quit halfway through, I couldn’t count that as a missing picture.

I tried three routes. Codex CLI 0.179.0 called the tool directly. OpenCode 2.6.6 called it directly and then, in a separate run, from a little program in Code Mode.

![Codex CLI 0.179.0 direct kept only JSON. OpenCode 2.6.6 direct kept text and PNG. Its Code Mode kept PNG and JSON.](./assets/routes.svg 'I sent the same reply down all three paths. A solid tile means I found the original item in the next request. A dashed outline marks a missing item.')

I pulled the tool output out of the Codex request. Once I stripped off the timing header, this was the entire thing.

```json
{ "width": 1, "height": 1, "marker": "mcp-output-probe-json" }
```

No picture. No caption.

Ask the model how big the image is and it could get the answer exactly right. Both dimensions are right there in the JSON.

Ask it what color the pixel is and it’s down to a guess.

## I gave it more information and the picture disappeared

I left the PNG and the caption alone and took out the structured result along with its `outputSchema`.

All three paths delivered the original caption and picture.

I’d added a couple of fields to a screenshot tool to make life easier for anyone writing code against it. How on earth did that cost me the picture?

I’d taken away two things together. To find out what happened to the image I went back to the code for the two releases I’d tested.

On the path I tested, Codex saw a structured result and used a serialized copy of it as the tool output. The caption and image sitting in `content` got left behind.

OpenCode’s direct calls had the opposite problem. The caption and image came through, but I couldn’t find the separate structured object anywhere in the next request.

In Code Mode, an agent can write a little JavaScript to call the tool. I used the same one-liner every time.

```js
return await tools.fixtureprobe.read_probe({});
```

No picking out individual fields. No extra logging.

The program got the structured object back. OpenCode also collected the image attachment separately. That accounted for the JSON and the PNG. The caption was in neither.

I could easily see myself building a tool against just one of these clients and thinking it worked fine.

## What if I send the JSON twice?

The MCP spec has a suggestion for backward compatibility. When a tool returns structured data, send a serialized copy of the JSON in an ordinary text block in `content` too.

So I tried it.

That filled in the missing piece on direct calls in OpenCode. The other two paths gave me exactly what I’d had before.

I kept the caption and PNG in every reply. The first column says how I sent the JSON. “Both” means a structured object and a copy as text. The last two columns are OpenCode’s direct calls and Code Mode.

<table style="width:100%; table-layout:fixed; text-align:center; font-size:0.93em; line-height:1.5; border-spacing:0 0.55em">
  <thead>
    <tr><th scope="col">JSON</th><th scope="col">Codex</th><th scope="col">Direct</th><th scope="col">Code Mode</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">Object</th><td>JSON</td><td>Text + PNG</td><td>PNG + JSON</td></tr>
    <tr><th scope="row">None</th><td>Text + PNG</td><td>Text + PNG</td><td>Text + PNG</td></tr>
    <tr><th scope="row">Both</th><td>JSON</td><td>All three</td><td>PNG + JSON</td></tr>
    <tr><th scope="row">Text</th><td>All three</td><td>All three</td><td>All three</td></tr>
  </tbody>
</table>

Four ways to package a reply, three paths through the clients. I reinstalled the clients and got the same results in all 12 cases.

If I’d been writing a little tool just for myself, I could’ve stopped at that last row. Send the image as usual, turn the JSON into a string and send it alongside the caption.

But what happens to the programs already using my tool?

Say I’ve got these two lines in Code Mode.

```js
const chart = await tools.chart.render_echart(options);
return chart.width;
```

I used to be able to read `width` straight off the object. Now, just to get everything through to the model, I’ve given myself the job of digging the JSON out of a few blocks of text and parsing it again.

Besides, other people wrote most of the MCP servers I use. I wasn’t about to open a pull request on every one of them asking for a different return format.

Could I take care of this on the client instead?

## Putting the missing pieces back

I wrote an OpenCode plugin called Replyfold.

There’s a moment just after an MCP tool finishes when the caption, the files and the structured result are all still there. I figured I could hang on to what I needed, wait for the client to put together its output, then see what was missing.

Direct calls were fairly straightforward. Keep the text and images. If there’s no equivalent copy of the JSON in the text already, serialize the object and add it.

Code Mode took a little more thought. The tool might be done, but the JavaScript that called it might still have work to do with the result. I didn’t want to change the object underneath that program just to get a caption back.

So I tucked the caption away in the record of that particular call. Once the outer program finished, I could check whether it had returned the whole object and put the matching caption back in the output.

If I write `return chart;` to hand back the whole object, I’d like the caption to come along too.

But if I write `return chart.width;` I’ve asked for just the width. Getting a few thousand characters of SVG and the entire JSON object back would be a little too helpful.

I also tried a separate fix on the Codex side. In 0.179.0 I enabled the experimental Code Mode and explicitly emitted the caption, image and structured object from the program. All three came through. A preview build I tested later, 0.180.0-alpha.13, could do it on direct calls too with the experimental mixed-output flag enabled.

That’s why I keep the client version and the way I called the tool next to those results.

## Time for an actual screenshot

A red pixel was enough to reproduce the problem. I don’t often ask an agent to look at one pixel, though.

I took a screenshot with Chrome DevTools, drew a bar chart with ECharts and rendered a page of a document with PDF Toolkit. I left all three MCP servers alone and kept my local script at the other end to record the requests.

One result surprised me.

With its default settings, the Chrome DevTools screenshot tool returned just a caption and a PNG. Both made it through both paths in the version of OpenCode I tested, with or without the plugin.

I had to switch on Chrome DevTools’ experimental structured output before I saw the familiar split. The direct call lost the JSON. Code Mode lost the standalone caption. The screenshot made it through every time.

ECharts gave me a more interesting problem. I asked for a bar chart in both SVG and PNG. The tool sent back the SVG source as text, a PNG and a JSON object describing the chart.

With the plugin on, I could find all three in the next request on both paths.

I’d been a little too thorough.

When I looked inside the JSON, there was an `svg` field containing the very same SVG source. Putting the standalone text back meant sending the source for the chart twice. Even for my little bar chart, that added 3,326 characters.

I’d just finished figuring out how to stop sending too little. Now I had to wonder how much I was sending twice.

## Three pictures. Which one’s which?

One problem gave me more trouble than the missing images did.

Suppose the agent takes a screenshot, draws a chart and renders a PDF page, all at once. Here’s the program with the arguments shortened.

```js
const [shot, chart, page] = await Promise.all([
  tools.screen.take_screenshot({ format: 'png' }),
  tools.chart.render_echart(chartOptions),
  tools.pdf.pdf_render_pages(pdfOptions),
]);

return { page, graph: chart, shot };
```

The program calls the screenshot tool first, but the first field it returns is `page`, the PDF. So which picture is the first attachment? I laid out the three orders from one run side by side.

![The tools finished in the order screenshot, PDF, chart. The program returned page, graph, shot. The files arrived as screenshot, chart, PDF.](./assets/attachments.svg 'Follow the yellow line. The PDF finished second, came back under the first key, page, and went out as the third attachment.')

All three pictures made it.

But if I’d gone down the list of return values and labeled the first attachment “Page one of the PDF,” I’d have put that label on a screenshot of a website.

So I added another step to Replyfold. Match each complete value the program returns to the result of the original tool call. Separately, match the images by their file contents. Only when both matches are unambiguous do I tell the model which attachment goes with which field.

If two calls produce identical images, or the program picks out just a few fields and I can’t establish a match, I leave the output alone.

Without a caption, the model might still work it out. Give it a perfectly clear label on the wrong image and I’m afraid it might believe me.

## The next time a model gets a picture wrong

I used to start with the resolution, my prompt or the model’s eyesight. Now I put the tool reply next to the outgoing request. Is the picture still there? Does the caption next to it actually describe that picture?

What the provider does with the image, how well a model reads it and how many more tasks it could finish with the missing pieces restored would all take separate tests.

I’m tempted to go back to that red pixel and give the model a two-question quiz.

One. How big is the image?

Two. What color is it?

If I’d stopped after the first question, the client that dropped the entire picture could’ve scored full marks.
