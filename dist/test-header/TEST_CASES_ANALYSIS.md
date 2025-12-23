# Header Test Cases Analysis

## Overview

This directory contains 20 test cases covering all aspects of header configuration. All tests use split mode (multiple JSON files) for better organization.

## Test Cases Summary

### Basic Tests (3 cases)

#### 1. test-header-default-split
**Purpose**: Test default header with auto-detected sections structure
- **Structure**: Auto-detected sections (no explicit sections defined)
- **Content**: Title, description, logo
- **Layout**: Default sections structure
- **Key Feature**: Demonstrates automatic structure detection

#### 2. test-header-empty-split
**Purpose**: Test empty header configuration (uses all defaults)
- **Structure**: Minimal sections (only center with defaults)
- **Content**: None explicitly defined
- **Layout**: Default grid layout
- **Key Feature**: Tests default behavior

#### 3. test-header-title-description-split
**Purpose**: Test basic title and description display
- **Structure**: Sections with grid layout
- **Content**: Title and description with custom styles
- **Layout**: Grid (12 columns, 2 rows)
- **Key Feature**: Basic content display

### Sections Structure Tests (3 cases)

#### 4. test-header-sections-split
**Purpose**: Test recommended sections structure
- **Structure**: Explicit sections (left, center, right)
- **Content**: Logo (left), title/description (center), navigation (right)
- **Layout**: Flex (left/right), Grid (center)
- **Key Feature**: Modern three-section structure with styling

#### 5. test-header-sections-advanced-split
**Purpose**: Test advanced sections with multiple plugins
- **Structure**: Explicit sections with multiple children
- **Content**: Logo plugin, title/description, user menu, notifications, navigation
- **Layout**: Grid (center), Flex (left/right)
- **Key Feature**: Multiple plugins per section, gradient background

#### 6. test-header-children-split
**Purpose**: Test children plugins in sections
- **Structure**: Sections with children plugins
- **Content**: Custom logo, title, description, search, buttons (all as plugins)
- **Layout**: Grid (center), Flex (left/right)
- **Key Feature**: All content from plugins, native elements disabled

### Logo Tests (1 case)

#### 7. test-header-logo-split
**Purpose**: Test logo configuration
- **Structure**: Sections with logo
- **Content**: Logo with custom width/height and styling
- **Layout**: Flex (left), Grid (center)
- **Key Feature**: Logo styling and positioning

### Positioning Tests (3 cases)

#### 8. test-header-positioning-grid-split
**Purpose**: Test grid positioning
- **Structure**: Sections with grid positioning
- **Content**: Title, description, logo
- **Layout**: Grid positioning (gridColumn, gridRow)
- **Key Feature**: Grid-based positioning

#### 9. test-header-positioning-absolute-split
**Purpose**: Test absolute positioning
- **Structure**: Sections with absolute positioning
- **Content**: Title, description, logo
- **Layout**: Absolute positioning
- **Key Feature**: Absolute positioning with z-index

#### 10. test-header-string-positions-split
**Purpose**: Test string-based positioning keywords
- **Structure**: Sections with string positions
- **Content**: Logo (left), title (top-left), description (bottom-right)
- **Layout**: String position keywords
- **Key Feature**: Simplified positioning with keywords

### Title/Description Positioning Tests (4 cases)

#### 11. test-header-title-positions-split
**Purpose**: Test title positioning and alignment
- **Structure**: Sections with title alignment
- **Content**: Title centered (horizontal and vertical)
- **Layout**: Flex column (center section)
- **Key Feature**: Title alignment (horizontal: center, vertical: center)

#### 12. test-header-description-positions-split
**Purpose**: Test description positioning
- **Structure**: Sections with description alignment
- **Content**: Title (left), description (right)
- **Layout**: Grid (center section)
- **Key Feature**: Description right alignment

