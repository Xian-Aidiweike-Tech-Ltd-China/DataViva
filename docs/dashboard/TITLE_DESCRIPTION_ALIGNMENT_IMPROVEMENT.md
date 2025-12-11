# Title and Description Alignment Improvement

## Problem

The `titleAlignment` and `descriptionAlignment` configurations were not very effective because they only affected container flex alignment (`justifyContent`/`alignItems`), but in sections layout, containers typically have `width: fit-content`, making the alignment effect minimal.

## Solution

Enhanced `titleAlignment` and `descriptionAlignment` to also directly affect text alignment:

1. **`titleAlignment.horizontal`** now maps to `textAlign` on the title element itself (if `titleStyle.textAlign` is not set)
2. **`descriptionAlignment.horizontal`** now maps to `textAlign` on the description element itself (if `descriptionStyle.textAlign` is not set)

This makes these alignment configurations much more useful and visible.

## Implementation

### Title Alignment

In `getTitleStyle()`:
- If `titleStyle.textAlign` is set, it takes priority
- Otherwise, if `titleAlignment.horizontal` is set, it is applied as `textAlign`

```typescript
// Apply titleAlignment.horizontal as textAlign if titleStyle.textAlign is not set
if (!merged.titleStyle?.textAlign && merged.titleAlignment?.horizontal) {
  style.textAlign = merged.titleAlignment.horizontal;
}
```

### Description Alignment

In `getDescriptionStyle()`:
- If `descriptionStyle.textAlign` is set, it takes priority
- Otherwise, if `descriptionAlignment.horizontal` is set, it is applied as `textAlign`

```typescript
// Apply descriptionAlignment.horizontal as textAlign if descriptionStyle.textAlign is not set
const mergedAny = merged as any;
if (!merged.descriptionStyle?.textAlign && mergedAny.descriptionAlignment?.horizontal) {
  style.textAlign = mergedAny.descriptionAlignment.horizontal;
}
```

## Usage Examples

### Title Alignment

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

This will:
- Set `textAlign: center` on the title element (visible effect)
- Set `justifyContent: center` on the title container (flex alignment)
- Set `alignItems: flex-start` on the title container (vertical alignment)

### Description Alignment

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

This will:
- Set `textAlign: right` on the description element (visible effect)
- Set `justifyContent: flex-end` on the description container (flex alignment)
- Set `alignItems: flex-end` on the description container (vertical alignment)

## Priority

1. **`titleStyle.textAlign`** / **`descriptionStyle.textAlign`** - Highest priority (explicit text alignment)
2. **`titleAlignment.horizontal`** / **`descriptionAlignment.horizontal`** - Applied if style.textAlign is not set
3. **Container flex alignment** - Still applied via `getHeaderTitleGridStyle` / `getHeaderDescriptionGridStyle`

## Benefits

- **More visible effect**: Text alignment is now directly applied to the text element
- **Backward compatible**: Existing `titleStyle.textAlign` configurations continue to work
- **Dual effect**: Both container alignment (flex) and text alignment (textAlign) are applied
- **Better UX**: Alignment configurations now have a clear, visible impact

## Files Modified

- `src/composables/useDashboardHeader/styles.ts`
  - `getTitleStyle()`: Added mapping from `titleAlignment.horizontal` to `textAlign`
  - `getDescriptionStyle()`: Added mapping from `descriptionAlignment.horizontal` to `textAlign`
