# CleanRoom 金网两侧文案

Status: implemented

## 问题

CleanRoom 六边形金网左右原来是 `// THE ART ->` 和一段 UI/UX 实验说明。要换成工作室表述。

## 决定

内容放在 `src/content.mjs`：`labHeadline` 给左侧 Element_15，`labBody` 给右侧 Element_20。构建写入 UIL 文本字段。右侧略加宽、收紧行距，让三行标题不折断。镜头、材质和六边形中心 D 不动。
