# Page Title Position Test Cases

This test suite validates the `titlePosition` configuration for dashboard pages using the `UnifiedPosition` interface.

## Test Cases

### 1. `page-default.json`
- **Purpose**: Tests default behavior when `titlePosition` is not specified
- **Expected**: Page title should use default positioning (centered, relative positioning)

### 2. `page-grid-position.json`
- **Purpose**: Tests grid-based positioning using `gridColumn` and `gridRow` with start/end/span
- **Configuration**:
  - `gridColumn`: spans columns 1-13 (full width)
  - `gridRow`: spans row 1-2
  - `zIndex`: 10
- **Expected**: Title should be positioned in the grid layout at the specified grid cells

### 3. `page-grid-span.json`
- **Purpose**: Tests simplified grid positioning using only `span` properties
- **Configuration**:
  - `gridColumn.span`: 6 (half width)
  - `gridRow.span`: 1
  - `zIndex`: 10
- **Expected**: Title should span 6 columns and 1 row in the grid

### 4. `page-absolute-position.json`
- **Purpose**: Tests absolute positioning using `top`, `left`, `width`, `height`
- **Configuration**:
  - `top`: 20px
  - `left`: 50px
  - `width`: 300px
  - `height`: 40px
  - `zIndex`: 15
- **Expected**: Title should be positioned absolutely at (50px, 20px) with specified dimensions

### 5. `page-absolute-center.json`
- **Purpose**: Tests centered absolute positioning using percentage values and CSS transform
- **Configuration**:
  - `top`: 50%
  - `left`: 50%
  - `width`: 400px
  - `height`: 50px
  - `zIndex`: 20
  - `transform`: "translate(-50%, -50%)"
- **Expected**: Title should be centered both horizontally and vertically using CSS transform

## UnifiedPosition Interface

The `titlePosition` field uses the `UnifiedPosition` interface which supports:

### Grid Positioning (Preferred)
- `gridColumn`: `{ start?: number, end?: number, span?: number }`
- `gridRow`: `{ start?: number, end?: number, span?: number }`

### Absolute Positioning (Fallback)
- `top`: `string | number`
- `left`: `string | number`
- `right`: `string | number`
- `bottom`: `string | number`
- `width`: `string | number`
- `height`: `string | number`

### Additional Properties
- `zIndex`: `number` - Z-index for layering
- `transform`: `string` - CSS transform property

## Usage

Load this dashboard configuration to test different page title positioning scenarios:

```bash
# Set in .env.local
VITE_DASHBOARD_URL=/path/to/test-page-title-position/manifest.json
```

## Notes

- Grid positioning takes precedence over absolute positioning
- If both `gridColumn`/`gridRow` and absolute properties are present, grid positioning is used
- The `transform` property allows for advanced CSS transformations like centering
- All position values support both string (e.g., "20px", "50%") and number (pixels) formats

