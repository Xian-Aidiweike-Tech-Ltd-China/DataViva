# Font Configuration Examples

## Example 1: Auto-Detection (Simplest)

Just use the font name - the platform will auto-detect and load common Google Fonts:

```json
{
  "version": "2.0.0",
  "metadata": {
    "title": "My Dashboard",
    "createdAt": "2024-12-20T00:00:00.000Z"
  },
  "navigation": {
    "type": "tabs",
    "position": "top",
    "defaultPage": "page1"
  },
  "header": {
    "titleStyle": {
      "fontFamily": "Inter, sans-serif"
    },
    "descriptionStyle": {
      "fontFamily": "Roboto Mono, monospace"
    }
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "layout": {
        "type": "grid",
        "gridColumns": 12
      }
    }
  ]
}
```

## Example 2: Explicit Google Fonts Configuration

Configure fonts explicitly in the `fonts` array:

```json
{
  "version": "2.0.0",
  "metadata": {
    "title": "My Dashboard",
    "createdAt": "2024-12-20T00:00:00.000Z"
  },
  "fonts": [
    {
      "family": "Poppins",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;600;700&display=swap"
    },
    {
      "family": "Montserrat",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700&display=swap"
    }
  ],
  "navigation": {
    "type": "tabs",
    "position": "top",
    "defaultPage": "page1"
  },
  "header": {
    "titleStyle": {
      "fontFamily": "Poppins, sans-serif",
      "fontWeight": 700
    },
    "descriptionStyle": {
      "fontFamily": "Montserrat, sans-serif",
      "fontWeight": 400
    }
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "layout": {
        "type": "grid",
        "gridColumns": 12
      }
    }
  ]
}
```

## Example 3: Custom Font Files

Use custom font files from your server:

```json
{
  "version": "2.0.0",
  "metadata": {
    "title": "My Dashboard",
    "createdAt": "2024-12-20T00:00:00.000Z"
  },
  "fonts": [
    {
      "family": "MyCustomFont",
      "fontFiles": {
        "woff2": "/fonts/my-custom-font.woff2",
        "woff": "/fonts/my-custom-font.woff"
      }
    }
  ],
  "navigation": {
    "type": "tabs",
    "position": "top",
    "defaultPage": "page1"
  },
  "header": {
    "titleStyle": {
      "fontFamily": "MyCustomFont, sans-serif"
    }
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "layout": {
        "type": "grid",
        "gridColumns": 12
      }
    }
  ]
}
```

## Example 4: Mixed Configuration

Mix Google Fonts and custom fonts:

```json
{
  "version": "2.0.0",
  "metadata": {
    "title": "My Dashboard",
    "createdAt": "2024-12-20T00:00:00.000Z"
  },
  "fonts": [
    {
      "family": "Inter",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"
    },
    {
      "family": "MyBrandFont",
      "fontFiles": {
        "woff2": "/fonts/brand-font.woff2"
      }
    }
  ],
  "navigation": {
    "type": "tabs",
    "position": "top",
    "defaultPage": "page1"
  },
  "header": {
    "titleStyle": {
      "fontFamily": "MyBrandFont, sans-serif"
    },
    "descriptionStyle": {
      "fontFamily": "Inter, sans-serif"
    }
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "layout": {
        "type": "grid",
        "gridColumns": 12
      }
    }
  ]
}
```

## Example 5: Theme-Level Font Configuration

Configure fonts in theme and use them throughout:

```json
{
  "version": "2.0.0",
  "metadata": {
    "title": "My Dashboard",
    "createdAt": "2024-12-20T00:00:00.000Z"
  },
  "fonts": [
    {
      "family": "Inter",
      "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap"
    }
  ],
  "theme": {
    "name": "Custom Theme",
    "commonStyles": {
      "header": {
        "titleStyle": {
          "fontFamily": "Inter, sans-serif"
        }
      },
      "panel": {
        "fontFamily": "Inter, sans-serif"
      }
    }
  },
  "navigation": {
    "type": "tabs",
    "position": "top",
    "defaultPage": "page1"
  },
  "pages": [
    {
      "id": "page1",
      "title": "Page 1",
      "layout": {
        "type": "grid",
        "gridColumns": 12
      }
    }
  ]
}
```
