# Pixel Value Support in JSON Schema

## Overview
All pixel-related properties in JSON schemas now support both **string** and **number** types. When a number is provided, it will be automatically converted to a CSS string with 'px' suffix.

Additionally, **padding** and **margin** properties support two formats:
1. **Merged format**: Single value (e.g., `padding: "10px"` or `padding: 10`)
2. **Separate format**: Individual side properties (e.g., `paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`)

## Supported Properties

### Header Configuration
- `width`: `string | number` - Header width
- `height`: `string | number` - Header height
- `padding`: `string | number` - Header padding (merged format)
- `paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`: `string | number` - Individual padding sides
- `gap`: `string | number` - Gap between elements
- `border.width`: `string | number` - Border width
- `border.radius`: `string | number` - Border radius
- `borderRadius`: `string | number` - Border radius (top-level)
- `titleStyle.fontSize`: `string | number` - Title font size
- `titleStyle.margin`: `string | number` - Title margin (merged format)
- `titleStyle.marginLeft`, `marginRight`, `marginTop`, `marginBottom`: `string | number` - Individual margin sides
- `titleStyle.padding`: `string | number` - Title padding (merged format)
- `titleStyle.paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`: `string | number` - Individual padding sides
- `titleStyle.letterSpacing`: `string | number` - Title letter spacing
- `descriptionStyle.fontSize`: `string | number` - Description font size
- `descriptionStyle.margin`: `string | number` - Description margin (merged format)
- `descriptionStyle.marginLeft`, `marginRight`, `marginTop`, `marginBottom`: `string | number` - Individual margin sides
- `descriptionStyle.padding`: `string | number` - Description padding (merged format)
- `descriptionStyle.paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`: `string | number` - Individual padding sides
- `logo.width`: `string | number` - Logo width
- `logo.height`: `string | number` - Logo height
- `logo.style.width`: `string | number` - Logo style width
- `logo.style.height`: `string | number` - Logo style height
- `logo.style.maxWidth`: `string | number` - Logo max width
- `logo.style.maxHeight`: `string | number` - Logo max height

### Navigation Configuration
- `buttonStyle.padding`: `string | number` - Button padding (merged format)
- `buttonStyle.paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`: `string | number` - Individual padding sides
- `buttonStyle.fontSize`: `string | number` - Button font size
- `buttonStyle.borderRadius`: `string | number` - Button border radius
- `tabStyle.padding`: `string | number` - Tab padding (merged format)
- `tabStyle.paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`: `string | number` - Individual padding sides
- `tabStyle.fontSize`: `string | number` - Tab font size
- `tabStyle.borderRadius`: `string | number` - Tab border radius

### Section Configuration
- `sections.*.padding`: `string | number` - Section padding (merged format)
- `sections.*.paddingLeft`, `paddingRight`, `paddingTop`, `paddingBottom`: `string | number` - Individual padding sides
- `sections.*.margin`: `string | number` - Section margin (merged format)
- `sections.*.marginLeft`, `marginRight`, `marginTop`, `marginBottom`: `string | number` - Individual margin sides
- `sections.*.gap`: `string | number` - Section gap
- `sections.*.border.width`: `string | number` - Section border width
- `sections.*.border.radius`: `string | number` - Section border radius

## Padding and Margin Formats

### Format 1: Merged Format (Single Value)
```json
{
  "header": {
    "padding": "20px",
    "titleStyle": {
      "margin": 10
    }
  }
}
```

### Format 2: Separate Format (Individual Sides)
```json
{
  "header": {
    "paddingTop": 20,
    "paddingBottom": 20,
    "paddingLeft": 24,
    "paddingRight": 24,
    "titleStyle": {
      "marginTop": 10,
      "marginBottom": 5,
      "marginLeft": 0,
      "marginRight": 0
    }
  }
}
```

### Priority Rules
- If separate properties (paddingLeft/Right/Top/Bottom) are defined, they take priority over merged `padding`
- If only merged `padding` is defined, it applies to all sides
- Same rules apply to `margin` properties

## Examples

### Using Numbers (Auto-converted to 'px')
```json
{
  "header": {
    "width": 100,
    "height": 80,
    "padding": 20,
    "titleStyle": {
      "fontSize": 32,
      "margin": 10,
      "letterSpacing": 1
    }
  }
}
```

**Result**: 
- `width: "100px"`
- `height: "80px"`
- `padding: "20px"`
- `fontSize: "32px"`
- `margin: "10px"`
- `letterSpacing: "1px"`

### Using Strings (Used as-is)
```json
{
  "header": {
    "width": "100%",
    "height": "auto",
    "padding": "20px 24px",
    "titleStyle": {
      "fontSize": "2rem",
      "margin": "10px 0"
    }
  }
}
```

**Result**: Values are used exactly as provided.

### Mixed Usage
```json
{
  "header": {
    "width": 1200,
    "height": "auto",
    "padding": "16px 24px",
    "titleStyle": {
      "fontSize": 28,
      "margin": "8px 0"
    }
  }
}
```

**Result**: Numbers are converted to 'px', strings are used as-is.

## Implementation Details

The conversion is handled automatically in the composables:
- `useDashboardHeader.ts` - Header styles
- `useDashboardNavigation.ts` - Navigation styles
- `useDashboardPages.ts` - Page styles

All pixel-related properties are checked with:
```typescript
const value = typeof config.property === 'number' 
  ? `${config.property}px` 
  : config.property;
```

## Benefits

1. **Flexibility**: Use numbers for simple pixel values, strings for complex CSS values
2. **Consistency**: All pixel values are handled uniformly
3. **Backward Compatible**: Existing string values continue to work
4. **Developer Friendly**: Easier to write JSON with numbers instead of strings
