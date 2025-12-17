# Title Alignment Analysis

## Question: Is `titleAlignment.vertical` useful in sections structure?

### Current Implementation

In sections structure:
1. **Center section** uses **grid layout** (e.g., `gridRows: 2`)
2. **Title** is placed in a **grid cell** (row 1 by default)
3. **`header-title-item`** is a **flex container** (`display: flex`)
4. **`titleAlignment.vertical`** maps to **`alignItems`** (vertical alignment in flex container)

### The Problem

**`titleAlignment.vertical` has LIMITED usefulness in sections structure:**

1. **Grid cell height**: In grid layout, each cell's height is determined by `gridTemplateRows` (e.g., `repeat(2, 1fr)`)
   - Each row gets equal height: `50%` of the grid container
   - Title is in row 1, description is in row 2

2. **Title container height**: `header-title-item` has `height: fit-content` (line 114)
   - This means the container height = content height (h2 height)
   - **`alignItems` only works when container height > content height**

3. **Result**: 
   - If grid cell height > title height → `alignItems` works (title can be top/center/bottom within cell)
   - If grid cell height = title height (fit-content) → `alignItems` has no visible effect

### When `titleAlignment.vertical` Works

✅ **Works when**:
- Grid cell has explicit height (e.g., `gridRows: 2` with fixed row heights)
- Title container has explicit height > content height
- Title is in a grid cell that's taller than the title itself

❌ **Doesn't work when**:
- Title container uses `height: fit-content` (default)
- Grid cell height equals title height
- Title fills the entire grid cell

### Current Behavior

```typescript
// In getHeaderTitleGridStyle:
if (style.height === undefined && !merged.titlePosition) {
  style.height = 'fit-content'; // ❌ This prevents vertical alignment from working
}
```

### Recommendation

**Option 1: Make vertical alignment work in grid cells**
- When `titleAlignment.vertical` is set and center section uses grid layout
- Set `height: 100%` on `header-title-item` to fill the grid cell
- Then `alignItems` will work properly

**Option 2: Use grid-row positioning instead**
- `titleAlignment.vertical` could control which grid row the title occupies
- `vertical: 'top'` → row 1
- `vertical: 'center'` → row 1 (if 2 rows) or row 1.5 (if 3 rows)
- `vertical: 'bottom'` → row 2 (if 2 rows)

**Option 3: Keep current behavior but document limitation**
- `titleAlignment.vertical` only works when title container has explicit height
- Or when grid cell is taller than title content

### Current Status

**Answer**: `titleAlignment.vertical` is **partially useful** but **limited**:
- ✅ Works in legacy structure (absolute positioning)
- ⚠️ Limited in sections structure (only when grid cell > title height)
- ❌ Doesn't work when title uses `height: fit-content` (default)

---

**Generated**: $(date)
