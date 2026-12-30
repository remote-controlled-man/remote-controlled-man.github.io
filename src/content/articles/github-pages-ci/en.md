---
date: 2026-12-25
title: Ten minutes in GitHub Actions, seven seconds to deploy
summary: All four WebKit jobs hit the cache. The deploy took 25 seconds longer. I opened both logs and searched for Unpacking.
sources:
  - title:
      en: The original workflow · 10m 07s
      zh: 原来的工作流 · 10 分 07 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51384520919
  - title:
      en: Four parallel jobs · 5m 32s
      zh: 四种浏览器并行 · 5 分 32 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51495193612
  - title:
      en: Splitting WebKit into shards · 4m 06s
      zh: WebKit 分片 · 4 分 06 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51514387788
  - title:
      en: Changes to rendering and asset loading · 3m 24s
      zh: 优化绘制和资源加载 · 3 分 24 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51533004056
  - title:
      en: The WebKit job that spent 100 seconds downloading 221 MB
      zh: 下载 221 MB 花了 100 秒的那组 WebKit 任务
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51552927864/job/159329483928
  - title:
      en: First run, empty cache · 3m 08s
      zh: 首次建立安装包缓存 · 3 分 08 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51602029839
  - title:
      en: Same commit, four cache hits · 3m 33s
      zh: 同一提交，四组缓存全部命中 · 3 分 33 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51602646745
  - title:
      en: First run with the Playwright image · 2m 44s
      zh: 首次使用 Playwright 官方镜像 · 2 分 44 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51759177340
  - title:
      en: Running Playwright in Docker
      zh: Playwright 官方 Docker 文档
    url: https://playwright.dev/docs/docker
  - title:
      en: The run that published this post · 38s
      zh: 发布这篇文章的运行记录 · 38 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51918219519
  - title:
      en: Installing 275 packages on a cache miss
      zh: 一次 npm 缓存未命中时的安装记录
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/51267776363/job/158364975682
  - title:
      en: The full run before the Wiki fix · 3m 04s
      zh: 修复 Wiki 之前的完整部署 · 3 分 04 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/52251741029
  - title:
      en: The Wiki fix and the stalled npm cache download · 3m 24s
      zh: 修复 Wiki 时 npm 缓存下载停滞 · 3 分 24 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/52750399342
  - title:
      en: First full run with npm caching disabled · 3m 05s
      zh: 关闭 npm 缓存后的首次完整部署 · 3 分 05 秒
    url: https://github.com/remote-controlled-man/remote-controlled-man.github.io/actions/runs/52752982289
  - title:
      en: What setup-node caches
      zh: setup-node 的缓存范围和配置
    url: https://github.com/actions/setup-node#caching-global-packages-data
---

I pushed a small change to my personal site the other day and waited ten minutes for it to go live.

Astro builds the site into a bunch of static files. GitHub Pages serves them. There’s no database and no application server. Ten minutes seemed a bit much.

I opened the GitHub Actions log. The whole run had taken 10 minutes and 7 seconds. The step called `Deploy to GitHub Pages` had taken 7 seconds.

Where did the other ten minutes go?

## How did a personal site end up with 304 tests?

I did this to myself.

I wanted somewhere to put my writing and a short bio. Then I got bored and built an arcade version. It boots up. You can change the little guy’s outfit, switch between day and night, and watch boats cross Victoria Harbour outside the window. Pick a film off the shelf and a projector starts up.

That gave me a lot of surprisingly fiddly things to get right.

Say you open a post and switch to Chinese before the text loads. Should you land on the Chinese version of that post, or back on the list of posts in Chinese? What if you hit Back while a game cartridge is still sliding into the slot? Do you get the eject animation, or does the window just close?

I got tired of clicking through all of that after every change, so I started writing Playwright tests. By then I had 76 scenarios, each running in Chromium, Firefox, desktop WebKit and mobile WebKit. That’s 304 tests.

The site was getting more fun to play with and decidedly less fun to deploy.

## Where the ten minutes went

I pulled the main steps out of that run.

| Step                      |  Time |
| :------------------------ | ----: |
| Install dependencies      |    3s |
| Checks, build, unit tests |   11s |
| Browsers and libraries    |   57s |
| Playwright tests          | 8m21s |
| GitHub Pages deploy       |    7s |

I didn’t bother opening my Astro config after that.

Playwright could already run tests in parallel, but all four browser projects were sharing two workers on one machine. GitHub Actions could give me several machines. Why was I making do with one?

I split the build and the browser tests into separate jobs. The build runs once and uploads the output to Actions. Four browser jobs each download a copy and run their own tests. Once all four pass, Pages can publish the site.

I cared about the “once” part. I wanted to ship the exact files the browsers had just tested.

**The first run took 5 minutes and 32 seconds.**

That nearly cut the wait in half. It also made it very easy to see what I was waiting for next.

## Everyone’s waiting for WebKit

Here’s how long each job took on that first parallel run, including setup.

