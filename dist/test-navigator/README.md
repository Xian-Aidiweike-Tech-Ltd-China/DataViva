# Navigation Component Test Cases

This directory contains test cases for the dashboard navigation component, covering different navigation types, positions, backgrounds, and alignment modes.

## Test Cases Overview

### 1. Navigation Types
- **buttons**: Button-style navigation
- **tabs**: Tab-style navigation
- **custom**: Custom HTML navigation

### 2. Positions
- **top**: Navigation at the top
- **bottom**: Navigation at the bottom
- **left**: Navigation on the left (vertical)
- **right**: Navigation on the right (vertical)

### 3. Backgrounds
- **Solid colors**: Single color backgrounds
- **Gradients**: Linear and radial gradients
- **Images**: Background images (PNG, JPG)
- **SVG**: SVG backgrounds (data URIs and URLs)

### 4. Alignment Modes
- **Horizontal**: `horizontal: 'left' | 'center' | 'right' | 'space-between' | 'space-around' | 'space-evenly'`
- **Vertical**: `vertical: 'top' | 'center' | 'bottom' | 'stretch'`

### 5. States
- **Active**: Active page button/tab styling
- **Inactive**: Inactive page button/tab styling
- **Hover**: Hover state styling

## Test Case List

### Buttons Navigation

1. **test-navigator-buttons-top-solid-bg**
   - Type: buttons
   - Position: top
   - Background: Solid color (#f0f0f0)
   - Alignment: center/center
   - Features: Round buttons with hover effects

2. **test-navigator-buttons-top-image-bg**
   - Type: buttons
   - Position: top
   - Background: Image (Unsplash)
   - Alignment: center/center
   - Features: Buttons with semi-transparent background over image

3. **test-navigator-buttons-top-svg-bg**
   - Type: buttons
   - Position: top
   - Background: SVG data URI (gradient pattern)
   - Alignment: center/center
   - Features: Buttons with SVG background

4. **test-navigator-buttons-horizontal**
   - Type: buttons
   - Position: top
   - Background: White
   - Alignment: space-between/center (horizontal mode)
   - Features: 5 pages, wrap enabled

5. **test-navigator-buttons-vertical**
   - Type: buttons
   - Position: left
   - Background: Dark gradient
   - Alignment: center/flex-start (vertical mode)
   - Features: Vertical sidebar navigation

6. **test-navigator-buttons-bottom**
   - Type: buttons
   - Position: bottom
   - Background: Gradient
   - Alignment: center/center
   - Features: Bottom navigation bar

7. **test-navigator-buttons-right**
   - Type: buttons
   - Position: right
   - Background: Light gray
   - Alignment: center/flex-start
   - Features: Right sidebar navigation

### Tabs Navigation

8. **test-navigator-tabs-horizontal**
   - Type: tabs
   - Position: top
   - Background: White
   - Alignment: left/center
   - Features: Line-style tabs

9. **test-navigator-tabs-card**
   - Type: tabs
   - Position: top
   - Background: Light gray
   - Alignment: left/center
   - Features: Card-style tabs

### Alignment Tests

10. **test-navigator-alignment-left**
    - Type: buttons
    - Position: top
    - Alignment: left/center
    - Features: Left-aligned navigation

11. **test-navigator-alignment-right**
    - Type: buttons
    - Position: top
    - Alignment: right/center
    - Features: Right-aligned navigation

12. **test-navigator-alignment-space-between**
    - Type: buttons
    - Position: top
    - Alignment: space-between/center
    - Features: Space-between distribution

### State Tests

13. **test-navigator-states-active**
    - Type: buttons
    - Position: top
    - Default page: page2
    - Features: Distinct active/inactive states with different colors and shadows

### Background Tests

14. **test-navigator-gradient-bg**
    - Type: buttons
    - Position: top
    - Background: Linear gradient (purple to violet)
    - Features: Buttons with gradient background

### Custom Navigation

15. **test-navigator-custom**
    - Type: custom
    - Position: top
    - Features: Custom HTML navigation with placeholders

## Test Case Structure

Each test case follows this structure:
```
test-navigator-{type}-{position}-{feature}/
├── manifest.json
├── metadata.json
├── navigation.json
└── pages/
    ├── page1.json
    ├── page2.json
    └── page3.json
```

## Usage

To test a specific navigation configuration, uncomment the corresponding line in `.env.local`:

```bash
# Buttons with solid background
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-solid-bg/manifest.json

# Buttons with image background
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-image-bg/manifest.json

# Buttons with SVG background
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-top-svg-bg/manifest.json

# Horizontal alignment
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-horizontal/manifest.json

# Vertical position (left)
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-vertical/manifest.json

# Bottom position
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-bottom/manifest.json

# Right position
VITE_DASHBOARD_URL=/test-navigator/test-navigator-buttons-right/manifest.json

# Tabs horizontal
VITE_DASHBOARD_URL=/test-navigator/test-navigator-tabs-horizontal/manifest.json

# Tabs card style
VITE_DASHBOARD_URL=/test-navigator/test-navigator-tabs-card/manifest.json

# Left alignment
VITE_DASHBOARD_URL=/test-navigator/test-navigator-alignment-left/manifest.json

# Right alignment
VITE_DASHBOARD_URL=/test-navigator/test-navigator-alignment-right/manifest.json

# Space-between alignment
VITE_DASHBOARD_URL=/test-navigator/test-navigator-alignment-space-between/manifest.json

# Active/inactive states
VITE_DASHBOARD_URL=/test-navigator/test-navigator-states-active/manifest.json

# Gradient background
VITE_DASHBOARD_URL=/test-navigator/test-navigator-gradient-bg/manifest.json

# Custom HTML navigation
VITE_DASHBOARD_URL=/test-navigator/test-navigator-custom/manifest.json
```

