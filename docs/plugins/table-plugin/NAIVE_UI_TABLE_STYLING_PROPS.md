# Naive UI DataTable Styling Props Analysis

## Overview
This document analyzes which Naive UI DataTable props are used for custom styling and how they should be applied reactively.

## Direct Styling Props (Currently Used)

### 1. **`bordered`** ✅ Used
- **Type**: `boolean | undefined`
- **Default**: `undefined`
- **Purpose**: Adds borders around the table
- **Usage**: `:bordered="styles.bordered"`
- **Reactive**: ✅ Yes (computed property)

### 2. **`striped`** ✅ Used
- **Type**: `boolean`
- **Default**: `false`
- **Purpose**: Alternating row background colors
- **Usage**: `:striped="styles.striped"`
- **Reactive**: ✅ Yes (computed property)

### 3. **`size`** ✅ Used
- **Type**: `"small" | "medium" | "large"`
- **Default**: `"medium"`
- **Purpose**: Controls table cell padding and font size
- **Usage**: `:size="styles.size"` (mapped from `compact` → `"small"`)
- **Reactive**: ✅ Yes (computed property)

### 4. **`height`** ✅ Used
- **Type**: `string | number`
- **Purpose**: Fixed table height
- **Usage**: `:height="styles.height"`
- **Reactive**: ✅ Yes (computed property)

### 5. **`max-height`** ✅ Used
- **Type**: `string | number`
- **Purpose**: Maximum table height (enables vertical scrolling). When set, Naive UI automatically:
  - Makes header sticky/fixed
  - Makes only the table body scrollable (not the wrapper)
  - Handles all scrolling logic internally via `n-scrollbar-container`
- **Usage**: `:max-height="styles.maxHeight"`
- **Reactive**: ✅ Yes (computed property)
- **Note**: This is the correct way to enable vertical scrolling in Naive UI DataTable. There is NO `scroll-y` prop.

### 6. **`scroll-x`** ✅ Used
- **Type**: `number | string | true | 'max-content'`
- **Purpose**: Sets the horizontal scroll width. When set, enables horizontal scrolling for table body only (header stays fixed)
- **Usage**: `:scroll-x="scrollX"` (computed property)
- **Reactive**: ✅ Yes (computed property)
- **Current Implementation**: Returns total column width to enable horizontal scrolling when content exceeds container width
- **Note**: When `scroll-x` is set, Naive UI creates a scrollbar container (`n-scrollbar-container`) that handles body-only scrolling

### 7. **`loading`** ✅ Used
- **Type**: `boolean`
- **Purpose**: Shows loading spinner
- **Usage**: `:loading="styles.loading"`
- **Reactive**: ✅ Yes (computed property)

## Function-Based Styling Props (Currently Used)

### 9. **`row-class-name`** ✅ Used
- **Type**: `string | CreateRowClassName<T>`
- **Type Definition**: `(row: T, index: number) => string`
- **Purpose**: Adds CSS classes to table rows
- **Usage**: `:row-class-name="getRowClassName"` (computed property returning function)
- **Reactive**: ✅ Yes (computed property that returns a function)
- **Current Implementation**: Returns class `'custom-striped-row'` for striped rows

### 10. **`row-props`** ✅ Used
- **Type**: `CreateRowProps<T>`
- **Type Definition**: `(row: T, index: number) => HTMLAttributes`
- **Purpose**: Applies HTML attributes (including inline styles) to table rows
- **Usage**: `:row-props="getRowProps"` (computed property returning function)
- **Reactive**: ✅ Yes (computed property that returns a function)
- **Current Implementation**: Applies:
  - `rowStyle.color`
  - `rowStyle.fontSize`
  - `rowStyle.backgroundColor`
  - `stripedBackgroundColor` (for striped rows)
  - CSS variable `--hover-bg-color` (for hover effects)

### 11. **`header-cell-style`** ⚠️ Used (May Not Be Standard)
- **Type**: Function (not found in official interface)
- **Purpose**: Applies styles to header cells
- **Usage**: `:header-cell-style="getHeaderCellStyle"` (computed property returning function)
- **Reactive**: ✅ Yes (computed property that returns a function)
- **Current Implementation**: Applies:
  - `headerStyle.backgroundColor`
  - `headerStyle.color`
  - `headerStyle.fontSize`
  - `headerStyle.fontWeight`
  - `headerStyle.padding`
  - `headerStyle.textAlign`
  - `headerStyle.letterSpacing`
  - `headerStyle.borderBottom`
  - `headerStyle.borderImage`
- **Note**: This prop may not be a standard Naive UI prop. Consider using column-level styling instead.

## Standard HTML Props (Currently Used)

### 12. **`class-name`** ✅ Used
- **Type**: `string`
- **Purpose**: Adds CSS class to the table element
- **Usage**: `:class-name="tableClassName"` (computed property)
- **Reactive**: ✅ Yes (computed property)
- **Current Implementation**: Returns `'has-custom-bg'` if `backgroundColor` is set

