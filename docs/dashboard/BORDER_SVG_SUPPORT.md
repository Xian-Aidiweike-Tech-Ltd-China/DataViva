# Border SVG Support

## 概述

所有border配置字段现在都支持SVG图像，包括：
- 对象类型的border（通过border.image支持SVG）
- borderImage属性（直接支持SVG URL和data URI）
- borderBottom等字符串类型的border（支持SVG data URI）

## 支持的Border字段

### 1. Dashboard Container Border

```json
{
  "container": {
    "border": {
      "width": "2px",
      "image": "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDA3Y2ZmIiBzdHJva2Utd2lkdGg9IjIiLz48L3N2Zz4=') 1",
      "radius": 8
    }
  }
}
```

### 2. Header Border

#### 使用border对象

```json
{
  "header": {
    "border": {
      "width": "3px",
      "image": "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\"><rect width=\"100\" height=\"100\" fill=\"none\" stroke=\"%23007cff\" stroke-width=\"3\"/></svg>') 1",
      "radius": 4
    }
  }
}
```

#### 使用borderImage属性

```json
{
  "header": {
    "borderImage": "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDA3Y2ZmIiBzdHJva2Utd2lkdGg9IjMiLz48L3N2Zz4=') 1"
  }
}
```

### 3. Navigation Border

```json
{
  "navigation": {
    "border": {
      "width": "1px",
      "image": "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTVlN2ViIiBzdHJva2Utd2lkdGg9IjEiLz48L3N2Zz4=') 1",
      "radius": 0
    }
  }
}
```

### 4. Header Section Border

```json
{
  "header": {
    "sections": {
      "left": {
        "border": {
          "width": "2px",
          "image": "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmY2YjZiIiBzdHJva2Utd2lkdGg9IjIiLz48L3N2Zz4=') 1",
          "radius": 4
        }
      }
    }
  }
}
```

### 5. Page Navigation Border

```json
{
  "navigation": {
    "border": {
      "width": "1px",
      "image": "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\"><rect width=\"100\" height=\"100\" fill=\"none\" stroke=\"%23e2e8f0\" stroke-width=\"1\"/></svg>') 1"
    }
  }
}
```

## SVG格式支持

### 1. Base64编码的Data URI

```
url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDA3Y2ZmIiBzdHJva2Utd2lkdGg9IjIiLz48L3N2Zz4=') 1
```

### 2. URL编码的Data URI

```
url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="none" stroke="%23007cff" stroke-width="2"/></svg>') 1
```

### 3. 外部SVG URL

```
url('https://example.com/border.svg') 1
```

### 4. 相对路径SVG文件

```
url('/assets/borders/pattern.svg') 1
```

## 使用示例

### 示例1：渐变SVG边框

```json
{
  "header": {
    "border": {
      "width": "3px",
      "image": "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\"><defs><linearGradient id=\"grad\" x1=\"0%\" y1=\"0%\" x2=\"100%\" y2=\"100%\"><stop offset=\"0%\" style=\"stop-color:%23ff6b6b;stop-opacity:1\" /><stop offset=\"100%\" style=\"stop-color:%234ecdc4;stop-opacity:1\" /></linearGradient></defs><rect width=\"100\" height=\"100\" fill=\"none\" stroke=\"url(%23grad)\" stroke-width=\"3\"/></svg>') 1",
      "radius": 8
    }
  }
}
```

### 示例2：图案SVG边框

```json
{
  "container": {
    "border": {
      "width": "2px",
      "image": "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTAgMGg0MHY0MEgweiIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZTVlN2ViIiBzdHJva2Utd2lkdGg9IjIiLz48L3N2Zz4=') 1",
      "radius": 0
    }
  }
}
```

### 示例3：虚线SVG边框

```json
{
  "header": {
    "border": {
      "width": "2px",
      "image": "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\"><rect width=\"100\" height=\"100\" fill=\"none\" stroke=\"%23007cff\" stroke-width=\"2\" stroke-dasharray=\"5,5\"/></svg>') 1"
    }
  }
}
```

### 示例4：使用borderImage属性

```json
{
  "header": {
    "borderImage": "url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjMDA3Y2ZmIiBzdHJva2Utd2lkdGg9IjIiLz48L3N2Zz4=') 1",
    "borderBottom": "2px solid #007cff"
  }
}
```

## CSS Border-Image语法

SVG border使用CSS `border-image`属性，语法为：

```
border-image: <source> <slice> / <width> / <outset> <repeat>
```

### 常用格式

- `url('...') 1` - 简单的1像素slice
- `url('...') 10` - 10像素slice
- `url('...') 1 / 2px` - 1像素slice，2像素宽度
- `url('...') 1 / 2px / 0` - 1像素slice，2像素宽度，0 outset
- `url('...') 1 stretch` - 1像素slice，stretch重复模式

## 注意事项

1. **Border-Image vs Border**：当使用`border.image`时，会设置`border-image`属性，此时`border`属性会被忽略。如果需要同时使用，请使用`borderImage`属性。

2. **Slice值**：border-image需要slice值（通常是1），表示从SVG图像中切片的像素数。

3. **浏览器兼容性**：所有现代浏览器都支持SVG作为border-image。

4. **性能考虑**：SVG边框通常比位图更轻量，但复杂的SVG可能影响渲染性能。

5. **响应式设计**：使用`viewBox`和`preserveAspectRatio`属性可以让SVG更好地适应不同尺寸。

## 技术实现

所有border字段的处理都通过以下方式支持SVG：

1. **对象类型border**：通过`border.image`属性，设置CSS `border-image`属性，支持SVG URL和data URI
2. **borderImage属性**：直接赋值给CSS `border-image`属性，支持SVG URL和data URI
3. **字符串类型border**：直接赋值给CSS `border`属性，支持SVG data URI（较少使用）

SVG边框与普通边框使用相同的处理逻辑，通过CSS `border-image`属性实现。
