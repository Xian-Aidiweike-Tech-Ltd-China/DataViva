# Header Sections - Title and Description Support

## 概述

可以配置title和description显示在哪个section（left、center、right）。默认在center section显示。

## 功能说明

### 支持的Section

- ✅ **Left Section**: 可以配置title和description显示在这里
- ✅ **Center Section**: 默认显示title和description（原有功能）
- ✅ **Right Section**: 可以配置title和description显示在这里

### 配置方式

#### 配置Title和Description的位置

使用 `titleSection` 和 `descriptionSection` 配置项：

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "left",        // 'left' | 'center' | 'right', 默认: 'center'
    "descriptionSection": "right"  // 'left' | 'center' | 'right', 默认: 'center'
  }
}
```

#### 在Left Section中显示Title和Description

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "left",
    "descriptionSection": "left",
    "sections": {
      "left": {
        "layout": "flex",
        "flexDirection": "column"
      }
    }
  }
}
```

#### 在Right Section中显示Title和Description

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "right",
    "descriptionSection": "right",
    "sections": {
      "right": {
        "layout": "flex",
        "flexDirection": "column"
      }
    }
  }
}
```

#### 在多个Section中分别显示

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "left",        // Title在left section
    "descriptionSection": "right" // Description在right section
  }
}
```

## 配置属性

### HeaderConfig接口新增属性

```typescript
export interface HeaderConfig {
  // ... 其他属性
  
  // Section placement for title and description (when using sections structure)
  // Determines which section (left, center, right) should display title/description
  // Default: 'center' for both
  titleSection?: 'left' | 'center' | 'right';
  descriptionSection?: 'left' | 'center' | 'right';
  
  // ... 其他属性
}
```

## 显示逻辑

### 默认行为

- **titleSection**: 默认为 `'center'`
- **descriptionSection**: 默认为 `'center'`

### Left Section

Left section会显示title和description，如果：
1. `header.titleSection === 'left'` 或 `header.descriptionSection === 'left'`
2. `header.showTitle !== false` 或 `header.showDescription !== false`
3. Dashboard metadata中存在对应的title/description
4. 该section的children中没有id为`header-title`或`header-description`的插件

### Right Section

Right section会显示title和description，如果：
1. `header.titleSection === 'right'` 或 `header.descriptionSection === 'right'`
2. `header.showTitle !== false` 或 `header.showDescription !== false`
3. Dashboard metadata中存在对应的title/description
4. 该section的children中没有id为`header-title`或`header-description`的插件

### Center Section

Center section会显示title和description，如果：
1. `header.titleSection === 'center'`（或未设置，默认为'center'）
2. `header.descriptionSection === 'center'`（或未设置，默认为'center'）
3. `header.showTitle !== false` 或 `header.showDescription !== false`
4. Dashboard metadata中存在对应的title/description
5. 该section的children中没有id为`header-title`或`header-description`的插件

## 使用示例

### 示例1：Title在Left Section，Description在Right Section

```json
{
  "metadata": {
    "title": "Dashboard Title",
    "description": "Dashboard Description"
  },
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "left",
    "descriptionSection": "right",
    "sections": {
      "left": {
        "layout": "flex",
        "flexDirection": "column"
      },
      "right": {
        "layout": "flex",
        "flexDirection": "column"
      }
    }
  }
}
```

### 示例2：Title在Left Section，Description在Center Section（默认）

```json
{
  "metadata": {
    "title": "Dashboard Title",
    "description": "Dashboard Description"
  },
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "left"
    // descriptionSection默认为'center'，无需配置
  }
}
```

### 示例3：默认行为（都在Center Section）

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true
    // titleSection和descriptionSection都默认为'center'，无需配置
  }
}
```

### 示例4：Title和Description都在Right Section

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "right",
    "descriptionSection": "right",
    "sections": {
      "right": {
        "layout": "flex",
        "flexDirection": "column"
      }
    }
  }
}
```

## 注意事项

1. **默认位置**：`titleSection`和`descriptionSection`默认为`'center'`
2. **单一位置**：title和description只能在一个section中显示，不能同时在多个section显示
3. **优先级**：如果某个section的children中有id为`header-title`或`header-description`的插件，则不会显示原生的title/description
4. **样式**：title和description使用header级别的样式配置（`titleStyle`和`descriptionStyle`）
5. **向后兼容**：如果不配置`titleSection`和`descriptionSection`，默认行为与之前相同（都在center section显示）

## 测试

所有功能已通过测试：
- ✅ Left section显示title
- ✅ Left section显示description
- ✅ Right section显示title
- ✅ Right section显示description
- ✅ 多个section同时显示title/description
- ✅ 禁用某个section的title/description
