---
date: 2025-07-14
title: The right answer was already in the context
summary: Two pages give different retry defaults. I’d start by checking which release each page describes.
sources:
  - title: Chroma — Context Rot
    url: https://www.trychroma.com/research/context-rot
    date: 2025-07-14
---

One configuration guide says a failed request can be retried up to three times if you leave `max_retries` unset. The quickstart says five. Say someone running version 1.8 asks me which number to use.

I give both pages to an agent. It answers “five” and links to the quickstart. Sure enough, that’s what the page says. Which release is it talking about?

## Start with the version that’s running

If it’s a bug report, I’d start with the version the user posted. For a service I’m troubleshooting, I’d check which version of the package is actually installed. Then I’d check out the matching tag and follow `max_retries` from where it’s read to where it reaches the client. Searching for the option can turn up a `3` or a `5` right away. I still want to follow the call. The library might default to three while the service reads a five from its own config and passes it in at startup.

Suppose 1.8 uses three when the setting is absent, and the default changes to five in 2.0. Both pages make sense now. I’d answer the user this way. “In 1.8, with `max_retries` unset, a retryable error can trigger up to three more attempts. Including the original request, that’s up to four attempts in total.” I’d keep the word “more.” The person asking may be looking at four requests in their logs and wondering how they got there.

![In the example, version 1.8 makes up to four requests and version 2.0 makes up to six.](./assets/retries.svg 'White marks the initial request. If every failure is retryable, the green retries start at request number two.')

If there are a few layers between the config and the request, I’d run a small test through the 1.8 entry point. Leave the option unset, stub the transport to fail with the same retryable error each time, and count the calls. If the count surprises me, I’d trace the config again and see if something filled in a value along the way.

## What I’d give the agent

There’s a similar setup in Chroma’s July 2025 report. One question asks for writing advice from a college classmate. The input also contains advice from a professor. Both passages look relevant if you’re scanning for writing advice. In the experiment, adding one distractor made answers less reliable, and adding four made things worse. That reminded me of the quickstart. It names the right setting and gives the agent a number it can quote.

For this issue, I’d give the agent the 1.8 code that reads the setting, the call that passes it to the client, and the test for the default. That’s usually enough to answer what 1.8 does. If I also want it to explain why the site has two numbers, I’d include the 2.0 excerpt with the version right next to it. Then I can check each part of the answer against the corresponding release.

I’d also ask the agent to show me the line where it found the number. An example config shows one value you can set. The line that supplies the fallback is where I’d start to check what happens when you leave it unset.

## Which page would I change?

If the two pages describe different releases, I’d put the version where readers can see it or link from the 1.8 guide to the 2.0 release notes. If I change both numbers to five, sooner or later someone on 1.8 will end up counting attempts against the new docs.

The next time an agent gives me a confident number and a link, I’ll check the version behind the link first. Here I’d want two sentences back. One says when 1.8 uses three, and the other says where 2.0 starts using five. With a source for each, I know where to look when the question comes up again.
