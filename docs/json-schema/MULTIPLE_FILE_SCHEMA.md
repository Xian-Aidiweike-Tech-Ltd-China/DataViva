# Multiple File JSON Schema Support

## Overview

The dashboard schema validator now supports **multiple file JSON schemas** in two ways:

1. **External `$ref` References** - Standard JSON Schema approach using `$ref` to reference other schema files
2. **Manifest-Based Split Schemas** - Similar to split dashboard files, using a manifest to combine multiple schema files

## Method 1: External `$ref` References (JSON Schema Standard)

### How It Works

Use JSON Schema's standard `$ref` keyword to reference external schema files:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "metadata": {
      "$ref": "schemas/metadata-schema.json"
    },
    "navigation": {
      "$ref": "schemas/navigation-schema.json"
    }
  }
}
```

### Example Structure

```
public/
  ├── dashboard-schema.json          (main schema with $ref)
  └── schemas/
      ├── metadata-schema.json       (referenced schema)
      ├── navigation-schema.json     (referenced schema)
      └── plugin-schema.json         (referenced schema)
```

### Example: Main Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Dashboard Configuration Schema",
  "type": "object",
  "properties": {
    "version": {
      "type": "string",
      "pattern": "^\\d+\\.\\d+\\.\\d+$"
    },
    "metadata": {
      "$ref": "schemas/metadata-schema.json"
    },
    "navigation": {
      "$ref": "schemas/navigation-schema.json"
    },
    "pages": {
      "type": "array",
      "items": {
        "$ref": "schemas/page-schema.json"
      }
    }
  },
  "required": ["version", "metadata", "navigation", "pages"]
}
```ts

### Example: Referenced Schema

```json
// schemas/metadata-schema.json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "title": {
      "type": "string",
      "minLength": 1,
      "maxLength": 100
    },
    "description": {
      "type": "string",
      "maxLength": 500
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  },
  "required": ["title", "createdAt"]
}
```ts

### Path Resolution

- **Relative paths**: Resolved relative to the schema file containing the `$ref`
- **Absolute paths**: Used as-is
- **HTTP/HTTPS URLs**: Not currently supported (would require network fetch)

---

## Method 2: Manifest-Based Split Schemas

### How It Works

Similar to split dashboard files, use a manifest to combine multiple schema files:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "mode": "split",
  "title": "Dashboard Configuration Schema",
  "files": {
    "definitions": "schemas/definitions.json",
    "properties": "schemas/properties.json",
    "additional": [
      "schemas/plugin-schemas.json",
      "schemas/theme-schemas.json"
    ]
  }
}
```

### Example Structure

```
public/
  ├── dashboard-schema-manifest.json  (manifest file)
  └── schemas/
      ├── definitions.json            (shared definitions)
      ├── properties.json             (main properties)
      ├── plugin-schemas.json         (plugin-specific)
      └── theme-schemas.json          (theme-specific)
```

### Example: Manifest File

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "mode": "split",
  "title": "Dashboard Configuration Schema",
  "description": "Split schema for better organization",
  "required": ["version", "metadata", "navigation", "pages"],
  "files": {
    "definitions": "schemas/definitions.json",
    "properties": "schemas/properties.json",
    "additional": [
      "schemas/plugin-schemas.json",
      "schemas/theme-schemas.json"
    ]
  }
}
```ts

### Example: Definitions File

```json
// schemas/definitions.json
{
  "definitions": {
    "UnifiedPosition": {
      "type": "object",
      "properties": {
        "gridColumn": {
          "type": "object",
          "properties": {
            "start": { "type": "number" },
            "end": { "type": "number" },
            "span": { "type": "number" }
          }
        }
      }
    },
    "TextStyle": {
      "type": "object",
      "properties": {
        "fontSize": { "type": "string" },
        "fontWeight": { "type": "string" },
        "color": { "type": "string" }
      }
    }
  }
}
```ts

### Example: Properties File

```json
// schemas/properties.json
{
  "properties": {
    "version": {
      "type": "string",
      "pattern": "^\\d+\\.\\d+\\.\\d+$"
    },
    "metadata": {
      "$ref": "#/definitions/MetadataConfig"
    },
    "navigation": {
      "$ref": "#/definitions/NavigationConfig"
    }
  }
}
```ts

