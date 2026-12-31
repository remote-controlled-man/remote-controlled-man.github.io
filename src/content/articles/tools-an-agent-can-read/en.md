---
date: 2024-11-13
related: [too-much-context, skillfit-upgrade]
title: How much of the file should an agent see?
summary: A two-line Pylint bug makes for a good comparison. What should the model see, and when should it choose the next step?
sources:
  - title: SWE-agent (arXiv v3)
    url: https://arxiv.org/abs/2405.15793v3
    date: 2024-11-13
  - title: Agentless (arXiv v2)
    url: https://arxiv.org/abs/2407.01489v2
    date: 2024-10-30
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

Run Pylint 2.12.2 with `--notes='YES,???'` and you’ll get a note warning for the first line. Both lines should produce one. If I handed this issue to a coding agent, I’d ask it to run the example first. The warning for `YES` tells us Pylint picked up the option. Why does the same rule miss the question marks?

## Start with the relevant lines

The SWE-agent paper includes a run on this issue. The agent reproduced the bug, searched for the code behind `--notes`, and found a regular expression ending in `\b`. There’s a word boundary between the last letter of `YES` and the colon. The last question mark in `???` and the colon are both punctuation, so there’s no boundary there. At that point I’d know roughly where the fix belongs.

![Between S and the colon there is a word boundary. Between the last question mark and the colon there is none.](./assets/boundary.svg 'The vertical line marks the position being tested. Only the top row goes from a word character (\\w) to a nonword character (\\W).')

SWE-agent’s viewer shows up to 100 numbered lines at a time. On SWE-bench Lite the authors compared windows of 30 lines, 100 lines and the entire file. The 100-line version solved the most issues in that comparison.

For this particular bug I’d open one window around the code that matches comments. I want to see how the expression is built and who uses it. If the caller is several hundred lines away I’d jump there and skip everything in between.

## For this bug, I’d start with a fixed workflow

Agentless first narrows the search to likely files, then to functions and specific lines. It generates candidate patches and uses a reproduction case and existing tests to choose one. That’s where I’d start here. The report gives me a two-line example with a clear expected result. Once the comment checker turns up, there’s a straightforward next step. Try a patch and rerun the example.

I’d add one more case. If `???` is the only configured tag, should `# ???+: check this too` produce a warning? SWE-agent’s patch accepts any non-word character after the tag, including `+`. The merged fix accepts whitespace, a colon, or the end of the string. Both repairs pick up `# ???:` again. The added case tells them apart. I’d rather have that test before asking for another round of patches.

![Pylint 2.12.2 flags only YES. The agent flags all three. The merged fix skips the marker with a plus sign.](./assets/note-markers.svg 'A check means Pylint reports the comment. Only the three question marks are configured in the last column. The extra plus sign separates the two patches.')

## Which decision would I hand over?

But say I run the example and both warnings show up. What patch am I supposed to write now? Maybe I installed the wrong version. Maybe a project setting overrode `--notes`. I’d let the agent use the output to decide whether to check the installation or go looking for a config file.

Either way, the checks are the same. Keep the warning for `YES`, catch `???` and let `???+` through when only `???` is configured. To compare the two approaches I’d run those checks on the same Pylint version before counting files opened or revisions needed.

Once I can see how the expression is built and where it’s used, the next thing I want to try fits in one character. A plus sign.
