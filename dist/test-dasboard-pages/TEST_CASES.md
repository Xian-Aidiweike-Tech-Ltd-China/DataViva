# Dashboard Pages Test Cases

This document lists all test cases for dashboard pages functionality.

## Test Cases Summary

Total: **34 test cases**

### 1. Page Configuration Validation (4 cases)

1. **test-page-required-fields**
   - Tests page with only required fields (id, title, layout)
   - Validates basic page structure

2. **test-page-optional-fields**
   - Tests page with all optional fields
   - Includes: description, icon, order, hidden, roles, plugins, background, styles

3. **test-page-with-plugins**
   - Tests page with multiple plugins
   - Includes ECharts plugins with different chart types (bar, line)

4. **test-page-with-data-sources**
   - Tests page with data sources configuration
   - Validates data source structure

### 2. Page Switching (3 cases)

5. **test-page-switching**
   - Tests switching between multiple pages
   - Includes 3 pages for navigation testing

6. **test-page-order**
   - Tests page ordering functionality
   - Pages with different order values (1, 2, 3)

7. **test-page-hidden**
   - Tests hidden pages functionality
   - Mix of visible and hidden pages

### 3. Page Layout (8 cases)

8. **test-page-grid-layout**
   - Tests grid layout with basic configuration
   - 12 columns, 16px gap

9. **test-page-flex-layout**
   - Tests flex layout
   - Basic flex configuration

10. **test-page-freeform-layout**
    - Tests freeform (absolute) layout
    - For absolute positioning

11. **test-page-grid-custom**
    - Tests grid with custom columns and rows
    - 16 columns, 10 rows, 20px gap

12. **test-page-grid-lines**
    - Tests grid with showGrid enabled
    - Custom grid color

13. **test-page-grid-inherit**
    - Tests grid config inheritance from dashboard layout
    - Page without gridColumns specified

14. **test-page-flex-direction**
    - Tests flex layout with direction and wrap
    - Column direction, center alignment

15. **test-page-flex-zero-gap**
    - Tests flex layout with zero gap
    - Edge case handling

### 4. Page Background (3 cases)

16. **test-page-background-string**
    - Tests page with string background color
    - Simple color value

17. **test-page-background-config**
    - Tests page with BackgroundConfig object
    - Solid color with container style

18. **test-page-background-svg**
    - Tests page with SVG background
    - Data URI format

### 5. Page Data Sources (2 cases)

19. **test-page-data-sources-dashboard**
    - Tests dashboard-level data sources
    - Data source resolution

20. **test-page-with-data-sources**
    - Tests page-level data sources
    - Page-specific data source configuration

### 6. Page Plugins (3 cases)

21. **test-page-empty**
    - Tests page with no plugins
    - Empty plugins array

22. **test-page-plugin-grid**
    - Tests plugin style with grid position
    - Grid-based positioning

23. **test-page-plugin-freeform**
    - Tests plugin style with absolute position
    - Freeform layout positioning

### 7. Page Permissions (1 case)

24. **test-page-permissions**
    - Tests page role-based permissions
    - Public, admin-only, and no-roles pages

### 8. Page Transitions & Cache (2 cases)

25. **test-page-transition**
    - Tests page transition configuration
    - Fade effect with duration

26. **test-page-cache**
    - Tests page cache configuration
    - Enabled cache with maxAge and strategy

### 9. Grid Cells (2 cases)

27. **test-page-grid-cells**
    - Tests grid cells generation
    - 12 columns × 8 rows grid

28. **test-page-grid-show**
    - Tests grid show functionality
    - showGrid enabled

### 10. Dashboard Container (2 cases)

29. **test-dashboard-container**
    - Tests dashboard container style
    - Container configuration (padding, margin, borderRadius)

30. **test-dashboard-grid-style**
    - Tests dashboard grid style calculation
    - Global grid configuration

### 11. Page Initialization (2 cases)

31. **test-page-init-default**
    - Tests initialization with first page
    - Default page selection

32. **test-page-init-navigation**
    - Tests initialization with navigation defaultPage
    - Custom default page

### 12. Complex Scenarios (2 cases)

33. **test-page-complete**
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

34. **test-page-multiple-layouts**
    - Tests multiple pages with different layouts
    - Grid, flex, and freeform layouts

### 13. Theme Integration (1 case)

35. **test-page-theme-integration**
    - Tests theme styles merging with page config
    - Theme commonStyles.page configuration

### 14. Edge Cases (1 case)

36. **test-dashboard-empty**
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
├── container.json        # Container configuration (if needed)
├── layout.json          # Layout configuration (if needed)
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
