# Navigation Configuration Format Standard

本文档定义了导航配置文件的统一格式规范。

## 字段顺序规范

所有导航配置文件应按照以下顺序排列字段：

1. **基础配置**（必需）
   - `type` - 导航类型
   - `position` - 导航位置
   - `defaultPage` - 默认页面ID

2. **尺寸配置**（可选）
   - `width` - 导航容器宽度
   - `height` - 导航容器高度

3. **样式配置**（可选）
   - `background` - 背景配置（字符串或对象）
   - `padding` - 内边距
   - `border` - 边框配置

4. **布局配置**（可选）
   - `alignment` - 对齐配置

5. **类型特定配置**（根据type选择）
   - `buttonStyle` - 按钮样式（type为buttons时）
   - `tabStyle` - 标签样式（type为tabs时）
   - `customContent` - 自定义HTML内容（type为custom时）

## 配置格式示例

### Buttons 导航

```json
{
  "type": "buttons",
  "position": "top-center",
  "defaultPage": "page1",
  "background": "#f0f0f0",
  "padding": "16px",
  "alignment": {
    "horizontal": "center",
    "vertical": "center",
    "gap": "12px"
  },
  "buttonStyle": {
    "size": "medium",
    "type": "default",
    "variant": "default",
    "shape": "round",
    "color": "#ffffff",
    "activeColor": "#1890ff",
    "textColor": "#333333",
    "activeTextColor": "#ffffff",
    "borderColor": "#d9d9d9",
    "activeBorderColor": "#1890ff",
    "padding": "8px 20px",
    "fontSize": "14px",
    "fontWeight": 500,
    "borderRadius": "6px",
    "boxShadow": "0 2px 4px rgba(0,0,0,0.1)",
    "activeBoxShadow": "0 4px 8px rgba(24,144,255,0.3)",
    "hover": {
      "backgroundColor": "#e6f7ff",
      "textColor": "#1890ff",
      "borderColor": "#1890ff",
      "transform": "translateY(-2px)",
      "boxShadow": "0 4px 8px rgba(0,0,0,0.15)"
    }
  }
}
```

### Tabs 导航

```json
{
  "type": "tabs",
  "position": "top-center",
  "defaultPage": "page1",
  "background": "#ffffff",
  "padding": "0 16px",
  "border": {
    "width": "1px",
    "color": "#e8e8e8",
    "radius": 0
  },
  "alignment": {
    "horizontal": "left",
    "vertical": "center",
    "gap": "0px"
  },
  "tabStyle": {
    "type": "line",
    "size": "large",
    "color": "#ffffff",
    "activeColor": "#1890ff",
    "textColor": "#666666",
    "activeTextColor": "#1890ff",
    "borderColor": "#e8e8e8",
    "activeBorderColor": "#1890ff",
    "padding": "16px 24px",
    "fontSize": "15px",
    "fontWeight": 500,
    "borderRadius": "0px"
  }
}
```

### Custom 导航

```json
{
  "type": "custom",
  "position": "top-center",
  "defaultPage": "page1",
  "background": "#ffffff",
  "padding": "16px",
  "customContent": "<div>...</div>",
  "buttonStyle": {
    "size": "medium",
    "type": "default",
    "variant": "default",
    "shape": "square",
    "color": "#ffffff",
    "activeColor": "#1890ff",
    "textColor": "#333333",
    "activeTextColor": "#ffffff",
    "borderColor": "#d9d9d9",
    "activeBorderColor": "#1890ff",
    "padding": "10px 20px",
    "fontSize": "14px",
    "fontWeight": 500,
    "borderRadius": "4px"
  }
}
```

## 背景配置格式

导航背景支持三种格式：

### 1. 字符串格式（颜色或SVG data URI）

```json
{
  "background": "#f0f0f0"
}
```

或

```json
{
  "background": "data:image/svg+xml;base64,..."
}
```

### 2. 对象格式 - 渐变

```json
{
  "background": {
    "gradient": {
      "type": "linear",
      "colors": ["#667eea", "#764ba2"],
      "angle": 90
    }
  }
}
```

### 3. 对象格式 - 图片

```json
{
  "background": {
    "image": {
      "url": "https://example.com/image.jpg",
      "size": "cover",
      "position": "center",
      "repeat": "no-repeat"
    },
    "opacity": 0.9
  }
}
```

## 边框配置格式

```json
{
  "border": {
    "width": "1px",
    "color": "#e8e8e8",
    "radius": 0
  }
}
```

## 对齐配置格式

```json
{
  "alignment": {
    "horizontal": "center",
    "vertical": "center",
    "gap": "12px",
    "wrap": false
  }
}
```

### horizontal 可选值
- `left` / `flex-start`
- `center`
- `right` / `flex-end`
- `space-between`
- `space-around`
- `space-evenly`

### vertical 可选值
- `top` / `flex-start`
- `center`
- `bottom` / `flex-end`
- `stretch`

## 注意事项

1. **字段顺序**：严格按照上述顺序排列字段，提高可读性
2. **JSON格式**：确保所有配置文件都是有效的JSON格式
3. **默认值**：不需要的字段可以省略，系统会使用默认值
4. **类型一致性**：相同类型的配置应使用相同的字段顺序和格式

