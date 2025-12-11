# Background SVG Support

## 概述

所有background配置字段现在都支持SVG图像，包括：
- 字符串类型的background（直接支持SVG data URI）
- 对象类型的background（通过image.url支持SVG）
- containerStyle.backgroundImage（支持SVG URL和data URI）

## 支持的Background字段

### 1. Dashboard Container Background

```json
{
  "container": {
    "background": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwN2NmZiIvPjwvc3ZnPg=="
  }
}
```

### 2. Header Background

```json
{
  "header": {
    "background": {
      "image": {
        "url": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100' height='100' fill='%23007cff'/></svg>",
        "size": "cover",
        "position": "center",
        "repeat": "no-repeat"
      }
    }
  }
}
```

### 3. Navigation Background

```json
{
  "navigation": {
    "background": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwN2NmZiIvPjwvc3ZnPg=="
  }
}
```

### 4. Page Background

#### 字符串类型（简单SVG data URI）

```json
{
  "pages": [
    {
      "id": "page-1",
      "background": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwN2NmZiIvPjwvc3ZnPg=="
    }
  ]
}
```

#### BackgroundConfig类型（复杂配置）

```json
{
  "pages": [
    {
      "id": "page-1",
      "background": {
        "type": "image",
        "containerStyle": {
          "backgroundImage": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwN2NmZiIvPjwvc3ZnPg==",
          "backgroundSize": "cover",
          "backgroundPosition": "center",
          "backgroundRepeat": "no-repeat"
        }
      }
    }
  ]
}
```

### 5. Global Background

```json
{
  "globalBackground": {
    "type": "image",
    "containerStyle": {
      "backgroundImage": "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\"><rect width=\"100\" height=\"100\" fill=\"%23007cff\"/></svg>')",
      "backgroundSize": "cover",
      "backgroundPosition": "center"
    }
  }
}
```

### 6. Panel Plugin Background

```json
{
  "plugins": [
    {
      "id": "panel-1",
      "type": "presentation",
      "pluginId": "panel",
      "config": {
        "background": {
          "image": {
            "url": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwN2NmZiIvPjwvc3ZnPg==",
            "size": "cover"
          }
        }
      }
    }
  ]
}
```

## SVG格式支持

### 1. Base64编码的Data URI

```
data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwN2NmZiIvPjwvc3ZnPg==
```

### 2. URL编码的Data URI

```
data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><rect width='100' height='100' fill='%23007cff'/></svg>
```

### 3. 外部SVG URL

```
https://example.com/background.svg
```

### 4. 相对路径SVG文件

```
/assets/backgrounds/pattern.svg
```

## 使用示例

### 示例1：渐变SVG背景

```json
{
  "header": {
    "background": {
      "image": {
        "url": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><defs><linearGradient id='grad' x1='0%' y1='0%' x2='100%' y2='100%'><stop offset='0%' style='stop-color:%23ff6b6b;stop-opacity:1' /><stop offset='100%' style='stop-color:%234ecdc4;stop-opacity:1' /></linearGradient></defs><rect width='100' height='100' fill='url(%23grad)'/></svg>",
        "size": "cover",
        "repeat": "no-repeat"
      }
    }
  }
}
```

### 示例2：图案SVG背景

```json
{
  "pages": [
    {
      "id": "page-1",
      "background": {
        "type": "image",
        "containerStyle": {
          "backgroundImage": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTAgMGg0MHY0MEgweiIgZmlsbD0iI2Y1ZjVmNSIvPjxwYXRoIGQ9Ik0wIDBoMjB2MjBIMHoiIGZpbGw9IiNmZmYiLz48L3N2Zz4=",
          "backgroundSize": "40px 40px",
          "backgroundRepeat": "repeat"
        }
      }
    }
  ]
}
```

### 示例3：响应式SVG背景

```json
{
  "globalBackground": {
    "type": "image",
    "containerStyle": {
      "backgroundImage": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><rect width='100' height='100' fill='%23f0f0f0'/><circle cx='50' cy='50' r='30' fill='%23e0e0e0'/></svg>",
      "backgroundSize": "cover",
      "backgroundPosition": "center"
    }
  }
}
```

## 注意事项

1. **Data URI大小限制**：虽然支持data URI，但建议对于大型SVG使用外部URL或文件路径
2. **编码方式**：Base64编码通常比URL编码更紧凑，但URL编码更易读
3. **浏览器兼容性**：所有现代浏览器都支持SVG作为background-image
4. **性能考虑**：SVG背景通常比位图更轻量，但复杂的SVG可能影响渲染性能
5. **响应式设计**：使用`viewBox`和`preserveAspectRatio`属性可以让SVG更好地适应不同尺寸

## 技术实现

所有background字段的处理都通过以下方式支持SVG：

1. **字符串类型**：直接赋值给CSS `background`属性，支持SVG data URI
2. **对象类型**：通过`generateMultiLayerBackground`函数处理，`image.url`支持SVG URL和data URI
3. **containerStyle.backgroundImage**：直接赋值给CSS `background-image`属性，支持SVG URL和data URI

SVG图像与普通图像使用相同的处理逻辑，无需特殊处理。
