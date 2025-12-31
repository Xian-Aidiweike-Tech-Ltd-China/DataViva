# Title and Description in Center (Default)

## 测试目的

测试默认行为：title和description在center section显示。

## 配置说明

- `titleSection: "center"` - Title显示在center section（默认值）
- `descriptionSection: "center"` - Description显示在center section（默认值）
- Center section使用flex布局，垂直排列，居中对齐

## 预期结果

- Title和Description都应该显示在header的center section
- Title在上，Description在下
- 居中对齐显示
- 这是默认行为，即使不配置`titleSection`和`descriptionSection`也应该如此
