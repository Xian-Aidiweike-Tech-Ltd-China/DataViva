# 自定义字体支持

DataViva 平台支持从 dashboard JSON 配置中直接加载自定义字体（Google Fonts 或自定义字体文件）。

## 概述

您可以在 dashboard JSON 中指定系统未安装的字体。平台会自动：

1. **检测字体**：从您的 dashboard 配置中检测使用的字体
2. **加载 Google Fonts**：自动加载常见字体
3. **加载自定义字体文件**：如果已配置
4. **应用字体**：将字体应用到您的 dashboard 元素

## 配置方法

### 方法 1：Google Fonts（推荐）

在 dashboard JSON 中添加 `fonts` 数组：

```json
{
  "version": "2.0.0",
  "metadata": { ... },
  "fonts": [
    {
      "family": "Inter",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
    },
    {
      "family": "Roboto Mono",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;700&display=swap"
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif"
    }
  }
}
```

### 方法 2：自定义字体文件

对于自定义字体文件，指定文件路径：

```json
{
  "fonts": [
    {
      "family": "CustomFont",
      "fontFiles": {
        "woff2": "/fonts/custom-font.woff2",
        "woff": "/fonts/custom-font.woff"
      }
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "CustomFont, sans-serif"
    }
  }
}
```

### 方法 3：自动检测（无需配置）

对于常见的 Google Fonts，平台可以自动检测并加载：

**支持的自动检测字体：**
- Inter
- Roboto
- Roboto Mono
- Open Sans
- Lato
- Montserrat
- Poppins
- Source Sans Pro

只需在 JSON 中使用字体名称：

```json
{
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif"
    }
  }
}
```

平台会自动从 Google Fonts 加载该字体。

## 字体配置属性

| 属性 | 类型 | 必需 | 描述 |
|------|------|------|------|
| `family` | string | 是 | 字体族名称（必须与 `fontFamily` 中使用的名称匹配） |
| `googleFontsUrl` | string | 否 | Google Fonts CSS URL |
| `fontFiles` | object | 否 | 自定义字体文件路径 |
| `fontFiles.woff2` | string | 否 | WOFF2 字体文件路径 |
| `fontFiles.woff` | string | 否 | WOFF 字体文件路径 |
| `fontFiles.ttf` | string | 否 | TTF 字体文件路径 |
| `fontFiles.otf` | string | 否 | OTF 字体文件路径 |
| `weights` | array | 否 | 要加载的字体粗细（用于 Google Fonts） |
| `styles` | array | 否 | 要加载的字体样式（normal, italic） |

## 使用示例

### 示例 1：多个粗细的 Google Fonts

```json
{
  "fonts": [
    {
      "family": "Poppins",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap"
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "Poppins, sans-serif",
      "fontWeight": 700
    },
    "descriptionStyle": {
      "fontFamily": "Poppins, sans-serif",
      "fontWeight": 400
    }
  }
}
```

### 示例 2：自定义字体文件

```json
{
  "fonts": [
    {
      "family": "MyCustomFont",
      "fontFiles": {
        "woff2": "/fonts/my-custom-font.woff2",
        "woff": "/fonts/my-custom-font.woff"
      }
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "MyCustomFont, sans-serif"
    }
  }
}
```

### 示例 3：多个字体

```json
{
  "fonts": [
    {
      "family": "Inter",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"
    },
    {
      "family": "Roboto Mono",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;700&display=swap"
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif"
    }
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "plugins": [
        {
          "id": "code-display",
          "pluginId": "code",
          "config": {
            "fontFamily": "Roboto Mono, monospace"
          }
        }
      ]
    }
  ]
}
```

## 字体应用位置

字体会自动从以下位置检测并加载：

1. **Header 样式**：`header.titleStyle.fontFamily`、`header.descriptionStyle.fontFamily`
2. **主题样式**：`theme.commonStyles.*.fontFamily`
3. **页面样式**：`pages[].styles.fontFamily`
4. **插件配置**：插件配置中的任何 `fontFamily` 属性

## 最佳实践

1. **始终提供后备字体**：使用 `"Inter, sans-serif"` 而不是仅 `"Inter"`
2. **使用 WOFF2 格式**：WOFF2 提供最佳压缩和浏览器支持
3. **预加载关键字体**：对于自定义字体，考虑在 `index.html` 中添加 `<link rel="preload">`
4. **测试字体加载**：检查浏览器控制台中的字体加载警告
5. **尽可能使用 Google Fonts**：它们经过优化并在全球范围内缓存

## 故障排除

### 字体未加载

1. **检查控制台**：查找字体加载警告
2. **验证字体名称**：确保 `fonts` 数组中的 `family` 与 `fontFamily` 中的名称匹配
3. **检查文件路径**：对于自定义字体，确保文件路径正确且可访问
4. **网络问题**：Google Fonts 需要互联网连接

### 字体加载缓慢

1. **使用 font-display: swap**：已自动应用
2. **预加载字体**：为关键字体在 `index.html` 中添加预加载链接
3. **优化字体文件**：尽可能使用 WOFF2 格式并子集化字体

## 技术细节

- 字体**异步**加载且**非阻塞**
- 加载 dashboard 时自动加载字体
- 字体会被缓存以避免重新加载
- 平台在可用时使用 Font Loading API
- 对于旧版浏览器，回退到基于超时的检测
