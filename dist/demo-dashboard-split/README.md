# Header Test JSON Schemas

This directory contains test JSON schemas for testing various header configurations.

## Test Files

### 1. test-header-override-title-description-split
**Purpose**: Test overriding title and description in header.json
- `metadata.json` has: "Original Metadata Title" and "Original metadata description"
- `header.json` overrides with: "Custom Header Title (Overridden)" and "Custom header description"
- **Expected**: Header should display the overridden values, not metadata values

### 2. test-header-title-positions-split
**Purpose**: Test different title positions and alignments
- Title is centered horizontally and vertically
- Uses `titlePosition` with gridColumn spanning all 12 columns
- Uses `titleAlignment` with horizontal: "center", vertical: "center"
- Large font size (32px) and bold weight (700)

### 3. test-header-description-positions-split
**Purpose**: Test different description positions and alignments
- Description is right-aligned
- Uses `descriptionPosition` with gridColumn spanning all 12 columns
- Custom description style with right text alignment
- Title is left-aligned for contrast

### 4. test-header-sections-children-split
**Purpose**: Test children plugins in different sections
- **Left section**: Custom logo plugin (image plugin)
- **Center section**: Custom title and description plugins (text plugins)
- **Right section**: Two button plugins (Save and Cancel)
- Native title/description/logo are disabled (showTitle/showDescription/showLogo: false)
- All content comes from children plugins

### 5. test-header-custom-fonts-split
**Purpose**: Test custom fonts for title and description
- **Title**: 
  - Font: Georgia, Times New Roman, serif
  - Size: 36px, Weight: 800
  - Text shadow and letter spacing
- **Description**:
  - Font: Courier New, Monaco, monospace
  - Size: 18px, Weight: 500
  - Letter spacing and opacity

## Usage

To test a specific configuration, update `.env.local`:

```bash
# Override title and description
VITE_DASHBOARD_URL=/test-header/test-header-override-title-description-split/manifest.json

# Title positions
VITE_DASHBOARD_URL=/test-header/test-header-title-positions-split/manifest.json

# Description positions
VITE_DASHBOARD_URL=/test-header/test-header-description-positions-split/manifest.json

# Sections with children
VITE_DASHBOARD_URL=/test-header/test-header-sections-children-split/manifest.json

# Custom fonts
VITE_DASHBOARD_URL=/test-header/test-header-custom-fonts-split/manifest.json

# Sections structure (recommended)
VITE_DASHBOARD_URL=/test-header/test-header-sections-split/manifest.json

# Advanced sections structure
VITE_DASHBOARD_URL=/test-header/test-header-sections-advanced-split/manifest.json

# Auto-detect simple (no sections defined)
VITE_DASHBOARD_URL=/test-header/test-header-auto-detect-simple-split/manifest.json

# Legacy structure (titlePosition/descriptionPosition)
VITE_DASHBOARD_URL=/test-header/test-header-legacy-structure-split/manifest.json

# No sections (with children)
VITE_DASHBOARD_URL=/test-header/test-header-no-sections-split/manifest.json
```

### 6. test-header-sections-split
**Purpose**: Test the new sections structure (recommended structure)
- **Left section**: Logo (flex layout)
- **Center section**: Title and description (grid layout, 2 rows)
- **Right section**: Navigation component (flex layout)
- Uses modern styling: backdrop filter, box shadow, border
- Demonstrates the recommended three-section structure

### 7. test-header-sections-advanced-split
**Purpose**: Test advanced sections structure with multiple plugins
- **Left section**: Logo plugin
- **Center section**: Title and description (grid layout)
- **Right section**: Multiple plugins (user menu, notifications, navigation)
- Advanced styling: gradient background, blur effects, custom colors
- Shows how to add multiple plugins to sections

### 8. test-header-auto-detect-simple-split
**Purpose**: Test automatic sections structure detection (no sections defined)
- **Configuration**: Only `showTitle`, `showDescription`, `showLogo` enabled
- **No sections property**: System automatically detects and uses sections structure
- **Expected**: Header should automatically use sections structure with default layout
- **Use case**: Simplest configuration for basic headers

### 9. test-header-legacy-structure-split
**Purpose**: Test legacy structure with `titlePosition` and `descriptionPosition`
- **Configuration**: Uses `titlePosition` and `descriptionPosition` (no sections)
- **Legacy structure**: System should use legacy structure, not sections
- **Expected**: Header should use grid layout with explicit title/description positioning
- **Use case**: Testing backward compatibility with legacy configurations

### 10. test-header-no-sections-split
**Purpose**: Test header without sections but with children plugins
- **Configuration**: Has `children` array but no `sections` property
- **Legacy structure**: System should use legacy structure with children
- **Expected**: Header should render children using grid layout
- **Use case**: Testing legacy structure with custom plugins

## Other Test Files

- `test-header-empty-split`: Empty header configuration (uses all defaults)
- `test-header-logo-split`: Logo configuration with width/height
- `test-header-positioning-absolute-split`: Absolute positioning
- `test-header-positioning-grid-split`: Grid positioning
- `test-header-styles-split`: Various style configurations
- `test-header-title-description-split`: Basic title and description display
- `test-header-flex-layout-split`: Flex layout configuration
- `test-header-children-split`: Legacy children structure
