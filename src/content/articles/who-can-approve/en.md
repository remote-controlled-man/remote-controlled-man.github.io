---
date: 2026-11-28
title: The tests pass. Who can approve the patch?
summary: A PR changes after approval. I’d check which revision was tested, what the reviewer saw, and who needs to look again.
sources:
  - title: SWE-Team-Bench (arXiv v1)
    url: https://arxiv.org/abs/2611.38759v1
    date: 2026-11-28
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

Say I have a PR to fix an export error. When the date is missing, the export should leave the field blank. When someone enters an invalid date, it should still report an error. The first patch only touches the export code. A maintainer reviews it and clicks Approve.

Later, I ask an agent to add a test for the missing date. It also moves the handling into the shared date parser, where invalid dates now come back as blank. I push the new commit. The PR still shows a green check and the earlier approval. Before merging, I’d check which version each of those actually goes with.

## Which commit got the green check?

Call the commit the maintainer reviewed `A` and the new tip of the PR `B`. I’d open the run details from **Checks** to see what CI checked out. A run’s finish time can be misleading. If someone reran the checks for `A`, the result might have appeared after `B` was pushed.

Sometimes the SHA in the log is different from `B`. A GitHub Actions workflow triggered by `pull_request` can use a temporary merge commit, so the run tests the PR together with the target branch. I’d check that the merge uses `B` and see which revision of the target branch went into it. If that branch gets its own change to date parsing afterward, I’d rerun the checks against the new merge result.

Even with a green run for `B`, I’d look at the tests for the changed behavior. The missing date can now be exported. I’d also want a test that gives the parser an impossible date, like November 31, and checks that it still raises an error. If a test used to expect an error and now expects a blank, the green check tells me the behavior and the test changed together.

## What did the maintainer approve?

I’d find the commit associated with the approval in the PR’s review history. GitHub’s review API includes a `commit_id` if I need to verify it. With `A` in hand, I’d look at the diff from `A` to `B`. The maintainer first reviewed what the export does with a missing date. The new patch touches a shared parser and can affect anything else that calls it.

![In this example A has approval and B has passing CI. November 31 raises an error on A but silently becomes empty on B.](./assets/review.svg 'Assume CI really did run on B. The same invalid date exposes the change the reviewer never saw on A.')

If the only change is a typo in the docs, I’d confirm that in the diff and follow the repo’s rules. When the patch changes behavior, updates what a test expects, or reaches into another module, I’d ask the relevant maintainer for another look. They can start with what changed since the last review. Here I’d ask them to check who else calls the parser and what those callers expect when a date is invalid.

Whose approval counts depends on the rules for the target branch. A repo can dismiss approvals when the diff changes, or require someone other than the last person to push to approve the latest reviewable push. If the repo requires code owner review and the new diff touches a file owned by another team, I’d ask that team to look. The approval for `A` can still be visible while those questions are open.

I thought of this reading November’s SWE-Team-Bench preprint. Some agent teams finished the review and approval process and still produced patches that failed upstream verification. Some patches passed upstream verification without making it through the approval process. On this PR, I’d keep two links handy. One goes to the checks for the latest changes. The other goes to the review that covers those changes.

For the export fix, I’d add the invalid-date test, fix the parser in commit `C`, and send the reviewer the diff from `A` to `C` with the checks for `C`. I’d give them a place to start. Missing dates stay blank, invalid dates still raise an error, and the shared parser is the part I’d like them to look at again.
