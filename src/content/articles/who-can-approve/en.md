---
date: 2026-12-01
related: [agent-next-change, github-pages-ci]
title: The PR changed after review. What did we actually approve?
summary: November 31 raised an error when the maintainer clicked Approve. Now it exports as a blank cell.
sources:
  - title: SWE-Team-Bench (arXiv v1)
    url: https://arxiv.org/abs/2611.38759v1
    date: 2026-12-01
  - title:
      en: GitHub Actions — Pull request workflows
      zh: GitHub Actions 的 PR 工作流
    url: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request
  - title:
      en: GitHub REST API — List pull request reviews
      zh: GitHub REST API 查询 PR 评审记录
    url: https://docs.github.com/en/rest/pulls/reviews#list-reviews-for-a-pull-request
  - title:
      en: GitHub — Required reviews on protected branches
      zh: GitHub 受保护分支的评审要求
    url: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-pull-request-reviews-before-merging
---

November 31 is a handy date for testing a pull request that already has an approval.

Take a spreadsheet export. A missing date should leave the cell blank. An impossible date should still raise an error. The first patch only changes the export code. A maintainer tries November 31, gets the error and clicks Approve.

Now ask an agent to add a test for the missing date. While it’s there, it moves the handling into a shared parser. Try November 31 again and out comes a blank cell.

The tests are green and the approval is still there. Did the test runner and the maintainer even see the same code?

## Which commit got the green check?

Call the revision the maintainer reviewed `A` and the latest push `B`. Open **Checks** and see which code the tests actually ran against. If someone just reran the checks for `A`, the freshest result on the page could be for the older code.

Sometimes the SHA in the log is different from `B`. A GitHub Actions workflow triggered by `pull_request` can use a temporary merge commit, so the run tests the PR together with the target branch. I’d check that the merge uses `B` and see which revision of the target branch went into it. If that branch gets its own change to date parsing afterward, I’d rerun the checks against the new merge result.

![PR head B combined with main at T1 produces merge commit M1. The same B combined with T2 produces M2.](./assets/merge-base.svg 'Solid lines trace the PR head. Dashed lines trace main. If main advances from T1 to T2, passing checks on M1 tell me nothing certain about M2.')

Even if the checks ran on `B`, my new test only asked whether I could export a missing date. I’d go looking for the test that used to expect an error on an impossible date. If it now expects a blank cell, the green check makes perfect sense. The code and the test changed their minds together.

## How much did the reviewer see?

I’d find the approval in the review history and use the review API’s `commit_id` if I needed to check the revision. Now I can read just the diff from `A` to `B`. The maintainer reviewed a change to one export. The new code could affect every caller of the parser.

![In this example A has approval and B has passing CI. November 31 raises an error on A but silently becomes empty on B.](./assets/review.svg 'Assume CI really did run on B. The same invalid date exposes the change the reviewer never saw on A.')

Whose approval counts depends on the rules for the target branch. A repo can dismiss approvals when the diff changes, or require someone other than the last person to push to approve the latest reviewable push. If the repo requires code owner review and the new diff touches a file owned by another team, I’d ask that team to look. The approval for `A` can still be visible while those questions are open.

Would I merge it? For a typo in the docs, I’d check the diff and follow the repository rules. Here the parser is shared and an invalid date has silently become a valid export. Even if the merge button lit up, I’d want another pair of eyes on it.

The SWE-Team-Bench preprint had examples in both directions. Some patches cleared review and failed upstream verification. Others passed verification without the required approval.

For this PR I’d make sure the test for November 31 expects an error, fix the bug in `C`, and send the reviewer two links. One to the checks for `C`, one to the diff from `A` to `C`. I’d leave a short note with them.

> Missing dates stay blank. Invalid dates still raise an error. This now touches the shared parser. Could you take another look at the other callers?
