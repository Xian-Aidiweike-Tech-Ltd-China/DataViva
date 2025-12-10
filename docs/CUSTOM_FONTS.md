# Custom Fonts Guide

## Overview

You can use custom fonts (fonts not installed on the system) in your dashboard configuration. The `fontFamily` property in `titleStyle` and `descriptionStyle` accepts any font name, but the font must be loaded first.

## Method 1: Google Fonts (Recommended)

### Step 1: Add Font Link to index.html

Edit `index.html` and add the Google Fonts link in the `<head>` section:

```html
<head>
  <!-- ... other head content ... -->
  
  <!-- Google Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Roboto+Mono:wght@400;700&display=swap" rel="stylesheet">
  
  <!-- ... rest of head content ... -->
</head>
```

### Step 2: Use Font in JSON Configuration

In your dashboard JSON, use the font name in `titleStyle` or `descriptionStyle`:

```json
{
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif",
      "fontSize": 32,
      "fontWeight": 700
    },
    "descriptionStyle": {
      "fontFamily": "Roboto Mono, monospace",
      "fontSize": 16
    }
  }
}
```

### Popular Google Fonts Examples

**Inter (Modern Sans-serif):**
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```
```json
"fontFamily": "Inter, sans-serif"
```

**Roboto Mono (Monospace):**
```html
<link href="https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;700&display=swap" rel="stylesheet">
```
```json
"fontFamily": "Roboto Mono, monospace"
```

**Poppins (Geometric Sans-serif):**
```html
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet">
```
```json
"fontFamily": "Poppins, sans-serif"
```

**Playfair Display (Elegant Serif):**
```html
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&display=swap" rel="stylesheet">
```
```json
"fontFamily": "Playfair Display, serif"
```

## Method 2: Local Font Files (@font-face)

### Step 1: Add Font Files

Place your font files in the `public/fonts/` directory:

```
public/
  fonts/
    custom-font.woff2
    custom-font.woff
    custom-font-bold.woff2
    custom-font-bold.woff
```

### Step 2: Add @font-face Declaration

Add the font declaration to `src/assets/styles/main.scss`:

```scss
/* Custom Fonts */
@font-face {
  font-family: 'CustomFont';
  src: url('/fonts/custom-font.woff2') format('woff2'),
       url('/fonts/custom-font.woff') format('woff');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'CustomFont';
  src: url('/fonts/custom-font-bold.woff2') format('woff2'),
       url('/fonts/custom-font-bold.woff') format('woff');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
```

### Step 3: Use Font in JSON Configuration

```json
{
  "header": {
    "titleStyle": {
      "fontFamily": "CustomFont, sans-serif",
      "fontSize": 32,
      "fontWeight": 700
    }
  }
}
```

## Method 3: Font Loading via Dashboard Configuration (Future Enhancement)

A future enhancement could allow fonts to be specified in the dashboard JSON itself:

```json
{
  "fonts": [
    {
      "name": "CustomFont",
      "source": "google",
      "family": "Inter",
      "weights": [400, 500, 600, 700]
    }
  ],
  "header": {
    "titleStyle": {
      "fontFamily": "CustomFont, sans-serif"
    }
  }
}
```

## Best Practices

1. **Always provide fallbacks**: Use `"fontFamily": "CustomFont, sans-serif"` instead of just `"CustomFont"`

2. **Use font-display: swap**: This ensures text is visible while fonts load

3. **Preconnect to Google Fonts**: Add `<link rel="preconnect" href="https://fonts.googleapis.com">` for faster loading

4. **Limit font weights**: Only load the font weights you actually use to reduce load time

5. **Use WOFF2 format**: Modern browsers support WOFF2, which has better compression

## Examples

### Example 1: Using Inter Font

**index.html:**
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
```

**header.json:**
```json
{
  "titleStyle": {
    "fontFamily": "Inter, sans-serif",
    "fontSize": 32,
    "fontWeight": 700
  },
  "descriptionStyle": {
    "fontFamily": "Inter, sans-serif",
    "fontSize": 16,
    "fontWeight": 400
  }
}
```

### Example 2: Using Multiple Fonts

**index.html:**
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Roboto+Mono:wght@400;700&display=swap" rel="stylesheet">
```

**header.json:**
```json
{
  "titleStyle": {
    "fontFamily": "Inter, sans-serif",
    "fontSize": 32,
    "fontWeight": 700
  },
  "descriptionStyle": {
    "fontFamily": "Roboto Mono, monospace",
    "fontSize": 14,
    "fontWeight": 400
  }
}
```

## Troubleshooting

**Font not showing?**
1. Check browser console for font loading errors
2. Verify the font name matches exactly (case-sensitive)
3. Ensure the font is loaded before the dashboard renders
4. Check that fallback fonts are working (remove custom font temporarily)

**Font loading slowly?**
1. Use `font-display: swap` in @font-face
2. Preconnect to Google Fonts
3. Only load necessary font weights
4. Consider using system fonts for better performance
