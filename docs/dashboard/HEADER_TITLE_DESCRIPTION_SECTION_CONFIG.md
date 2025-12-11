# Header Title和Description Section配置

## 功能说明

可以配置title和description显示在哪个section（left、center、right）。默认在center section显示。

## 配置方式

### 基本配置

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "left",        // 'left' | 'center' | 'right', 默认: 'center'
    "descriptionSection": "right" // 'left' | 'center' | 'right', 默认: 'center'
  }
}
```

### 配置选项

- **titleSection**: 指定title显示在哪个section
  - `'left'`: 显示在left section
  - `'center'`: 显示在center section（默认）
  - `'right'`: 显示在right section

- **descriptionSection**: 指定description显示在哪个section
  - `'left'`: 显示在left section
  - `'center'`: 显示在center section（默认）
  - `'right'`: 显示在right section

## 使用示例

### 示例1：Title在Left，Description在Right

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
    "descriptionSection": "right"
  }
}
```

### 示例2：Title在Left，Description在Center（默认）

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "left"
    // descriptionSection默认为'center'，无需配置
  }
}
```

### 示例3：默认行为（都在Center）

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true
    // titleSection和descriptionSection都默认为'center'
  }
}
```

### 示例4：Title和Description都在Right

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "titleSection": "right",
    "descriptionSection": "right"
  }
}
```

## 实现细节

### 类型定义

```typescript
export interface HeaderConfig {
  // ... 其他属性
  titleSection?: 'left' | 'center' | 'right';      // 默认: 'center'
  descriptionSection?: 'left' | 'center' | 'right'; // 默认: 'center'
  // ... 其他属性
}
```

### 默认值

在 `src/config/defaults/header-defaults.ts` 中：

```typescript
export const headerDefaults: HeaderConfig = {
  // ... 其他默认值
  titleSection: 'center',        // 默认在center section
  descriptionSection: 'center',   // 默认在center section
  // ... 其他默认值
};
```

### 显示逻辑

1. **Left Section**: 当 `titleSection === 'left'` 或 `descriptionSection === 'left'` 时显示
2. **Center Section**: 当 `titleSection === 'center'`（或未设置）或 `descriptionSection === 'center'`（或未设置）时显示
3. **Right Section**: 当 `titleSection === 'right'` 或 `descriptionSection === 'right'` 时显示

### 注意事项

1. **单一位置**：title和description只能在一个section中显示，不能同时在多个section显示
2. **默认值**：如果不配置，默认都在center section显示（向后兼容）
3. **优先级**：如果某个section的children中有id为`header-title`或`header-description`的插件，则不会显示原生的title/description

## 测试

所有功能已通过测试：
- ✅ Title在left section显示
- ✅ Title在center section显示（默认）
- ✅ Title在right section显示
- ✅ Description在left section显示
- ✅ Description在center section显示（默认）
- ✅ Description在right section显示
- ✅ 多个section分别显示title和description
