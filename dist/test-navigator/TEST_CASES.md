# Navigation Test Cases Index

This document provides a detailed index of all navigation test cases.

## Test Cases Summary

Total: **15 test cases**

### By Navigation Type

#### Buttons (10 cases)
1. `test-navigator-buttons-top-solid-bg` - Top position with solid background
2. `test-navigator-buttons-top-image-bg` - Top position with image background
3. `test-navigator-buttons-top-svg-bg` - Top position with SVG background
4. `test-navigator-buttons-horizontal` - Horizontal alignment mode (5 pages)
5. `test-navigator-buttons-vertical` - Left position (vertical layout, 4 pages)
6. `test-navigator-buttons-bottom` - Bottom position
7. `test-navigator-buttons-right` - Right position (vertical layout)
8. `test-navigator-alignment-left` - Left horizontal alignment
9. `test-navigator-alignment-right` - Right horizontal alignment
10. `test-navigator-alignment-space-between` - Space-between alignment

#### Tabs (2 cases)
11. `test-navigator-tabs-horizontal` - Horizontal tabs with line style
12. `test-navigator-tabs-card` - Card-style tabs

#### Custom (1 case)
13. `test-navigator-custom` - Custom HTML navigation

#### Special Tests (2 cases)
14. `test-navigator-states-active` - Active/inactive state styling (defaultPage: page2)
15. `test-navigator-gradient-bg` - Gradient background

## Test Coverage

### ✅ Navigation Types
- [x] buttons
- [x] tabs
- [x] custom

### ✅ Positions
- [x] top
- [x] bottom
- [x] left (vertical)
- [x] right (vertical)

### ✅ Backgrounds
- [x] Solid colors
- [x] Gradients (linear)
- [x] Images (URL)
- [x] SVG (data URI)

### ✅ Horizontal Alignment
- [x] left
- [x] center
- [x] right
- [x] space-between

### ✅ Vertical Alignment
- [x] center
- [x] flex-start

### ✅ Button States
- [x] Active state (activeColor, activeTextColor, activeBorderColor, activeBoxShadow)
- [x] Inactive state (color, textColor, borderColor, boxShadow)
- [x] Hover state (hover.backgroundColor, hover.textColor, hover.transform)

### ✅ Tab Styles
- [x] line
- [x] card

## Quick Reference

### Test Buttons Navigation
```bash
# Solid background
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-solid-bg/manifest.json

# Image background
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-image-bg/manifest.json

# SVG background
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-svg-bg/manifest.json
```

### Test Positions
```bash
# Top
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-solid-bg/manifest.json

# Bottom
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-bottom/manifest.json

# Left (vertical)
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-vertical/manifest.json

# Right (vertical)
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-right/manifest.json
```

### Test Alignment
```bash
# Left alignment
VITE_DASHBOARD_URL=/test-navigator/test-navigator-alignment-left/manifest.json

# Right alignment
VITE_DASHBOARD_URL=/test-navigator/test-navigator-alignment-right/manifest.json

# Space-between
VITE_DASHBOARD_URL=/test-navigator/test-navigator-alignment-space-between/manifest.json

# Horizontal mode (space-between with wrap)
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-horizontal/manifest.json
```

### Test States
```bash
# Active/inactive states (page2 is active by default)
VITE_DASHBOARD_URL=/test-navigator/test-navigator-states-active/manifest.json
```

### Test Backgrounds
```bash
# Gradient
VITE_DASHBOARD_URL=/test-navigator/test-navigator-gradient-bg/manifest.json

# Image
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-image-bg/manifest.json

# SVG
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-svg-bg/manifest.json
```

### Test Tabs
```bash
# Line style
VITE_DASHBOARD_URL=/test-navigator/test-navigator-tabs-horizontal/manifest.json

# Card style
VITE_DASHBOARD_URL=/test-navigator/test-navigator-tabs-card/manifest.json
```

### Test Custom Navigation
```bash
VITE_DASHBOARD_URL=/test-navigator/test-navigator-custom/manifest.json
```

