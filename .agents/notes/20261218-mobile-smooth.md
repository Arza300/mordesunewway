# 手机端滚动顺滑

Status: implemented

## 问题

竖屏手机滚动时出现卡顿和掉帧。桌面横屏可接受。

## 决定

仅手机布局启用性能层：`mobile-smooth.js` 限制 WebGL DPR 并减弱 MouseFluid；`jelly-stars` / `work-stars` 降低粒子数；`glass-column` 降低螺旋分段；`code-field` 用 1× DPR、更少列并隔帧绘制；`hide-chrome` / `mobile-wordmark` / `footer-credit` / `memory-video` 降低每帧工作。桌面路径与参数保持原样。
