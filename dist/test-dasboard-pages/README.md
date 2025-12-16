# Dashboard Pages Test Cases

This directory contains comprehensive test cases for dashboard pages functionality, covering all aspects of page configuration, layout, switching, permissions, and more.

## Test Cases Overview

**Total: 34 test cases covering all dashboard pages functionality**

### 1. Page Configuration Validation

#### `test-page-required-fields`
- Tests page with only required fields (id, title, layout)
- Validates basic page structure

#### `test-page-optional-fields`
- Tests page with all optional fields
- Includes: description, icon, order, hidden, roles, plugins, background, styles

#### `test-page-with-plugins`
- Tests page with multiple plugins
- Includes ECharts plugins with different chart types

#### `test-page-with-data-sources`
- Tests page with data sources configuration
- Validates data source structure

### 2. Page Switching

#### `test-page-switching`
- Tests switching between multiple pages
- Includes 3 pages for navigation testing

#### `test-page-order`
- Tests page ordering functionality
- Pages with different order values (1, 2, 3)

#### `test-page-hidden`
- Tests hidden pages functionality
- Mix of visible and hidden pages

### 3. Page Layout

#### `test-page-grid-layout`
- Tests grid layout with basic configuration
- 12 columns, 16px gap

#### `test-page-flex-layout`
- Tests flex layout
- Basic flex configuration

#### `test-page-freeform-layout`
- Tests freeform (absolute) layout
- For absolute positioning

#### `test-page-grid-custom`
- Tests grid with custom columns and rows
- 16 columns, 10 rows, 20px gap

#### `test-page-grid-lines`
- Tests grid with showGrid enabled
- Custom grid color

#### `test-page-grid-inherit`
- Tests grid config inheritance from dashboard layout
- Page without gridColumns specified

#### `test-page-flex-direction`
- Tests flex layout with direction and wrap
- Column direction, center alignment

#### `test-page-flex-zero-gap`
- Tests flex layout with zero gap
- Edge case handling

### 4. Page Background

#### `test-page-background-string`
- Tests page with string background color
- Simple color value

#### `test-page-background-config`
- Tests page with BackgroundConfig object
- Solid color with container style

#### `test-page-background-svg`
- Tests page with SVG background
- Data URI format

### 5. Page Data Sources

#### `test-page-data-sources-dashboard`
- Tests dashboard-level data sources
- Data source resolution

### 6. Page Plugins

#### `test-page-empty`
- Tests page with no plugins
- Empty plugins array

#### `test-page-plugin-grid`
- Tests plugin style with grid position
- Grid-based positioning

#### `test-page-plugin-freeform`
- Tests plugin style with absolute position
- Freeform layout positioning

### 7. Page Permissions

#### `test-page-permissions`
- Tests page role-based permissions
- Public, admin-only, and no-roles pages

### 8. Page Transitions & Cache

#### `test-page-transition`
- Tests page transition configuration
- Fade effect with duration

#### `test-page-cache`
- Tests page cache configuration
- Enabled cache with maxAge and strategy

### 9. Grid Cells

#### `test-page-grid-cells`
- Tests grid cells generation
- 12 columns × 8 rows grid

#### `test-page-grid-show`
- Tests grid show functionality
- showGrid enabled

### 10. Dashboard Container

#### `test-dashboard-container`
- Tests dashboard container style
- Container configuration

#### `test-dashboard-grid-style`
- Tests dashboard grid style calculation
- Global grid configuration

### 11. Page Initialization

#### `test-page-init-default`
- Tests initialization with first page
- Default page selection

#### `test-page-init-navigation`
- Tests initialization with navigation defaultPage
- Custom default page

### 12. Complex Scenarios

#### `test-page-complete`
- Tests page with all optional fields
- Complete feature set including:
  - All layout options
  - Plugins
  - Background (gradient)
  - Header
  - Data sources
  - Interactions
  - Styles
  - Transition
  - Cache
  - Inner shadow

#### `test-page-multiple-layouts`
- Tests multiple pages with different layouts
- Grid, flex, and freeform layouts

### 13. Theme Integration

#### `test-page-theme-integration`
- Tests theme styles merging with page config
- Theme commonStyles.page configuration

### 14. Edge Cases

#### `test-dashboard-empty`
- Tests dashboard with no pages
- Empty pages array

## File Structure

Each test case follows this structure:

```
test-case-name/
├── manifest.json          # Dashboard manifest
├── metadata.json          # Dashboard metadata
├── navigation.json        # Navigation configuration
├── dataSources.json       # Data sources (if needed)
├── theme.json            # Theme configuration (if needed)
└── pages/
    ├── page1.json        # Page configurations
    └── page2.json        # (multiple pages if needed)
```

## Usage

To test a specific case, update `.env.local`:

```bash
VITE_DASHBOARD_URL=/test-dasboard-pages/test-case-name/manifest.json
```

Or use the dashboard switcher:

```bash
npm run switch-dashboard test-dasboard-pages/test-case-name
```

## Test Coverage

These test cases cover:
- ✅ Page configuration validation
- ✅ Page switching logic
- ✅ Page layout calculations (grid, flex, freeform)
- ✅ Page background handling
- ✅ Data source resolution
- ✅ Plugin management
- ✅ Permission filtering
- ✅ Page transitions
- ✅ Page caching
- ✅ Grid cells generation
- ✅ Theme integration
- ✅ Edge cases

## Notes

- All test cases use split file mode (`mode: "split"`)
- Navigation uses `defaultPage` instead of `items`
- Layout types: `grid`, `flex`, `freeform` (not `absolute`)
- Background types: `solid`, `gradient`, `image`, `video`, `map`
- Transition uses `effect` and `duration` (not `type`)
- Cache uses `maxAge` and `strategy` (not `ttl`)