#### 13. test-header-title-description-grid-split
**Purpose**: Test title and description in grid layout
- **Structure**: Sections with grid layout
- **Content**: Title and description with grid positioning
- **Layout**: Grid (12 columns, 2 rows)
- **Key Feature**: Grid-based title/description positioning

#### 14. test-header-title-description-absolute-split
**Purpose**: Test title and description with absolute positioning
- **Structure**: Sections with absolute layout
- **Content**: Title and description absolutely positioned
- **Layout**: Absolute positioning
- **Key Feature**: Absolute positioning for title/description

### Styling Tests (4 cases)

#### 15. test-header-styles-split
**Purpose**: Test header styling configuration and `header.styles` override priority
- **Structure**: Sections with styling
- **Content**: Title, description, logo
- **Layout**: Default sections
- **Key Feature**:
  - Use semantic fields for base styles (`background`, `border`, `padding`, etc.)
  - Use `header.styles` for additional/override styles (e.g. `backgroundColor`, `color`, `borderBottom`, `padding`, `letterSpacing`)
  - Validate that `styles` can override base style fields

#### 16. test-header-background-complex-split
**Purpose**: Test complex background configurations
- **Structure**: Sections with complex background
- **Content**: Title, description, logo
- **Layout**: Default sections
- **Key Feature**: Gradient, image, pattern, blur, opacity

#### 17. test-header-custom-fonts-split
**Purpose**: Test custom fonts for title and description
- **Structure**: Sections with custom fonts
- **Content**: Title (Inter font), description (Roboto Mono font)
- **Layout**: Grid (center)
- **Key Feature**: Custom font families

#### 18. test-header-custom-fonts-explicit-split
**Purpose**: Test explicit custom fonts
- **Structure**: Sections with explicit fonts
- **Content**: Title (Poppins font), description (Montserrat font)
- **Layout**: Grid (center)
- **Key Feature**: Explicit font family definitions

### Layout Tests (1 case)

#### 19. test-header-flex-layout-split
**Purpose**: Test flex layout configuration
- **Structure**: Sections with flex layout
- **Content**: Title and description
- **Layout**: Flex column (center section)
- **Key Feature**: Flex layout for center section

### Advanced Tests (1 case)

#### 20. test-header-override-title-description-split
**Purpose**: Test overriding title and description
- **Structure**: Sections with overridden content
- **Content**: Custom title and description (overrides metadata)
- **Layout**: Flex column (center)
- **Key Feature**: Header-level title/description override

## Test Categories

### By Structure Type
- **Auto-detected Sections**: 1, 2
- **Explicit Sections**: 4, 5, 6
- **Legacy Structure**: None (all converted to sections)

### By Layout Type
- **Grid Layout**: 1, 2, 3, 4, 5, 6, 7, 13, 15, 16, 17, 18
- **Flex Layout**: 11, 19, 20
- **Absolute Layout**: 9, 14

### By Feature
- **Positioning**: 8, 9, 10, 11, 12, 13, 14
- **Styling**: 15, 16, 17, 18
- **Plugins**: 5, 6
- **Auto-detection**: 1, 2

## Usage in .env.local

All test paths are documented in `.env.local` with clear categories:

```bash
# Basic Tests
VITE_DASHBOARD_URL=/test-header/test-header-default-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-empty-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-title-description-split/manifest.json

# Sections Structure Tests
VITE_DASHBOARD_URL=/test-header/test-header-sections-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-sections-advanced-split/manifest.json
VITE_DASHBOARD_URL=/test-header/test-header-children-split/manifest.json

# ... and 14 more test cases
```

## Testing Strategy

1. **Start with basic tests** (1-3) to understand default behavior
2. **Test sections structure** (4-6) to see recommended patterns
3. **Test positioning** (8-14) to understand layout options
4. **Test styling** (15-18) to see visual customization
5. **Test advanced features** (20) for edge cases

## Notes

- All tests use split mode for better organization
- Each test has a clear, single purpose
- Tests are organized by feature category
- All tests have been updated to use sections structure
- Auto-detection is tested in test-header-default-split