| Browser        | Job time |
| :------------- | -------: |
| Chromium       |    1m34s |
| Firefox        |    1m35s |
| Mobile WebKit  |    4m04s |
| Desktop WebKit |    4m47s |

By the time Firefox finished, I still had over three minutes to wait for WebKit.

I could have made Chromium twice as fast and the site wouldn’t have gone live a second sooner.

So I split desktop and mobile WebKit in half, 38 tests per job. Playwright already has a `--shard` flag. Here’s what that looks like for desktop WebKit.

```bash
npx playwright test --project=webkit --shard=1/2
npx playwright test --project=webkit --shard=2/2
```

That gave me six jobs running in parallel.

![One machine ran all 304 tests. With six jobs, Chromium and Firefox run 76 each, and the two desktop and two mobile WebKit shards run 38 each.](./assets/browser-jobs.svg 'The same 304 tests both ways. The six jobs in the lower half of the diagram all get the same dist/ folder. Pages waits for the last one to pass.')

I also took a look at what the tests were doing. The cartridge animation on the Life page lasts about a second. The assertion that waited for it to finish would check less and less frequently. Sometimes the cartridge was already in and the test was still asleep.

I changed those checks to poll every 100 milliseconds. The animation still plays all the way through, and the test has the same timeout.

That run took 4m 06s. A few more changes to how WebKit paints on Linux and when the site loads artwork that’s still out of view got it down to 3m 24s.

I was pretty happy to leave it there. A few deploys later, one took 4m 34s.

## A hundred seconds for 221 MB

This time the delay was in the install step.

WebKit needs a fair bit of software on Ubuntu, including fonts, audio and video codecs, and graphics libraries. Playwright gives you a handy command to get everything set up.

```bash
npx playwright install --with-deps webkit
```

The catch is that every fresh GitHub Actions runner has to do it all over again.

I opened the four WebKit logs side by side. Each machine had downloaded 221 MB of Ubuntu packages. One took 3 seconds. The others took 15, 38 and 100 seconds.

This was the line on the slowest machine.

```text
Fetched 221 MB in 1min 40s (2221 kB/s)
```

The WebKit browser itself took about two seconds to download.

That looked like an obvious place for a cache. Four machines were fetching pretty much the same files on every deploy. Why not save a copy and let them share it?

## Four cache hits and a 25-second slowdown

I set up a shared GitHub Actions cache for the four jobs.

It held just the Ubuntu `.deb` files. I keyed it by runner image, CPU architecture and Playwright version. One job could save the cache. The other three could only read it.

Packages can change between runs, so on a hit I refreshed the package index and checked each file’s version and SHA-256 against it. APT would fetch anything missing or out of date.

Then I ran the full workflow twice on the same commit. The first run would fill the cache. The second would tell me how much time I’d saved. For the setup time, I averaged the time spent on system dependencies across the four WebKit jobs.

| Metric       |     Run 1 |     Run 2 |
| :----------- | --------: | --------: |
| Cache hits   |       0/4 |       4/4 |
| From Ubuntu  |    884 MB |       0 B |
| Avg. setup   |     41.5s |     43.5s |
| Tests passed |       352 |       352 |
| **Total**    | **3m08s** | **3m33s** |

I’d added tests for slow page loads and clicks in quick succession by this point, bringing both runs to 352 tests.

All four WebKit jobs printed these two lines on the second run.

```text
Reusing 228 verified Ubuntu packages.
Need to get 0 B/221 MB of archives.
```

The cache worked.

So where did the time go?

### What exactly had I cached?

I picked the same job in each run, the first desktop WebKit shard, and read through the install logs again.

On the first run, with an empty cache, the Ubuntu mirror had served all 221 MB in 3 seconds.

On the second, restoring the cache took 4 seconds. Refreshing the package index and checking the files took another 9. I was already 13 seconds in.

Then I searched both logs for `Unpacking`.

**228 matches in each.**

Even the first one was identical.

```text
Unpacking fonts-ipafont-gothic ...
```

Every font, shared library and codec still had to be unpacked and installed.

I checked the timestamps from the first `Unpacking` line to the last `Processing triggers` line. About 15 seconds the first time. About 33 seconds the second.

I’d seen 221 MB in the log and started thinking of ways to avoid downloading 221 MB. With the cache in place, the files still had to make their way from GitHub to a fresh machine. Then I had to check them. On a good day the Ubuntu mirror could deliver the lot in less time than it took me to do either of those things.

I wouldn’t pin all 25 extra seconds on the cache. The build jobs alone were 7 seconds apart, and the same installation work took different amounts of time on different machines. The slowest job in the first run, the second mobile WebKit shard, actually finished 6 seconds faster the next time. Now everyone was waiting for the first desktop shard.

On another 100-second download day, I’d probably have been glad to have that cache.

Still, every new machine had to install the same 228 packages. Now I had a cache to maintain, too.

## Could I get a machine with all of that installed?

I tried the official Playwright Docker image. Microsoft ships it with the browsers and their system dependencies already installed. I could still run `npm ci` for the project as usual.

The site was on Playwright 1.57.0. The matching Ubuntu 24.04 image was this one.

