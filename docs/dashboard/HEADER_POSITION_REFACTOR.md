# Header Position Refactoring

## 变更说明

将 `width`、`height`、`zIndex` 从 `position` 对象中移出，作为 `HeaderConfig` 的独立属性。

## 原因

1. **语义清晰**: `width` 和 `height` 是尺寸属性，不是定位属性
2. **zIndex 是层级属性**: 不是定位属性
3. **更符合直觉**: 在 JSON schema 中，这些属性应该与 `position` 平级，而不是嵌套在 `position` 中

## 变更内容

### 1. TypeScript 类型定义

**之前**:
```typescript
export interface HeaderConfig {
  position?: UnifiedPosition; // 包含 width, height, zIndex
}

export interface UnifiedPosition {
  gridColumn?: {...};
  gridRow?: {...};
  top?: string | number;
  left?: string | number;
  width?: string | number;  // ❌ 不应该在这里
  height?: string | number; // ❌ 不应该在这里
  zIndex?: number;          // ❌ 不应该在这里
}
```

**之后**:
```typescript
export interface HeaderConfig {
  width?: string | number;  // ✅ 独立属性
  height?: string | number;  // ✅ 独立属性
  zIndex?: number;          // ✅ 独立属性
  position?: UnifiedPosition; // 只包含定位相关的属性
}

export interface UnifiedPosition {
  gridColumn?: {...};
  gridRow?: {...};
  top?: string | number;
  left?: string | number;
  // width, height, zIndex 已移除
}
```

### 2. 默认值

**之前**:
```typescript
export const headerDefaults: HeaderConfig = {
  position: {
    zIndex: 20,
  },
  // ...
};
```

**之后**:
```typescript
export const headerDefaults: HeaderConfig = {
  width: undefined,      // 默认: auto
  height: undefined,     // 默认: auto
  zIndex: 20,            // 默认: 20
  position: undefined,   // 默认: 无特定定位（跨所有列）
  // ...
};
```

### 3. JSON Schema 示例

**之前**:
```json
{
  "header": {
    "position": {
      "gridColumn": {
        "start": 1,
        "span": 12
      },
      "width": "100%",
      "height": "80px",
      "zIndex": 20
    }
  }
}
```

**之后**:
```json
{
  "header": {
    "width": "100%",
    "height": "80px",
    "zIndex": 20,
    "position": {
      "gridColumn": {
        "start": 1,
        "span": 12
      }
    }
  }
}
```

## 优先级

在 `useDashboardHeader.ts` 中，应用样式的优先级为：

1. **width/height/zIndex**: `merged.width/height/zIndex` > `merged.position.width/height/zIndex` > `defaults`
2. **定位属性**: `merged.position.gridColumn/gridRow/top/left` 等

## 向后兼容性

为了保持向后兼容，代码仍然会检查 `position.width/height/zIndex`，但优先使用独立的属性：

```typescript
// 优先级: merged.width > position.width > defaults
const width = merged.width ?? merged.position?.width ?? 'auto';
const height = merged.height ?? merged.position?.height ?? 'auto';
const zIndex = merged.zIndex ?? merged.position?.zIndex ?? 20;
```

## 迁移指南

如果现有 JSON schema 使用了 `position.width/height/zIndex`，建议迁移到新的结构：

**迁移前**:
```json
{
  "header": {
    "position": {
      "width": "100%",
      "height": "60px",
      "zIndex": 25
    }
  }
}
```

**迁移后**:
```json
{
  "header": {
    "width": "100%",
    "height": "60px",
    "zIndex": 25,
    "position": {
      "gridColumn": {
        "start": 1,
        "span": 12
      }
    }
  }
}
```

## 影响范围

- ✅ `HeaderConfig` 类型定义
- ✅ `header-defaults.ts` 默认值
- ✅ `useDashboardHeader.ts` 样式计算逻辑
- ✅ 文档更新

**注意**: `UnifiedPosition` 接口仍然保留 `width`、`height`、`zIndex` 属性，因为其他组件（如 plugins）可能仍在使用这些属性。只有 `HeaderConfig` 使用了新的独立属性结构。
