# Header Logo Section配置

## 功能说明

可以配置logo显示在哪个section（left、center、right）。默认在left section显示。

## 配置方式

### 基本配置

```json
{
  "header": {
    "showLogo": true,
    "logoSection": "left",  // 'left' | 'center' | 'right', 默认: 'left'
    "logo": {
      "src": "/logo.png",
      "alt": "Company Logo",
      "width": 120,
      "height": 40
    }
  }
}
```

### 配置选项

- **logoSection**: 指定logo显示在哪个section
  - `'left'`: 显示在left section（默认）
  - `'center'`: 显示在center section
  - `'right'`: 显示在right section

## 使用示例

### 示例1：Logo在Left Section（默认）

```json
{
  "header": {
    "showLogo": true,
    "logo": {
      "src": "/logo.png",
      "alt": "Company Logo"
    }
    // logoSection默认为'left'，无需配置
  }
}
```

### 示例2：Logo在Center Section

```json
{
  "header": {
    "showLogo": true,
    "logoSection": "center",
    "logo": {
      "src": "/logo.png",
      "alt": "Company Logo"
    }
  }
}
```

### 示例3：Logo在Right Section

```json
{
  "header": {
    "showLogo": true,
    "logoSection": "right",
    "logo": {
      "src": "/logo.png",
      "alt": "Company Logo"
    }
  }
}
```

### 示例4：Logo在Left，Title在Center，Description在Right

```json
{
  "header": {
    "showLogo": true,
    "showTitle": true,
    "showDescription": true,
    "logoSection": "left",
    "titleSection": "center",
    "descriptionSection": "right",
    "logo": {
      "src": "/logo.png",
      "alt": "Company Logo"
    }
  }
}
```

## 实现细节

### 类型定义

```typescript
export interface HeaderConfig {
  // ... 其他属性
  logoSection?: 'left' | 'center' | 'right'; // 默认: 'left'
  // ... 其他属性
}
```

### 默认值

在 `src/config/defaults/header-defaults.ts` 中：

```typescript
export const headerDefaults: HeaderConfig = {
  // ... 其他默认值
  logoSection: 'left', // 默认在left section
  // ... 其他默认值
};
```

### 显示逻辑

1. **Left Section**: 当 `logoSection === 'left'`（或未设置，默认为'left'）时显示
2. **Center Section**: 当 `logoSection === 'center'` 时显示
3. **Right Section**: 当 `logoSection === 'right'` 时显示

### 注意事项

1. **默认位置**：`logoSection`默认为`'left'`
2. **单一位置**：logo只能在一个section中显示，不能同时在多个section显示
3. **优先级**：如果某个section的children中有id为`header-logo`的插件，则不会显示原生的logo
4. **向后兼容**：如果不配置`logoSection`，默认行为与之前相同（在left section显示）

## 测试

所有功能已通过测试：
- ✅ Logo在left section显示（默认）
- ✅ Logo在center section显示
- ✅ Logo在right section显示
- ✅ Logo与title、description的组合配置
