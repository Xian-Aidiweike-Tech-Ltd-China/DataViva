# Header 结构指南

## 概述

仪表板 header 支持两种主要结构模式：

1. **Sections 结构（推荐）** - 三部分布局（left, center, right）
2. **传统结构** - 标题、描述、Logo 和子元素的独立定位

### 自动结构检测

**新功能**：系统现在会自动为简单场景（仅标题/描述/Logo）使用 sections 结构，简化配置。对于基本用例，您无需显式定义 `sections`。

**何时自动检测 sections：**
- Header 启用了 `showTitle`、`showDescription` 或 `showLogo`
- 没有复杂定位（`titlePosition`、`descriptionPosition`、`children`、`gridColumns`/`gridRows`）
- 自动使用 sections 结构，并提供合理的默认值

**何时显式定义 sections：**
- 需要为每个 section 自定义布局
- 想要在特定 section 中添加插件
- 需要对 section 样式进行精细控制

## 推荐结构：Sections

Sections 结构提供更好的组织和灵活性：

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "sections": {
      "left": {
        "layout": "flex",
        "children": [...]
      },
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2
      },
      "right": {
        "layout": "flex",
        "children": [...]
      }
    }
  }
}
```

### Section 布局类型

每个 section 支持三种布局类型：

#### 1. Flex 布局
```json
{
  "layout": "flex",
  "flexDirection": "row",
  "justifyContent": "flex-start",
  "alignItems": "center",
  "gap": "12px"
}
```

#### 2. Grid 布局
```json
{
  "layout": "grid",
  "gridColumns": 12,
  "gridRows": 2,
  "gap": "8px"
}
```

#### 3. Absolute 布局
```json
{
  "layout": "absolute",
  "position": {
    "top": "0",
    "left": "0",
    "width": "200px",
    "height": "100%"
  }
}
```

## 结构对比

| 特性 | Sections 结构 | 传统结构 |
|------|--------------|---------|
| 复杂度 | 较高 | 较低 |
| 灵活性 | 高 | 中 |
| 可维护性 | 高 | 中 |
| 适用场景 | 复杂布局、多插件 | 简单布局、仅标题/Logo |
| 自动检测 | ✅ 支持（简单场景） | ❌ 不支持 |

## 最佳实践

### 1. 新项目使用 Sections 结构

推荐使用 sections 结构，因为：
- 语义清晰
- 易于扩展
- 支持每个 section 独立布局
- **简单场景自动检测** - 基本用例无需显式定义 sections

### 1.1. 简单配置（自动检测）

对于只有标题/描述/Logo 的简单 header，可以完全省略 `sections`：

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "logo": {
      "src": "/logo.png"
    }
  }
}
```

系统会自动：
- 在内部创建 sections 结构
- 将 Logo 放在 left section
- 将标题/描述放在 center section（grid 布局）
- 使用合理的默认布局

### 2. 布局选择

- **简单横向排列**：使用 `layout: "flex"`
- **复杂网格布局**：使用 `layout: "grid"`
- **绝对定位**：使用 `layout: "absolute"`

### 3. 定位方式

- 优先使用 `gridColumn`/`gridRow` 进行网格定位
- 字符串关键字（如 `"center"`）仅用于简单场景
- 避免混用字符串和对象定位

### 4. 对齐配置

- `horizontal` → `justifyContent`（水平对齐）
- `vertical` → `alignItems`（垂直对齐）

### 5. 样式优先级

```
Dashboard JSON > Theme > Defaults
```

### 6. 向后兼容

- 传统结构（`children`、`titlePosition` 等）仍然支持
- 新项目应使用 `sections` 结构（或依赖自动检测）

## 何时使用哪种结构

### 使用 Sections 结构（自动检测或显式）当：
- ✅ 简单 header（标题/描述/Logo）- 自动检测
- ✅ 需要将内容组织到 left/center/right 区域
- ✅ 想要在特定 section 中添加插件
- ✅ 需要每个 section 不同的布局（flex/grid/absolute）
- ✅ 构建新仪表板

### 使用传统结构当：
- ⚠️ 您有使用 `titlePosition`/`descriptionPosition` 的现有配置
- ⚠️ 需要在 header 级别使用 `gridColumns`/`gridRows` 进行复杂网格定位
- ⚠️ 您有许多自定义定位的 `children`
- ⚠️ 从旧版本迁移（临时）

## 示例

### 示例 1：简单自动检测（无需 sections）

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "logo": {
      "src": "/logo.png",
      "alt": "Logo"
    }
  }
}
```

**会发生什么**：自动使用 sections 结构和默认值。

### 示例 2：显式 Sections（推荐用于自定义）

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "sections": {
      "left": {
        "layout": "flex",
        "alignItems": "center"
      },
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2,
        "gap": "8px"
      },
      "right": {
        "layout": "flex",
        "justifyContent": "flex-end",
        "children": [
          {
            "id": "header-nav",
            "type": "navigation",
            "pluginId": "navigation"
          }
        ]
      }
    }
  }
}
```

### 示例 3：传统结构（用于复杂定位）

```json
{
  "header": {
    "showTitle": true,
    "titlePosition": {
      "gridColumn": { "start": 1, "span": 8 },
      "gridRow": { "start": 1, "span": 1 }
    },
    "gridColumns": 12,
    "gridRows": 2,
    "children": [
      {
        "id": "custom-widget",
        "type": "control",
        "pluginId": "custom",
        "position": {
          "gridColumn": { "start": 9, "span": 4 }
        }
      }
    ]
  }
}
```

查看 `public/demo-dashboard-split/header-examples.json` 获取更多完整示例。

## 注意事项

1. **自动检测**：对于简单场景（仅标题/描述/Logo），即使未显式定义，也会自动使用 sections 结构
2. **Center section**：仅在有内容时渲染（标题、描述或 children）
3. **Left/Right sections**：仅在有内容或 Logo 时渲染
4. **显式 sections**：当定义了 `sections` 时，`children`、`titlePosition` 等会被忽略
5. **高度**：建议显式设置 `height`，避免布局问题
6. **Grid 布局**：在 header 级别使用 `gridColumns`/`gridRows` 时，使用传统结构
