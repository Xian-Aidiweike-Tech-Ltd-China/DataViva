# .env.local Configuration Guide

## Overview

All 23 header test cases have been added to `.env.local` with clear categorization and descriptions.

## Quick Start

1. Open `/home/yuanshi/Work/products/dataviva/code/.env.local`
2. Find the test you want to run
3. Uncomment the `VITE_DASHBOARD_URL` line
4. Comment out the currently active test (if any)
5. Restart the development server

## Test Categories in .env.local

### Basic Tests (3 tests)
- Default Header
- Empty Header
- Basic Title and Description

### Auto-Detection Tests (3 tests)
- Auto-Detect Simple Scenario
- No Sections (Legacy structure)
- Legacy Structure

### Sections Structure Tests (3 tests)
- Sections Structure (Basic)
- Sections Structure (Advanced)
- Sections with Children Plugins

### Logo Tests (1 test)
- Logo Configuration

### Positioning Tests (3 tests)
- Grid Positioning
- Absolute Positioning
- String Positions

### Title/Description Positioning Tests (4 tests)
- Title Positions
- Description Positions
- Title and Description (Grid)
- Title and Description (Absolute)

### Styling Tests (4 tests)
- Header Styles
- Complex Background
- Custom Fonts
- Custom Fonts (Explicit)

### Layout Tests (1 test)
- Flex Layout

### Advanced Tests (1 test)
- Override Title and Description

## Example Usage

```bash
# To test sections structure
VITE_DASHBOARD_URL=/test-header/test-header-sections-split/manifest.json

# To test auto-detection
VITE_DASHBOARD_URL=/test-header/test-header-auto-detect-simple-split/manifest.json

# To test legacy structure
VITE_DASHBOARD_URL=/test-header/test-header-legacy-structure-split/manifest.json
```

## Current Active Test

The currently active test is:
```
VITE_DASHBOARD_URL=/test-header/test-header-positioning-grid-split/manifest.json
```

## Notes

- All tests use split mode (multiple JSON files)
- Each test is clearly documented with its purpose
- Tests are organized by category for easy navigation
- Only one `VITE_DASHBOARD_URL` should be active at a time
