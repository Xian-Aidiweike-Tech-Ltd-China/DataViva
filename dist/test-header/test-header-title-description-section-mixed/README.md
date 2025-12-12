# Title in Left, Description in Right

## 测试目的

测试title和description分别配置在不同section显示的功能。

## 配置说明

- `titleSection: "left"` - Title显示在left section
- `descriptionSection: "right"` - Description显示在right section
- Left section使用flex布局，垂直排列
- Right section使用flex布局，垂直排列，右对齐

## 预期结果

- Title显示在header的left section，左对齐
- Description显示在header的right section，右对齐
- Center section为空（除非有其他内容）
