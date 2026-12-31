---
date: 2025-07-14
related: [tools-an-agent-can-read, agent-next-change]
title: The right answer was already in the context
summary: Four requests in the log. One guide says three retries, another says five. Which one explains that fourth request?
sources:
  - title: Chroma — Context Rot
    url: https://www.trychroma.com/research/context-rot
    date: 2025-07-14
---

Four attempts in the log. The first request failed, so the next three were retries. Would you put “three” in the bug report as the default retry limit?

Here’s the wrinkle. The configuration manual says three. The quickstart says five. The service is running version 1.8 of the library and leaves `max_retries` unset.

An agent with both pages in front of it could answer “five” and link straight to the quickstart. Every word of the quote would check out. The one thing missing from that paragraph is the version number.

## Start with the version that’s running

If it’s a bug report, I’d start with the version the user posted. For a service I’m troubleshooting, I’d check which version of the package is actually installed. Then I’d check out the matching tag and follow `max_retries` from where it’s read to where it reaches the client. Searching for the option can turn up a `3` or a `5` right away. I still want to follow the call. The library might default to three while the service reads a five from its own config and passes it in at startup.

Suppose the code shows that 1.8 defaults to three retries and 2.0 changed it to five. The manual covers 1.8 and the quickstart covers 2.0. Count those log entries again. The first is the original request. Only the other three are retries. Four log entries alone don’t prove the limit was three. If that last request succeeded, a client allowed five retries would have stopped there too.

![In the example, version 1.8 makes up to four requests and version 2.0 makes up to six.](./assets/retries.svg 'White marks the initial request. If every failure is retryable, the green retries start at request number two.')

If there are a few layers between the config and the request, I’d run a small test through the 1.8 entry point. Leave the option unset, stub the transport to fail with the same retryable error each time, and count the calls. If the count surprises me, I’d trace the config again and see if something filled in a value along the way.

## What I’d give the agent

There’s a similar setup in Chroma’s July 2025 report. One question asks for writing advice from a college classmate. The input also contains advice from a professor. Both passages look relevant if you’re scanning for writing advice. In the experiment, adding one distractor made answers less reliable, and adding four made things worse. That reminded me of the quickstart. It names the right setting and gives the agent a number it can quote.

For this issue, I’d give the agent the 1.8 code that reads the setting, the call that passes it to the client, and the test for the default. That’s usually enough to answer what 1.8 does. If I also want it to explain why the site has two numbers, I’d include the 2.0 excerpt with the version right next to it. Then I can check each part of the answer against the corresponding release.

![With retry limits of three and five, both runs succeed on request four. They produce identical logs.](./assets/early-success.svg 'Now let the fourth request succeed. Empty circles are retries left unused. From those four log entries alone, either limit fits.')

I’d also ask the agent to show me the line where it found the number. An example config shows one value you can set. The line that supplies the fallback is where I’d start to check what happens when you leave it unset.

## Which page would I change?

If the two pages describe different releases, I’d put the version where readers can see it or link from the 1.8 guide to the 2.0 release notes. If I change both numbers to five, sooner or later someone on 1.8 will end up counting attempts against the new docs.

I’d send the person on 1.8 two sentences.

> With `max_retries` unset, version 1.8 can try up to three more times on a retryable error, making four requests in all. The five retries in the quickstart are the default starting in 2.0.
