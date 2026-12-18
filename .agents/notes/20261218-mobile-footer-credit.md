# 手机端页脚署名

Status: implemented

## 问题

页脚 `© 2027 Mordesu Studio` 与税号在竖屏手机上贴底、偏小，长行在窄屏有溢出风险；桌面横屏样式合适。另外手机滚到 Footer 视觉尽头时 `scrollProgress` 常仍低于桌面阈值 0.72，署名一直 `opacity: 0`。

## 决定

仅在 `max-width: 768px` 调整 `#footer-credit`：加左右宽度上限与 `safe-area-inset-bottom`，允许换行，略提高字号并收紧字距。手机在 Footer 可见且 `scrollProgress > 0.22`（或全局进度 `> 0.82`）时显示署名；桌面仍用 `0.72`。
