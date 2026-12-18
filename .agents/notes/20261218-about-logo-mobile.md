# 手机端 About 三维标志改二维图

Status: reverted

## 问题

About 中央的折射三维标志在竖屏手机上偏重。曾换成同造型静态图。

## 决定

用户要求恢复手机端三维标志。已移除 `about-logo-mobile.js` 接入与构建产物引用；About 在手机与桌面均继续使用原网格与 AboutLogoShader。
