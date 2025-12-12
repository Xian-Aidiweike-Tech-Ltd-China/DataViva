# SVG Background Test

## 测试目的

测试header中使用SVG作为background的功能。

## 配置说明

- `background.image.url`: 使用SVG data URI（URL编码格式）
- SVG包含渐变效果（linearGradient）
- 从红色(#ff6b6b)渐变到青色(#4ecdc4)

## 预期结果

- Header背景应该显示SVG渐变效果
- 渐变应该从左上角到右下角
- 背景应该覆盖整个header区域
