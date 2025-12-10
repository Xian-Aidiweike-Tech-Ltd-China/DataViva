# Header Auto-Detection Improvements

## Overview

The header structure has been enhanced with automatic detection capabilities to simplify configuration for common use cases while maintaining full flexibility for complex scenarios.

## Key Improvements

### 1. Automatic Structure Detection

**Problem**: Simple headers (title/description/logo only) required explicit `sections` configuration, adding unnecessary complexity.

**Solution**: The system now automatically uses sections structure for simple scenarios, eliminating the need to define `sections` explicitly.

**When Auto-Detected**:
- Header has `showTitle`, `showDescription`, or `showLogo` enabled
- No complex positioning (`titlePosition`, `descriptionPosition`, `children`, `gridColumns`/`gridRows`)
- System automatically creates sections structure with sensible defaults

**When to Explicitly Define Sections**:
- Need custom layouts per section
- Want to add plugins to specific sections
- Need fine-grained control over section styling

### 2. Conditional Section Rendering

**Before**: Center section always rendered, even when empty.

**After**: Sections only render when they have content:
- **Left section**: Renders when logo is enabled or has children
- **Center section**: Renders when title/description are enabled or has children
- **Right section**: Renders when it has children

### 3. Default Section Creation

When auto-detection is active, default sections are automatically created:

- **Left section**: Flex layout, `justifyContent: flex-start`
- **Center section**: Grid layout (12 columns, 2 rows, 4px gap)
- **Right section**: Flex layout, `justifyContent: flex-end`

## Code Changes

### `usesSections()` Function

Now automatically detects simple scenarios:

```typescript
const usesSections = (headerConfig: HeaderConfig | undefined): boolean => {
  // Explicitly defined sections - always use sections structure
  if (headerConfig.sections) {
    return true;
  }
  
  // Auto-detect simple scenario
  const hasSimpleContent = 
    (headerConfig.showTitle !== false) ||
    (headerConfig.showDescription !== false) ||
    (headerConfig.showLogo !== false && headerConfig.logo?.src);
  
  const hasComplexPositioning = 
    headerConfig.titlePosition !== undefined ||
    headerConfig.descriptionPosition !== undefined ||
    (headerConfig.children && headerConfig.children.length > 0) ||
    (headerConfig.gridColumns !== undefined || headerConfig.gridRows !== undefined);
  
  // Auto-use sections structure for simple scenarios
  if (hasSimpleContent && !hasComplexPositioning) {
    return true;
  }
  
  return false;
};
```

### `getCenterSection()` Function

Automatically creates default center section for simple scenarios:

```typescript
const getCenterSection = (headerConfig: HeaderConfig | undefined): HeaderSection => {
  // If sections are explicitly defined, use them
  if (headerConfig.sections?.center) {
    return headerConfig.sections.center;
  }
  
  // Auto-create default center section for simple scenarios
  if (hasSimpleContent && !hasComplexPositioning && !headerConfig.sections) {
    return {
      layout: 'grid',
      gridColumns: 12,
      gridRows: 2,
      gap: '4px'
    };
  }
  
  return {};
};
```

### `shouldRenderCenterSection()` Function

Only renders when it has content:

```typescript
const shouldRenderCenterSection = (headerConfig: HeaderConfig | undefined): boolean => {
  // Check if center section has explicit content
  const hasContent = hasSectionContent(headerConfig.sections?.center);
  
  // Check if title or description should be displayed
  const shouldShowTitle = headerConfig.showTitle !== false;
  const shouldShowDescription = headerConfig.showDescription !== false;
  
  return hasContent || shouldShowTitle || shouldShowDescription;
};
```

## Examples

### Simple Configuration (Auto-Detected)

```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "showLogo": true,
    "logo": {
      "src": "/logo.png"
    }
  }
}
```

**Result**: Sections structure is automatically used with defaults.

### Explicit Sections (For Customization)

```json
{
  "header": {
    "showTitle": true,
    "sections": {
      "left": {
        "layout": "flex",
        "alignItems": "center"
      },
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2
      },
      "right": {
        "layout": "flex",
        "children": [
          {
            "id": "header-nav",
            "type": "navigation",
            "pluginId": "navigation"
          }
        ]
      }
    }
  }
}
```

### Legacy Structure (For Complex Positioning)

```json
{
  "header": {
    "showTitle": true,
    "titlePosition": {
      "gridColumn": { "start": 1, "span": 8 }
    },
    "gridColumns": 12,
    "gridRows": 2,
    "children": [
      {
        "id": "custom-widget",
        "type": "control",
        "pluginId": "custom"
      }
    ]
  }
}
```

## Benefits

1. **Simplified Configuration**: No need to define `sections` for basic headers
2. **Better Performance**: Sections only render when needed
3. **Backward Compatible**: Legacy structure still fully supported
4. **Flexible**: Can still explicitly define sections for customization
5. **Intuitive**: System automatically chooses the best structure

## Migration Guide

### For Simple Headers

**Before**:
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true,
    "sections": {
      "center": {
        "layout": "grid",
        "gridColumns": 12,
        "gridRows": 2
      }
    }
  }
}
```

**After** (Optional - can omit sections):
```json
{
  "header": {
    "showTitle": true,
    "showDescription": true
  }
}
```

### For Complex Headers

No changes needed - continue using explicit `sections` or legacy structure.

## Testing

All test cases have been updated to verify:
- Auto-detection for simple scenarios
- Conditional section rendering
- Default section creation
- Backward compatibility with legacy structure
