# CSS calc() Support for Width, Height, and Related Properties

## Overview

All width, height, and related CSS length properties now support CSS `calc()` expressions and other CSS functions (e.g., `var()`, `min()`, `max()`, `clamp()`). This allows for dynamic, calculated dimensions based on viewport size, container dimensions, or CSS variables.

## Supported Properties

The following properties support `calc()` and other CSS functions:

### Header Configuration (`HeaderConfig`)
- `width` - Header container width
- `height` - Header container height
- `margin` - Header margin (all sides)
- `marginTop` - Top margin
- `marginLeft` - Left margin
- `marginRight` - Right margin
- `marginBottom` - Bottom margin
- `padding` - Header padding
- `logo.width` - Logo width
- `logo.height` - Logo height
- `logo.style.width` - Logo style width
- `logo.style.height` - Logo style height
- `logo.style.maxWidth` - Logo max width
- `logo.style.maxHeight` - Logo max height
- `border.width` - Border width
- `position.width` - Position width (UnifiedPosition)
- `position.height` - Position height (UnifiedPosition)

### Header Sections (`HeaderSection`)
- `width` - Section width
- `height` - Section height
- `margin` - Section margin
- `marginTop`, `marginLeft`, `marginRight`, `marginBottom` - Individual margins
- `padding` - Section padding
- `border.width` - Section border width

### Page Configuration (`PageConfig`)
- `width` - Page width
- `height` - Page height
- `border.width` - Page border width

### Navigation Configuration (`NavigationConfig`)
- `position.width` - Navigation position width
- `position.height` - Navigation position height
- `border.width` - Navigation border width

## Implementation

The `toPx()` helper function in `src/composables/useDashboardHeader/helpers.ts` handles the conversion:

```typescript
export function toPx(value: string | number | undefined): string | undefined {
  if (value === undefined || value === null) return undefined;
  
  if (typeof value === 'number') {
    return `${value}px`;  // Numbers converted to px
  }
  
  if (typeof value === 'string') {
    const trimmed = value.trim();
    // CSS functions (calc, var, etc.) are preserved as-is
    if (trimmed.startsWith('calc(') || 
        trimmed.startsWith('var(') || 
        trimmed.startsWith('min(') ||
        trimmed.startsWith('max(') ||
        trimmed.startsWith('clamp(') ||
        /^-?\d*\.?\d+(px|em|rem|%|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc)$/i.test(trimmed)) {
      return trimmed;  // Already has units or is a CSS function
    }
    // Plain number strings get px added
    if (/^-?\d*\.?\d+$/.test(trimmed)) {
      return `${trimmed}px`;
    }
    // Other values (auto, inherit, etc.) used as-is
    return trimmed;
  }
  
  return String(value);
}
```

## Usage Examples

### Header Width with calc()

```json
{
  "header": {
    "width": "calc(100% - 40px)"
  }
}
```

### Header Height with Viewport Units

```json
{
  "header": {
    "height": "calc(10vh - 20px)"
  }
}
```

### Logo Width with CSS Variable

```json
{
  "header": {
    "logo": {
      "width": "var(--logo-width, 120px)"
    }
  }
}
```

### Section Width with calc()

```json
{
  "header": {
    "sections": {
      "left": {
        "width": "calc(25% - 10px)"
      },
      "center": {
        "width": "calc(50% - 20px)"
      },
      "right": {
        "width": "calc(25% - 10px)"
      }
    }
  }
}
```

### Border Width with calc()

```json
{
  "header": {
    "border": {
      "width": "calc(2px + 0.1vw)"
    }
  }
}
```

### Margin with calc()

```json
{
  "header": {
    "marginTop": "calc(20px + 2vh)",
    "marginLeft": "calc(5% + 10px)",
    "marginRight": "calc(5% + 10px)"
  }
}
```

## Supported CSS Functions

- `calc()` - Mathematical calculations
- `var()` - CSS custom properties (variables)
- `min()` - Minimum value
- `max()` - Maximum value
- `clamp()` - Clamp value between min and max

## Value Types

The system supports three types of values:

1. **Numbers**: Automatically converted to pixels
   - `100` → `"100px"`
   - `50` → `"50px"`

2. **Strings with units**: Used as-is
   - `"100px"` → `"100px"`
   - `"50%"` → `"50%"`
   - `"2em"` → `"2em"`

3. **CSS functions**: Preserved as-is
   - `"calc(100% - 20px)"` → `"calc(100% - 20px)"`
   - `"var(--width)"` → `"var(--width)"`
   - `"min(100px, 50%)"` → `"min(100px, 50%)"`

4. **CSS keywords**: Used as-is
   - `"auto"` → `"auto"`
   - `"inherit"` → `"inherit"`
   - `"initial"` → `"initial"`

## Files Modified

- `src/composables/useDashboardHeader/helpers.ts` - Updated `toPx()` function
- `src/composables/useDashboardHeader/styles.ts` - Updated all width/height handling
- `src/composables/useDashboardHeader/sections.ts` - Updated section width/height handling
- `src/composables/useDashboardHeader/positioning.ts` - Updated position width/height handling
- `src/composables/useDashboardPages.ts` - Updated page width/height handling
- `src/composables/useDashboardNavigation.ts` - Updated navigation width/height handling

## Testing

All existing tests pass with the new `calc()` support. The implementation is backward compatible:
- Numbers still work as before (converted to px)
- Existing string values with units continue to work
- New `calc()` expressions are now supported