### 13. **`style`** ✅ Used
- **Type**: `CSSProperties | string`
- **Purpose**: Inline styles for the table element
- **Usage**: `:style="tableStyle"` (computed property)
- **Reactive**: ✅ Yes (computed property)
- **Current Implementation**: Applies `backgroundColor` to table container

## Column-Level Styling Props (Available but Not Currently Used)

### 12. **`cellProps`** (in `CommonColumnInfo`) ⚠️ Not Used
- **Type**: `(rowData: T, rowIndex: number) => HTMLAttributes`
- **Purpose**: Applies HTML attributes to individual cells in a column
- **Usage**: Defined per column in `columns` array
- **Potential Use**: Could be used for column-specific cell styling
- **Reactive**: Would need to be handled in column processing

### 13. **`className`** (in `CommonColumnInfo`) ⚠️ Not Used
- **Type**: `string`
- **Purpose**: Adds CSS class to column cells
- **Usage**: Defined per column in `columns` array
- **Potential Use**: Could be used for column-specific styling
- **Reactive**: Would need to be handled in column processing

## Additional Styling Props (Not Currently Used)

### 14. **`bottom-bordered`** ⚠️ Not Used
- **Type**: `boolean | undefined`
- **Default**: `undefined`
- **Purpose**: Adds border at the bottom of the table
- **Potential Use**: Could be used for table bottom border styling

### 15. **`single-line`** ⚠️ Not Used
- **Type**: `boolean`
- **Default**: `true`
- **Purpose**: Prevents text wrapping in cells
- **Potential Use**: Could be used for text overflow control

## CSS-Based Styling (Currently Used)

### Container Styles (via `:style` binding)
- **`customContainerStyle`**: CSS variables for:
  - `--hover-bg-color`: Row hover background
  - `--scrollbar-track-color`: Scrollbar track color
  - `--scrollbar-thumb-color`: Scrollbar thumb color
  - `--scrollbar-thumb-hover-color`: Scrollbar thumb hover color
  - `--header-bg-color`: Header background (for sticky positioning)

### Deep Selectors (via `:deep()` in `<style>`)
- `.n-data-table`: Table container
- `.n-data-table-thead`: Table header
- `.n-data-table-base-table-header`: Base table header
- `.n-data-table-td`: Table data cells
- `.n-data-table-th`: Table header cells
- `.n-data-table-tbody .n-data-table-tr`: Table body rows
- `.n-data-table-tbody .n-data-table-tr:hover`: Hover state
- `.n-data-table-wrapper`: Scrollable wrapper
- `.n-data-table-wrapper::-webkit-scrollbar`: Scrollbar styling

## Reactivity Pattern

All styling props are wrapped in **computed properties** to ensure Vue reactivity:

1. **Direct Props**: Access `props.config` and `props.config.styles` in computed properties
2. **Function Props**: Computed properties that return functions, accessing reactive config inside
3. **Template Binding**: Vue automatically unwraps computed properties in template bindings

### Example Pattern:
```typescript
// Direct prop
const styles = computed(() => {
  const config = props.config as any;
  return {
    striped: config.striped || config.styles?.striped,
    // ... other styles
  };
});

// Function prop
const getRowProps = computed(() => {
  const config = props.config as any;
  const rowStyle = config.rowStyle || config.styles?.rowStyle || {};
  
  return (_row: any, index: number) => {
    return {
      style: {
        color: rowStyle.color,
        // ... other styles
      }
    };
  };
});
```

## Recommendations

### 1. **Verify `header-cell-style` Prop**
- Check if `header-cell-style` is a valid Naive UI prop
- If not, consider using column-level `cellProps` or CSS deep selectors for header styling

### 2. **Consider Column-Level Styling**
- Use `cellProps` in column definitions for column-specific cell styling
- Use `className` in column definitions for column-specific CSS classes

### 3. **Additional Props to Consider**
- `bottom-bordered`: For table bottom border
- `single-line`: For text overflow control
- Column-level `align` and `titleAlign`: For text alignment

### 4. **CSS Variables Pattern**
- Continue using CSS variables for styles that cannot be set via props (hover, scrollbar)
- Ensure CSS variables are set on the container element for proper scoping

## Summary

**Currently Used Styling Props:**
- ✅ `bordered`, `striped`, `size`, `height`, `max-height`, `scroll-x`, `loading` (direct props)
- **Note**: `max-height` controls vertical scrolling (there is NO `scroll-y` prop in Naive UI)
- ✅ `row-class-name`, `row-props`, `header-cell-style` (function props)
- ✅ `class-name`, `style` (HTML props)
- ✅ CSS variables and deep selectors (CSS-based)

**All styling props are reactive** through computed properties, ensuring automatic updates when configuration changes.

