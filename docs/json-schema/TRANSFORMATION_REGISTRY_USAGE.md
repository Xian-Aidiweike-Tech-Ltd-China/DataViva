# Transformation Registry Usage Guide

## Overview

The Transformation Registry provides a secure way to apply custom data transformations in JSON Schema configurations without allowing arbitrary JavaScript execution.

## Basic Usage

### In JSON Schema

Use the `custom` transformation type with an `id` field to reference registered transformations:

```json
{
  "config": {
    "dataMapping": [
      {
        "sourceField": "temperature.fahrenheit",
        "targetField": "temperature.celsius",
        "transformation": {
          "type": "custom",
          "id": "fahrenheit-to-celsius"
        }
      },
      {
        "sourceField": "price",
        "targetField": "price.formatted",
        "transformation": {
          "type": "custom",
          "id": "currency-format",
          "config": {
            "currency": "USD",
            "locale": "en-US"
          }
        }
      }
    ]
  }
}
```

## Expression Language Support

For formula-like expressions, use the `expression` transformation with JSONata:

```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "language": "jsonata",
      "expression": "$sum(items.price * items.quantity)"
    }
  }
}
```

**Installation required:**
```bash
yarn add jsonata
```

See [Expression Language Usage Guide](./EXPRESSION_LANGUAGE_USAGE.md) for detailed examples.

## Available Built-in Transformations

### Temperature Conversions

- `fahrenheit-to-celsius` - Converts Fahrenheit to Celsius
- `celsius-to-fahrenheit` - Converts Celsius to Fahrenheit
- `kelvin-to-celsius` - Converts Kelvin to Celsius

### Currency Formatting

- `currency-format` - Formats a number as currency
  - Config: `{ currency?: string, locale?: string, minimumFractionDigits?: number, maximumFractionDigits?: number }`
  - Example: `{ "id": "currency-format", "config": { "currency": "CNY", "locale": "zh-CN" } }`

### Number Formatting

- `number-format` - Formats a number with locale-specific formatting
  - Config: `{ locale?: string, minimumFractionDigits?: number, maximumFractionDigits?: number, style?: 'decimal' | 'percent' }`

### Date Formatting

- `date-format` - Formats a date value
  - Config: `{ format?: string, locale?: string, timeZone?: string }`
  - Format options: `'date'`, `'time'`, `'datetime'`, `'iso'`, `'timestamp'`

### Array Operations

- `array-sum` - Sums numeric values in an array
  - Config: `{ field?: string }` - Field name to sum (default: 'value')
- `array-average` - Calculates the average of numeric values in an array
  - Config: `{ field?: string }`
- `array-max` - Finds the maximum value in an array
  - Config: `{ field?: string }`
- `array-min` - Finds the minimum value in an array
  - Config: `{ field?: string }`

### Unit Conversions

- `meters-to-feet` - Converts meters to feet
- `feet-to-meters` - Converts feet to meters
- `kilograms-to-pounds` - Converts kilograms to pounds
- `pounds-to-kilograms` - Converts pounds to kilograms

### Percentage

- `to-percentage` - Converts a decimal to percentage string
  - Config: `{ decimals?: number }` - Number of decimal places (default: 2)

### Rounding

- `round` - Rounds a number to specified decimal places
  - Config: `{ decimals?: number }` - Number of decimal places (default: 0)

### String Operations

- `uppercase` - Converts a string to uppercase
- `lowercase` - Converts a string to lowercase
- `capitalize` - Capitalizes the first letter of a string

### Type Conversions

- `to-string` - Converts a value to string
- `to-number` - Converts a value to number
- `to-boolean` - Converts a value to boolean

### Expression Evaluation

- `expression` - Evaluates safe expressions using JSONata
  - Config: `{ language?: string, expression: string }`
  - Language: `'jsonata'` (default)
  - Example: `{ "id": "expression", "config": { "expression": "$sum(data.values)" } }`
  - **Requires**: `yarn add jsonata`

## Registering Custom Transformations

### In Application Code

```typescript
import { TransformationRegistry } from '@/core/data/transformation-registry';

// Register a simple transformation
TransformationRegistry.register(
  'my-custom-transform',
  (value: any, config?: any) => {
    // Your transformation logic here
    return transformedValue;
  },
  {
    name: 'My Custom Transform',
    description: 'Description of what this transformation does',
    version: '1.0.0'
  }
);
```

### Example: Custom Business Logic

```typescript
// Register a transformation that calculates a score
TransformationRegistry.register(
  'calculate-score',
  (value: any, config?: { weight?: number; multiplier?: number }) => {
    if (typeof value !== 'number') return 0;
    const weight = config?.weight || 1;
    const multiplier = config?.multiplier || 1;
    return value * weight * multiplier;
  },
  {
    name: 'Calculate Score',
    description: 'Calculates a weighted score',
    version: '1.0.0'
  }
);
```

### Usage in JSON Schema

```json
{
  "dataMapping": [
    {
      "sourceField": "rawScore",
      "targetField": "finalScore",
      "transformation": {
        "type": "custom",
        "id": "calculate-score",
        "config": {
          "weight": 1.5,
          "multiplier": 2
        }
      }
    }
  ]
}
```

## Programmatic Access

### Check if a transformation exists

```typescript
import { TransformationRegistry } from '@/core/data/transformation-registry';

if (TransformationRegistry.has('fahrenheit-to-celsius')) {
  // Transformation is available
}
```

### Get all registered transformations

```typescript
const allIds = TransformationRegistry.getAllIds();
const allMetadata = TransformationRegistry.getAllMetadata();
```

### Apply transformation programmatically

```typescript
const result = TransformationRegistry.apply('fahrenheit-to-celsius', 100);
// result = 37.77777777777778
```

## Best Practices

1. **Use built-in transformations when possible** - They're tested and optimized
2. **Register transformations early** - Register custom transformations during application initialization
3. **Provide metadata** - Always include name, description, and version when registering
4. **Handle errors gracefully** - Transformations should return the original value on error
5. **Keep transformations pure** - Avoid side effects in transformation functions
6. **Type safety** - Use TypeScript types for configuration objects

## Security Considerations

- ✅ Only pre-registered transformations can be used
- ✅ No arbitrary JavaScript execution
- ✅ All transformations are validated before use
- ✅ Errors are caught and logged without breaking data flow

## Examples

### Complete Example: Temperature Dashboard

```json
{
  "config": {
    "dataMapping": [
      {
        "sourceField": "sensor.tempF",
        "targetField": "temperature.celsius",
        "transformation": {
          "type": "custom",
          "id": "fahrenheit-to-celsius"
        }
      },
      {
        "sourceField": "temperature.celsius",
        "targetField": "temperature.formatted",
        "transformation": {
          "type": "custom",
          "id": "round",
          "config": {
            "decimals": 1
          }
        }
      },
      {
        "sourceField": "temperature.formatted",
        "targetField": "temperature.display",
        "transformation": {
          "type": "custom",
          "id": "to-string"
        }
      }
    ]
  }
}
```

### Example: Financial Dashboard

```json
{
  "config": {
    "dataMapping": [
      {
        "sourceField": "transactions",
        "targetField": "total",
        "transformation": {
          "type": "custom",
          "id": "array-sum",
          "config": {
            "field": "amount"
          }
        }
      },
      {
        "sourceField": "total",
        "targetField": "total.formatted",
        "transformation": {
          "type": "custom",
          "id": "currency-format",
          "config": {
            "currency": "USD",
            "locale": "en-US",
            "minimumFractionDigits": 2
          }
        }
      }
    ]
  }
}
```

