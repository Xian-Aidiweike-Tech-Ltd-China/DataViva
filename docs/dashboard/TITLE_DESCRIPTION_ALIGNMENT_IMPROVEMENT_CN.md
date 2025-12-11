# Title 和 Description 对齐改进

## 问题

`titleAlignment` 和 `descriptionAlignment` 配置效果不明显，因为它们只影响容器的 flex 对齐（`justifyContent`/`alignItems`），但在 sections 布局中，容器通常有 `width: fit-content`，使得对齐效果很小。

## 解决方案

增强了 `titleAlignment` 和 `descriptionAlignment`，使其也直接影响文本对齐：

1. **`titleAlignment.horizontal`** 现在会映射到 title 元素本身的 `textAlign`（如果 `titleStyle.textAlign` 未设置）
2. **`descriptionAlignment.horizontal`** 现在会映射到 description 元素本身的 `textAlign`（如果 `descriptionStyle.textAlign` 未设置）

这使得这些对齐配置更加有用和可见。

## 实现

### Title 对齐

在 `getTitleStyle()` 中：
- 如果设置了 `titleStyle.textAlign`，它优先
- 否则，如果设置了 `titleAlignment.horizontal`，它会被应用为 `textAlign`

```typescript
// 如果 titleStyle.textAlign 未设置，将 titleAlignment.horizontal 应用为 textAlign
if (!merged.titleStyle?.textAlign && merged.titleAlignment?.horizontal) {
  style.textAlign = merged.titleAlignment.horizontal;
}
```

### Description 对齐

在 `getDescriptionStyle()` 中：
- 如果设置了 `descriptionStyle.textAlign`，它优先
- 否则，如果设置了 `descriptionAlignment.horizontal`，它会被应用为 `textAlign`

```typescript
// 如果 descriptionStyle.textAlign 未设置，将 descriptionAlignment.horizontal 应用为 textAlign
const mergedAny = merged as any;
if (!merged.descriptionStyle?.textAlign && mergedAny.descriptionAlignment?.horizontal) {
  style.textAlign = mergedAny.descriptionAlignment.horizontal;
}
```

## 使用示例

### Title 对齐

```json
{
  "header": {
    "titleAlignment": {
      "horizontal": "center",
      "vertical": "top"
    }
  }
}
```

这将：
- 在 title 元素上设置 `textAlign: center`（可见效果）
- 在 title 容器上设置 `justifyContent: center`（flex 对齐）
- 在 title 容器上设置 `alignItems: flex-start`（垂直对齐）

### Description 对齐

```json
{
  "header": {
    "descriptionAlignment": {
      "horizontal": "right",
      "vertical": "bottom"
    }
  }
}
```

这将：
- 在 description 元素上设置 `textAlign: right`（可见效果）
- 在 description 容器上设置 `justifyContent: flex-end`（flex 对齐）
- 在 description 容器上设置 `alignItems: flex-end`（垂直对齐）

## 优先级

1. **`titleStyle.textAlign`** / **`descriptionStyle.textAlign`** - 最高优先级（显式文本对齐）
2. **`titleAlignment.horizontal`** / **`descriptionAlignment.horizontal`** - 如果 style.textAlign 未设置则应用
3. **容器 flex 对齐** - 仍然通过 `getHeaderTitleGridStyle` / `getHeaderDescriptionGridStyle` 应用

## 优势

- **更明显的效果**：文本对齐现在直接应用到文本元素
- **向后兼容**：现有的 `titleStyle.textAlign` 配置继续工作
- **双重效果**：容器对齐（flex）和文本对齐（textAlign）都被应用
- **更好的用户体验**：对齐配置现在有清晰、可见的影响

## 修改的文件

- `src/composables/useDashboardHeader/styles.ts`
  - `getTitleStyle()`: 添加了从 `titleAlignment.horizontal` 到 `textAlign` 的映射
  - `getDescriptionStyle()`: 添加了从 `descriptionAlignment.horizontal` 到 `textAlign` 的映射
