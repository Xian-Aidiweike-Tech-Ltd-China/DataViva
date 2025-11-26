# Dashboard Schema Configuration

## Overview

The dashboard JSON schema file path is now **configurable** and no longer hardcoded. You can specify the schema path in multiple ways.

## Configuration Methods

### 1. Environment Variable (Recommended)

Set the `DASHBOARD_SCHEMA_PATH` environment variable:

```bash
# In .env file or shell
DASHBOARD_SCHEMA_PATH=public/dashboard-schema.json
```ts

**Supported formats:**
- Relative path: `public/dashboard-schema.json` (relative to project root)
- Absolute path: `/path/to/schema.json`

### 2. Command Line Argument

Pass the schema path as the second argument to the validator:

```bash
npx tsx tools/dashboard-validator.ts public/demo-dashboard.json public/custom-schema.json
```ts

### 3. Default Fallback

If no schema path is specified, the system defaults to:
- **Default path**: `public/dashboard-schema.json`
- **Location**: `tools/dashboard-validator.ts` line 46

## Current Implementation

### Validator Tool

**File**: `tools/dashboard-validator.ts`

```typescript
private loadSchema(): void {
  try {
    // Schema path can be configured via environment variable DASHBOARD_SCHEMA_PATH
    // Default: public/dashboard-schema.json
    const schemaPathEnv = process.env.DASHBOARD_SCHEMA_PATH;
    const schemaPath = schemaPathEnv 
      ? path.isAbsolute(schemaPathEnv) 
        ? schemaPathEnv 
        : path.join(process.cwd(), schemaPathEnv)
      : path.join(process.cwd(), 'public', 'dashboard-schema.json');
    
    const schemaContent = fs.readFileSync(schemaPath, 'utf8');
    this.schema = JSON.parse(schemaContent);
  } catch (error) {
    throw new Error(`Failed to load schema: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
```ts

### Dashboard JSON Files

The `$schema` property in dashboard JSON files is **user-defined** and used for IDE autocomplete:

```json
{
  "$schema": "./dashboard-schema.json",
  "version": "2.0.0",
  ...
}
```ts

This is a **reference** for IDEs and editors, not used by the validation tool.

## Usage Examples

### Example 1: Default Schema

```bash
# Uses default: public/dashboard-schema.json
npx tsx tools/dashboard-validator.ts public/demo-dashboard.json
```ts

### Example 2: Custom Schema via Environment Variable

```bash
# Set environment variable
export DASHBOARD_SCHEMA_PATH=public/custom-schema.json

# Run validator
npx tsx tools/dashboard-validator.ts public/demo-dashboard.json
```ts

### Example 3: Custom Schema via Command Line

```bash
# Pass schema path as second argument
npx tsx tools/dashboard-validator.ts public/demo-dashboard.json public/custom-schema.json
```ts

### Example 4: Absolute Path

```bash
# Use absolute path
DASHBOARD_SCHEMA_PATH=/absolute/path/to/schema.json npx tsx tools/dashboard-validator.ts public/demo-dashboard.json
```

## Summary

✅ **Schema path is configurable** via:
1. Environment variable: `DASHBOARD_SCHEMA_PATH`
2. Command line argument: second parameter
3. Default fallback: `public/dashboard-schema.json`

❌ **No longer hardcoded** - The schema path can be changed without modifying code.

## Notes

- The `$schema` property in dashboard JSON files is for IDE support only
- The validator tool uses the configured schema path, not the `$schema` property
- Relative paths are resolved relative to the project root
- Absolute paths are used as-is

