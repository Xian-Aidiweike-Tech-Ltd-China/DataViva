# Image SVG Support

## 概述

所有img标签和image配置现在都支持SVG图像，包括：
- Header logo (通过logo.src)
- DecorativePanel image content (通过content.value)
- 所有使用img标签的地方

## 支持的Image字段

### 1. Header Logo

```json
{
  "header": {
    "showLogo": true,
    "logo": {
      "src": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwIiBoZWlnaHQ9IjQwIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iNDAiIGZpbGw9IiMwMDdjZmYiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1zaXplPSIxOCIgZmlsbD0iI2ZmZiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkxvZ288L3RleHQ+PC9zdmc+",
      "alt": "Company Logo",
      "width": 120,
      "height": 40
    }
  }
}
```

### 2. DecorativePanel Image Content

```json
{
  "globalBackground": {
    "decorativePanels": [
      {
        "position": {
          "top": "10px",
          "left": "10px",
          "width": "200px",
          "height": "200px"
        },
        "content": {
          "type": "image",
          "value": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><circle cx='100' cy='100' r='80' fill='%23007cff'/><text x='100' y='100' font-size='24' fill='white' text-anchor='middle' dy='.3em'>Icon</text></svg>"
        }
      }
    ]
  }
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
https://example.com/logo.svg
```

### 4. 相对路径SVG文件

```
/assets/images/logo.svg
```

## 使用示例

### 示例1：SVG Logo with Gradient

```json
{
  "header": {
    "showLogo": true,
    "logo": {
      "src": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='40'><defs><linearGradient id='grad' x1='0%' y1='0%' x2='100%' y2='0%'><stop offset='0%' style='stop-color:%23ff6b6b;stop-opacity:1' /><stop offset='100%' style='stop-color:%234ecdc4;stop-opacity:1' /></linearGradient></defs><rect width='120' height='40' fill='url(%23grad)'/><text x='60' y='25' font-size='18' fill='white' text-anchor='middle' font-weight='bold'>Logo</text></svg>",
      "alt": "Company Logo",
      "width": 120,
      "height": 40
    }
  }
}
```

### 示例2：SVG Icon in DecorativePanel

```json
{
  "globalBackground": {
    "decorativePanels": [
      {
        "position": {
          "top": "20px",
          "right": "20px",
          "width": "64px",
          "height": "64px"
        },
        "content": {
          "type": "image",
          "value": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMzIiIGN5PSIzMiIgcj0iMjgiIGZpbGw9IiMwMDdjZmYiLz48cGF0aCBkPSJNMzIgMTZMMzIgNDhNMjAgMzJINDRNMTYgMzJIMTZNMzIgMTZMMzIgNDYiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSIzIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L3N2Zz4="
        }
      }
    ]
  }
}
```

### 示例3：响应式SVG Logo

```json
{
  "header": {
    "showLogo": true,
    "logo": {
      "src": "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 40' preserveAspectRatio='xMidYMid meet'><rect width='120' height='40' fill='%23007cff'/><text x='60' y='25' font-size='18' fill='white' text-anchor='middle' font-weight='bold'>Logo</text></svg>",
      "alt": "Company Logo",
      "style": {
        "width": "120px",
        "height": "auto",
        "maxWidth": "100%"
      }
    }
  }
}
```

### 示例4：外部SVG Logo

```json
{
  "header": {
    "showLogo": true,
    "logo": {
      "src": "https://example.com/logo.svg",
      "alt": "Company Logo",
      "width": 120,
      "height": 40
    }
  }
}
```

## 浏览器支持

所有现代浏览器都原生支持SVG在`<img>`标签中：

- ✅ Chrome/Edge (所有版本)
- ✅ Firefox (所有版本)
- ✅ Safari (所有版本)
- ✅ Opera (所有版本)

## 注意事项

1. **Data URI大小限制**：虽然支持data URI，但建议对于大型SVG使用外部URL或文件路径

2. **编码方式**：
   - Base64编码通常比URL编码更紧凑
   - URL编码更易读和调试

3. **响应式设计**：
   - 使用`viewBox`和`preserveAspectRatio`属性可以让SVG更好地适应不同尺寸
   - 设置`width`和`height`为`auto`或使用百分比可以实现响应式

4. **性能考虑**：
   - SVG图像通常比位图更轻量
   - 复杂的SVG可能影响渲染性能
   - 使用外部SVG文件可以利用浏览器缓存

5. **样式控制**：
   - SVG在img标签中时，不能通过CSS直接修改SVG内部样式
   - 如需样式控制，考虑使用内联SVG或CSS background-image

6. **可访问性**：
   - 始终提供`alt`属性以支持屏幕阅读器
   - 确保SVG有适当的语义标记

## 技术实现

所有img标签和image配置都通过以下方式支持SVG：

1. **Header Logo**：`logo.src`直接赋值给`<img src>`属性，浏览器原生支持SVG
2. **DecorativePanel Image**：`content.value`直接赋值给`<img src>`属性，浏览器原生支持SVG
3. **其他Image配置**：所有使用img标签的地方都原生支持SVG

SVG图像与普通图像使用相同的处理逻辑，无需特殊处理，因为浏览器原生支持SVG在img标签中。
