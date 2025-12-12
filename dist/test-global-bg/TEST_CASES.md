# Global Background Test Cases Index

## Overview

This directory contains **14 comprehensive test cases** for global background functionality, covering all background types, properties, and advanced features.

## Test Cases List

### 1. test-global-bg-solid
**Purpose:** Test solid color background with opacity  
**Key Features:**
- Solid color: `#0b1f3a`
- Opacity: `0.9`
- Basic container styling

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-solid/manifest.json
```

---

### 2. test-global-bg-gradient
**Purpose:** Test linear gradient background  
**Key Features:**
- Linear gradient: `135deg, #667eea → #764ba2 → #0f2027`
- Background size: `cover`
- Background position: `center`

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-gradient/manifest.json
```

---

### 3. test-global-bg-radial-gradient
**Purpose:** Test radial gradient background  
**Key Features:**
- Radial gradient: `circle at center`
- Colors: `#667eea → #764ba2 → #0f2027`
- Background size: `cover`

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-radial-gradient/manifest.json
```

---

### 4. test-global-bg-image
**Purpose:** Test image background  
**Key Features:**
- Image URL background
- Background size: `cover`
- Background position: `center`
- Background repeat: `no-repeat`

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-image/manifest.json
```

---

### 5. test-global-bg-svg
**Purpose:** Test SVG background via data URI  
**Key Features:**
- SVG data URI (base64 encoded)
- Background size: `cover`
- Background repeat: `repeat`
- Pattern background

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-svg/manifest.json
```

---

### 6. test-global-bg-fixed
**Purpose:** Test fixed background attachment (parallax effect)  
**Key Features:**
- Background attachment: `fixed`
- Scrollable content to test parallax
- Gradient background

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-fixed/manifest.json
```

---

### 7. test-global-bg-opacity
**Purpose:** Test background opacity variations  
**Key Features:**
- Opacity: `0.5` (semi-transparent)
- Combined with gradient
- Tests transparency effects

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-opacity/manifest.json
```

---

### 8. test-global-bg-repeat
**Purpose:** Test background repeat patterns  
**Key Features:**
- Background repeat: `repeat`
- SVG pattern background
- Background size: `100px 100px`
- Tiled pattern effect

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-repeat/manifest.json
```

---

### 9. test-global-bg-position
**Purpose:** Test different background positions  
**Key Features:**
- Background position: `top right`
- Background size: `50% 50%`
- Background repeat: `no-repeat`
- Positioned gradient

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-position/manifest.json
```

---

### 10. test-global-bg-zindex
**Purpose:** Test z-index layering  
**Key Features:**
- Z-index: `0` (lowest layer)
- Tests layering with content
- Gradient background

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-zindex/manifest.json
```

---

### 11. test-global-bg-plugin-map
**Purpose:** Test plugin-based background (GIS map)  
**Key Features:**
- Plugin type: `map`
- Plugin ID: `gis`
- 3D map view with terrain
- Interactive map background

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-plugin-map/manifest.json
```

---

### 12. test-global-bg-plugin-echarts
**Purpose:** Test plugin-based background (ECharts animated visualization)  
**Key Features:**
- Plugin type: `map`
- Plugin ID: `echarts`
- Animated scatter plot with ripple effects
- Animated lines with trail effects
- Transparent background with decorative graphics
- Non-interactive background (pointerEvents: none)

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-plugin-echarts/manifest.json
```

---

### 13. test-global-bg-panels
**Purpose:** Test global decorative panels overlay  
**Key Features:**
- 3 decorative panels:
  - Top-left: Blur effect panel
  - Top-right: Linear gradient panel
  - Bottom-center: Radial gradient panel
- Multiple panel styles and positions
- Panel content types

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-panels/manifest.json
```

---

### 14. test-global-bg-combined
**Purpose:** Test combined background features  
**Key Features:**
- Gradient background
- Opacity control
- Decorative panels
- All features combined

**Usage:**
```bash
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-combined/manifest.json
```

---

## Quick Test Guide

### Run All Tests

1. Update `.env.local`:
```bash
# Test case 1: Solid background
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-solid/manifest.json

# Test case 2: Gradient background
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-gradient/manifest.json

# ... and so on for each test case
```

2. Start dev server:
```bash
npm run dev
```

3. Open browser and verify:
   - Background renders correctly
   - Content layers properly above background
   - All configured properties work as expected

### Test Checklist

For each test case, verify:
- [ ] Background renders correctly
- [ ] Background persists across page switches
- [ ] Content is visible above background
- [ ] Z-index ordering is correct
- [ ] Opacity/transparency works
- [ ] Background properties (size, position, repeat) work
- [ ] Decorative panels render (if applicable)
- [ ] Plugin backgrounds work (if applicable)

---

## Test Coverage Summary

### Background Types ✅
- Solid color backgrounds
- Linear gradients
- Radial gradients
- Image backgrounds
- SVG backgrounds (data URIs)
- Plugin-based backgrounds (GIS map, ECharts)

### Background Properties ✅
- Background size (cover, contain, specific sizes)
- Background position (center, top, right, etc.)
- Background repeat (repeat, no-repeat)
- Background attachment (fixed, scroll)
- Background opacity
- Z-index layering

### Advanced Features ✅
- Decorative panels
- Multiple panels
- Panel positioning (absolute, grid)
- Panel styles (gradients, filters, shadows)
- Combined features

---

*Total Test Cases: 14*  
*Last Updated: December 12, 2025*