---

## Usage

### Using External `$ref` References

1. Create your main schema with `$ref` to external files:
   ```json
   {
     "properties": {
       "metadata": {
         "$ref": "schemas/metadata-schema.json"
       }
     }
   }
   ```ts

2. Set the schema path:
   ```bash
   DASHBOARD_SCHEMA_PATH=public/dashboard-schema.json
   ```ts

3. Run validator:
   ```bash
   npx tsx tools/dashboard-validator.ts public/demo-dashboard.json
   ```ts

### Using Manifest-Based Split Schemas

1. Create a manifest file:
   ```json
   {
     "mode": "split",
     "files": {
       "definitions": "schemas/definitions.json",
       "properties": "schemas/properties.json"
     }
   }
   ```ts

2. Set the manifest path:
   ```bash
   DASHBOARD_SCHEMA_PATH=public/dashboard-schema-manifest.json
   ```ts

3. Run validator:
   ```bash
   npx tsx tools/dashboard-validator.ts public/demo-dashboard.json
   ```ts

---

## Benefits

### ✅ Better Organization
- Split large schemas into manageable files
- Separate concerns (definitions, properties, plugin schemas)
- Easier to navigate and maintain

### ✅ Reusability
- Share definitions across multiple schemas
- Reuse common schema components
- Avoid duplication

### ✅ Team Collaboration
- Multiple developers can work on different schema files
- Reduced merge conflicts
- Better version control history

### ✅ Maintainability
- Easier to update specific parts
- Clearer change tracking
- Better documentation structure

---

## Implementation Details

### How It Works

1. **External `$ref` Resolution**:
   - Validator detects `$ref` that don't start with `#`
   - Resolves paths relative to the schema file
   - Recursively loads all referenced schemas
   - Adds them to AJV for validation

2. **Manifest Loading**:
   - Detects `mode: "split"` in schema file
   - Loads files specified in `manifest.files`
   - Merges `definitions` and `properties`
   - Combines into a single schema object

### Code Location

**File**: `tools/dashboard-validator.ts`

- `loadExternalSchemaSync()` - Loads external schema files
- `loadSchemaReferencesSync()` - Recursively processes `$ref`
- `loadSchemaFromManifest()` - Combines manifest-based schemas
- `loadSchema()` - Main entry point (detects mode)

---

## Limitations

1. **HTTP/HTTPS URLs**: Not supported (would require network fetch)
2. **Circular References**: May cause issues (not fully tested)
3. **Async Loading**: External schemas are loaded synchronously
4. **Error Handling**: Some errors may not be caught during pre-loading

---

## Examples

### Example 1: Simple External Reference

```json
// dashboard-schema.json
{
  "properties": {
    "metadata": {
      "$ref": "schemas/metadata.json"
    }
  }
}
```ts

### Example 2: Nested References

```json
// dashboard-schema.json
{
  "properties": {
    "page": {
      "$ref": "schemas/page.json"
    }
  }
}

// schemas/page.json
{
  "properties": {
    "header": {
      "$ref": "header.json"  // Relative to schemas/
    }
  }
}
```ts

### Example 3: Manifest with Multiple Files

```json
// dashboard-schema-manifest.json
{
  "mode": "split",
  "files": {
    "definitions": "schemas/common-definitions.json",
    "properties": "schemas/main-properties.json",
    "additional": [
      "schemas/plugin-schemas.json",
      "schemas/theme-schemas.json",
      "schemas/layout-schemas.json"
    ]
  }
}
```

---

## Migration Guide

### From Single File to External References

1. Extract definitions to separate files
2. Update main schema to use `$ref`
3. Test validation

### From Single File to Manifest

1. Create manifest file
2. Split schema into parts (definitions, properties, etc.)
3. Update `DASHBOARD_SCHEMA_PATH` to point to manifest
4. Test validation

---

## Summary

✅ **Multiple file schemas are now supported** via:
1. External `$ref` references (JSON Schema standard)
2. Manifest-based split schemas (similar to dashboards)

Both methods allow you to organize large schemas into multiple files for better maintainability and collaboration.

