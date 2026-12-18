# CleanRoom 金网不再跳转

Status: implemented

## 问题

原版 CleanRoom 在 `layers.hit` 上挂了 Interaction3D，点击会 `open("https://atlab.io","_self")`。用户只要看这块金网，不要被带走。

## 决定

不改原模块。`src/lab-no-link.js` 每帧清掉 `layers.hit` 的 `__clickCallback` 和 SEO 链接，悬停动效保留。
