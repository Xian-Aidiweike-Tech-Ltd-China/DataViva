# Global Background Test Cases

This directory contains comprehensive test dashboards focused on **global background** behaviors. Each case is a split dashboard with `globalBackground.json` plus minimal pages to verify background rendering and layering.

## Test Cases

### Basic Background Types

1. **test-global-bg-solid** — Solid color background with opacity
   - Tests: Basic solid color, opacity control
   - Config: `backgroundColor: "#0b1f3a"`, `opacity: 0.9`

2. **test-global-bg-gradient** — Linear gradient background
   - Tests: CSS linear gradient support
   - Config: `linear-gradient(135deg, #667eea 0%, #764ba2 50%, #0f2027 100%)`

3. **test-global-bg-radial-gradient** — Radial gradient background
   - Tests: CSS radial gradient support
   - Config: `radial-gradient(circle at center, #667eea 0%, #764ba2 50%, #0f2027 100%)`

4. **test-global-bg-image** — Image background with cover sizing
   - Tests: Image URL background, backgroundSize: "cover"
   - Config: Image URL with cover sizing

5. **test-global-bg-svg** — SVG background via data URI
   - Tests: SVG data URI support, repeat pattern
   - Config: Base64 encoded SVG data URI

### Advanced Features

6. **test-global-bg-fixed** — Fixed background attachment (parallax)
   - Tests: `backgroundAttachment: "fixed"` for parallax effect
   - Config: Fixed attachment with scrollable content

7. **test-global-bg-opacity** — Background opacity variations
   - Tests: Different opacity levels (0.5)
   - Config: Semi-transparent background with gradient

8. **test-global-bg-repeat** — Background repeat patterns
   - Tests: `backgroundRepeat: "repeat"` with pattern
   - Config: Repeating SVG pattern

9. **test-global-bg-position** — Background position variations
   - Tests: Different background positions (top right, center, etc.)
   - Config: Positioned background with specific size

10. **test-global-bg-zindex** — Z-index layering
    - Tests: Different z-index values for layering
    - Config: z-index: 0 (lowest layer)

### Plugin-based Backgrounds

11. **test-global-bg-plugin-map** — Plugin-based background (GIS map)
    - Tests: Plugin-based background rendering
    - Config: GIS plugin with 3D map view

### Decorative Panels

12. **test-global-bg-panels** — Global decorative panels overlay
    - Tests: Multiple decorative panels with different styles
    - Config: 3 panels (top-left, top-right, bottom-center) with gradients and filters

### Combined Features

13. **test-global-bg-combined** — Combined background features
    - Tests: Multiple features together (gradient + opacity + panels)
    - Config: All features combined for comprehensive testing

## Usage

### Testing a Specific Case

Point `VITE_DASHBOARD_URL` in `.env.local` to a case manifest:

```bash
# Solid color background
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-solid/manifest.json

# Gradient background
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-gradient/manifest.json

# SVG background
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-svg/manifest.json

# Plugin-based background (GIS map)
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-plugin-map/manifest.json

# Decorative panels
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-panels/manifest.json

# Combined features
VITE_DASHBOARD_URL=/dashboard-test-json/test-global-bg/test-global-bg-combined/manifest.json
```

Then run:
```bash
npm run dev
```

### Testing All Cases

You can test all cases by switching the `VITE_DASHBOARD_URL` value in `.env.local` and restarting the dev server.

## Test Structure

All cases share a common structure:
- `manifest.json` - Dashboard manifest with file references
- `metadata.json` - Dashboard metadata (title, description)
- `navigation.json` - Navigation configuration
- `header.json` - Header configuration (optional)
- `globalBackground.json` - **Global background configuration** (main test file)
- `pages/test-page.json` - Simple test page with card plugins

Each test page contains 2 card plugins to verify:
- Background rendering
- Content layering over background
- Z-index ordering
- Opacity and transparency effects

## Test Coverage

### Background Types
- ✅ Solid color backgrounds
- ✅ Linear gradients
- ✅ Radial gradients
- ✅ Image backgrounds
- ✅ SVG backgrounds (data URIs)
- ✅ Plugin-based backgrounds (GIS maps)

### Background Properties
- ✅ Background size (cover, contain, specific sizes)
- ✅ Background position (center, top, right, etc.)
- ✅ Background repeat (repeat, no-repeat, repeat-x, repeat-y)
- ✅ Background attachment (fixed, scroll, local)
- ✅ Background opacity
- ✅ Z-index layering

### Advanced Features
- ✅ Decorative panels overlay
- ✅ Multiple decorative panels
- ✅ Panel positioning (absolute, grid-based)
- ✅ Panel styles (gradients, filters, shadows)
- ✅ Combined features

## Expected Behavior

1. **Global background persists** across page switches
2. **Background renders correctly** with all configured properties
3. **Content layers properly** above background (z-index ordering)
4. **Decorative panels** render at correct positions
5. **Opacity and transparency** work as expected
6. **Plugin backgrounds** (like GIS maps) render and are interactive

## Notes

- All backgrounds use `position: absolute` with full viewport coverage
- Default z-index is `1` for global backgrounds
- Decorative panels have higher z-index (1.5 for global, 2.5 for page)
- SVG backgrounds support both data URIs and file URLs
- Plugin backgrounds require the plugin to be installed and configured
