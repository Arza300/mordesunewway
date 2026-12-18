# 首页单词停稳后加淡反射

Status: implemented

## 问题

MORDESU 是薄玻璃，折射到深色背景后字母几乎看不见。

## 决定

不改 `compiled.vs`、镜头或入场旋转。`src/wordmark-sheen.js` 在原片段末尾、`uVisible` 接近 1 时叠一层朝向相机的冷色反射，并在停稳后用约 1.7 秒从左到右掠过一次高光。离开首页再回来会再掠一次。`prefers-reduced-motion` 只保留静止反射。
