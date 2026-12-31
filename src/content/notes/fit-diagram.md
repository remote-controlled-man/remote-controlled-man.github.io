---
date: 2026-12-31
link:
  url: /blog/github-pages-ci/
  label:
    en: Ten minutes in GitHub Actions, seven seconds to deploy
    zh: 发个静态网站等了十分钟，真正发布只用了七秒
---

## All 364 tests passed. Then I tapped “Fit diagram”

I added tap-to-zoom to the diagrams on my blog. Some of the labels are tiny on a phone. Tap the diagram, pan around, then tap a button to see the whole thing again.

All 364 browser tests passed. The site went live.

I used Playwright to emulate a phone in WebKit. Starting on the Chinese version of the site, I went in through the arcade menu, opened a post, scrolled to the last diagram and zoomed in. Then I tapped the button to fit it back on screen.

I started with a diagram 326 pixels wide. I got 244 back.

I switched to English and lost another 50.

I could’ve sworn I’d written a test for exactly this. I dug it up. Sure enough, it checked that the diagram went back to its original width.

The test opened the post directly, zoomed in on the first diagram and tapped the image again to zoom out. I’d taken a different way in, picked a different diagram and used the button next to it.

Then I found another bug. Follow a link under “Related posts” from one post to the next, press B to go back, and somehow you’re back at the list of posts.

That one was on the test.

I’d told it to find a link to the second post and click it. Locally, the first post loaded so fast it was already open by the time the test went looking. On the live site, the test found the link just fine. Right there in the list, while the first post was still loading.

Of course B took it back to the list. It had never even opened the first post.

I fixed the layout and the test, then ran the suite again. All 364 tests passed. Looked familiar.

I’ve since added a step to GitHub Actions. After each deploy it fetches a few pages, scripts and stylesheets from the live site, along with the commit ID, and compares them with what I just built.

First run, 25 files in 0.62 seconds.

So now I know the version I shipped is the one I tested.

To find out if it works, I’ll have to tap a few more things.

## 364 个测试都过了，我又点了一下「查看全图」

最近给自己的博客加了个图片放大的功能。有些图在手机上看不清，点一下放大，左右划着看，看完再缩回去。

364 个浏览器测试全部通过，顺利上线。

上线后，我用 Playwright 的移动端 WebKit 模拟手机浏览，从街机菜单进去，打开一篇文章，翻到最后一张图，放大，再点「查看全图」。

原来 326 像素宽的图，缩回来只剩 244 了。

切到英文版，还能再瘦 50 像素。

我记得自己明明写了个测试，专门检查图片缩回来以后跟原来是不是一样宽。翻出来一看，确实写了。只不过测试是直接打开文章，点第一张图，放大，再点图片缩回去。

我走的是另一个入口，点的是另一张图，最后按的还是旁边那个按钮。

顺着往下查，又发现一个问题。从文章末尾的「相关文章」点进第二篇，按 B 返回，居然直接回到了文章列表。

这回倒是冤枉网站了。

测试写的是找到第二篇文章的链接，点进去。本地加载快，第一篇文章早就打开了。到了线上，第一篇还没加载完，测试就已经在列表里找到了第二篇的链接。

第一篇压根没进去，按返回当然回列表。

修完这两个问题，重新跑了一遍。364 个测试，全部通过。跟修之前一模一样。

后来我又给 GitHub Actions 加了一步，部署完去正式站取几个页面、脚本和样式文件，连同版本号一起，跟刚刚构建出来的文件逐个比对。

第一次跑，25 个文件，花了 0.62 秒。

现在我能确定，线上发的确实是我刚刚测过的那一版。

至于那一版有没有问题，还是得多点几下。
