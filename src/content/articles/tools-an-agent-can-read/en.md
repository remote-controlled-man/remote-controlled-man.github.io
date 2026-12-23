---
date: 2024-11-11
title: How much of the file should an agent see?
summary: A two-line Pylint bug makes for a good comparison. What should the model see, and when should it choose the next step?
sources:
  - title: SWE-agent (arXiv v3)
    url: https://arxiv.org/abs/2405.15793v3
    date: 2024-11-11
  - title: Agentless (arXiv v2)
    url: https://arxiv.org/abs/2407.01489v2
    date: 2024-10-29
  - title:
      en: 'Pylint #5840 — Bug report'
      zh: 'Pylint #5840 · 问题报告'
    url: https://github.com/pylint-dev/pylint/issues/5840
    date: 2022-02-25
  - title:
      en: 'Pylint #5859 — Merged fix'
      zh: 'Pylint #5859 · 修复代码'
    url: https://github.com/pylint-dev/pylint/pull/5859
    date: 2022-03-04
---

Two comments are enough to show a small bug in Pylint 2.12.2.

```python
# YES: check this later
# ???: check this too
```

Run Pylint 2.12.2 with `--notes='YES,???'` and you’ll get a note warning for the first line. Both lines should produce one. If I handed this issue to a coding agent, I’d ask it to run the example first. The warning for `YES` tells us Pylint picked up the option. What makes the same rule skip `???`?

## Start with the relevant lines

The SWE-agent paper includes a run on this issue. The agent reproduced the bug, searched for the code behind `--notes`, and found a regular expression ending in `\b`. There’s a word boundary between the last letter of `YES` and the colon. The last question mark in `???` and the colon are both punctuation, so there’s no boundary there. At that point I’d know roughly where the fix belongs.

I’d want the agent to see how the expression is put together and where it’s used. SWE-agent’s viewer shows up to 100 lines at a time, with line numbers and a way to jump around. In one comparison on SWE-bench Lite, the authors tried 30 lines, 100 lines, and the whole file. The 100-line version solved the most issues. For this bug, I’d open the file near the code that matches comments. If that first view only shows the expression, I’d jump to the code that uses it. Seeing both gives me a better idea of what the patch might change.

## For this bug, I’d start with a fixed workflow

Agentless first narrows the search to likely files, then to functions and specific lines. It generates candidate patches and uses a reproduction case and existing tests to choose one. That’s where I’d start here. The report gives me a two-line example with a clear expected result. Once the comment checker turns up, there’s a straightforward next step. Try a patch and rerun the example.

I’d add one more case. If `???` is the only configured tag, should `# ???+: check this too` produce a warning? SWE-agent’s patch accepts any non-word character after the tag, including `+`. The merged fix accepts whitespace, a colon, or the end of the string. Both repairs pick up `# ???:` again. The added case tells them apart. I’d rather have that test before asking for another round of patches.

![Pylint 2.12.2 flags only YES. The agent flags all three. The merged fix skips the marker with a plus sign.](./assets/note-markers.svg 'A check means Pylint reports the comment. Only the three question marks are configured in the last column. The extra plus sign separates the two patches.')

## Which decision would I hand over?

If the report reproduces as written, I’d keep the steps in that order. Say the first run produces both warnings. I’d let the agent use the output to decide what to check next. It could verify which version actually ran or check which note settings Pylint picked up, then run the example again. Those leads can take it to different files, and I won’t know which one is worth following until I see the output.

That’s the decision I’d give the agent. I can still set the checks before it starts. The missing `???` warning should appear, `YES` should still work, and there should be a case for `???+`. To compare the two approaches, I’d run them on the same version with the same tests. I’d check the patches first, then look at how many files each approach had to inspect and how often it had to go back for another edit.