```yaml
container: mcr.microsoft.com/playwright:v1.57.0-noble
```

I used it for the four WebKit jobs. Chromium and Firefox were quick enough to install on the runner, so I left them alone.

I had my doubts. I’d just spent all that time worrying about 221 MB, and now I was about to pull nearly 895 MB of compressed image layers. Two of the browsers in there wouldn’t even get used.

On the first run, initializing the four containers took 17, 18, 25 and 30 seconds. That’s 22.5 seconds on average.

This time I could leave out `playwright install --with-deps` entirely.

![A cache hit still requires checking and installing the packages. The Docker image contains WebKit and its system libraries, ready to use once the container starts.](./assets/webkit-setup.svg 'Across four jobs, restoring, checking and installing took 43.5 seconds on average. Pulling the image and starting the container took 22.5. Both still need npm ci.')

For a fairer comparison I went back and timed each WebKit job from the moment it started to the start of the test step. That counts the image pull, project dependencies, and downloading and unpacking the site.

| Setup            | Avg. wait |
| :--------------- | --------: |
| Empty cache      |     55.5s |
| Cache hit        |       57s |
| Playwright image |     35.5s |

All 352 browser tests passed on the first try. The whole deploy took **2 minutes and 44 seconds**.

My favourite part was deleting the script I’d written to restore the cache. Including the changes to the workflow and its tests, the repo got 89 lines shorter.

## Where I stopped

Here are the runs I’ve been talking about, in order.

| Run                    |  Total |
| :--------------------- | -----: |
| Original workflow      | 10m07s |
| Four parallel jobs     |  5m32s |
| WebKit shards, polling |  4m06s |
| Rendering and images   |  3m24s |
| Slow download          |  4m34s |
| Fill the cache         |  3m08s |
| Cache hit              |  3m33s |
| Playwright image       |  2m44s |

Each row is a single run. The site changed along the way, I added tests, and the runners varied. I can’t use this table to put an exact number on what each change saved.

Looking back, the biggest drop came from a pretty ordinary change. I took the tests that had been sharing one machine and gave them a few more.

The cache got a lot more of my attention. What went into the key? Who got to write to it? What if a package went stale? In the end I deleted the code that answered all three questions.

Next time I see a big download in a log, I’ll try to ask myself one thing first. **If every file were already here, how much work would I still have left to do?**

For this site, two minutes and change is plenty fast enough.

Besides, when all I do is write a post and add a couple of illustrations, the workflow takes a shorter path for content changes. It doesn’t run any of those 352 browser tests.

After all that, I can finally get back to writing.

## Postscript

Once this post went live, I opened GitHub Actions again.

The commit had just four files in it, one Markdown file for each language and the two diagrams above. The content check took 4 seconds. GitHub Actions skipped all 352 browser tests. The whole run took **38 seconds**.

And `Deploy to GitHub Pages`? Still 7 seconds.

## Turning off npm caching

When I wrote about switching to the Playwright image, I said I could still run `npm ci` as usual. A few days later I went back to see how long “as usual” took.

I’d fixed some overlapping text on the Wiki page and added a test for it. One test across four browser configurations took me from 352 to 356. The deploy took 3 minutes and 24 seconds.

The slowest of those four new tests took a second. Meanwhile, the machine building the site spent 22 seconds restoring a 50 MB npm cache. I scrolled down a dozen lines in the download log and the number on the screen was still `84.1%`.

I found an older run with a cache miss. Same lockfile, same versions of Ubuntu and Node. It took `npm ci` 4.63 seconds to install 275 packages.

Back in the log for the Wiki fix, after those 22 seconds were up, `npm ci` took another 4.66 seconds.

This felt familiar. I’d had all 228 `.deb` files sitting on disk and still had to unpack and install them. Here, `setup-node` was saving the packages npm had downloaded. Each machine still had to build its own `node_modules`.

To be fair, the other six machines on that same run had restored the cache in a second or two. I’d picked the worst possible example.

I replaced `cache: npm` with `package-manager-cache: false` in both the build and browser jobs and left `npm ci` alone.

Seven machines install dependencies on every full run. One builds the site and six run browser tests. I compared the previous three full runs with caching on (21 jobs, including misses) with the first run with it off (7 jobs).

For each job, I added the time spent looking up and restoring the cache to the time for `npm ci`. Then I took the median for each group.

| Median (s)   | Cache on | Cache off |
| :----------- | -------: | --------: |
| npm ci alone |     3.82 |      4.44 |
| Total        |     5.95 |      4.44 |

Going by `npm ci` alone, I’d made things 0.62 seconds slower. But by the time that clock starts, the cache has already finished downloading.

All 356 tests passed on the first try. The deploy took **3 minutes and 5 seconds**. That’s 19 seconds quicker than the Wiki fix. Go back one more run and I’d deployed in 3 minutes and 4 seconds with caching on.

I can’t tell how much of those 19 seconds I saved by turning off the cache. For WebKit’s 228 packages I went looking for an image with everything preinstalled. For these 275 npm packages, I’ll take the five seconds and install them every time.
