# Expression Language Usage Guide

## Overview

The Expression Language feature allows you to write formula-like expressions in JSON Schema configurations using **JSONata**, a safe and powerful JSON query and transformation language.

## Installation

First, install the JSONata dependency:

```bash
yarn add jsonata
```

Or with npm:

```bash
npm install jsonata
```

## Basic Usage

### In JSON Schema

Use the `expression` transformation to evaluate JSONata expressions:

```json
{
  "config": {
    "dataMapping": [
      {
        "sourceField": "items",
        "targetField": "total",
        "transformation": {
          "type": "custom",
          "id": "expression",
          "config": {
            "language": "jsonata",
            "expression": "$sum(items.price * items.quantity)"
          }
        }
      }
    ]
  }
}
```

## JSONata Expression Examples

### Basic Operations

**Sum values:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$sum(data.values)"
    }
  }
}
```

**Calculate average:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$average(data.values)"
    }
  }
}
```

**Find maximum:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$max(data.values)"
    }
  }
}
```

### Mathematical Operations

**Temperature conversion (Fahrenheit to Celsius):**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "($ - 32) * 5 / 9"
    }
  }
}
```

**Calculate percentage:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$ * 100 & '%'"
    }
  }
}
```

### Array Operations

**Filter array:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$filter(data.items, function($v) { $v.price > 100 })"
    }
  }
}
```

**Map array:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$map(data.items, function($v) { $v.price * $v.quantity })"
    }
  }
}
```

**Sort array:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$sort(data.items, function($a, $b) { $a.price > $b.price })"
    }
  }
}
```

### String Operations

**Concatenate strings:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$uppercase(data.name) & ' - ' & data.category"
    }
  }
}
```

**Extract substring:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$substring(data.description, 0, 100)"
    }
  }
}
```

### Object Operations

**Access nested properties:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "data.user.profile.name"
    }
  }
}
```

**Merge objects:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$merge([data.base, data.overrides])"
    }
  }
}
```

### Conditional Logic

**If-else:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$ > 100 ? 'High' : 'Low'"
    }
  }
}
```

**Complex conditions:**
```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$ > 100 and $ < 200 ? 'Medium' : ($ > 200 ? 'High' : 'Low')"
    }
  }
}
```

## Data Context

The expression has access to the input value through several variables:

- `$` - Root context (the input value)
- `value` - Alias for the input value
- `data` - Alias for the input value

### Example with Different Contexts

```json
{
  "sourceField": "temperature",
  "targetField": "status",
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$ > 30 ? 'Hot' : ($ < 10 ? 'Cold' : 'Normal')"
    }
  }
}
```

For array data:

```json
{
  "sourceField": "transactions",
  "targetField": "summary",
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "{ 'total': $sum($.amount), 'count': $count($), 'average': $average($.amount) }"
    }
  }
}
```

## Complete Examples

### Example 1: Financial Dashboard

Calculate total revenue with tax:

```json
{
  "config": {
    "dataMapping": [
      {
        "sourceField": "orders",
        "targetField": "revenue",
        "transformation": {
          "type": "custom",
          "id": "expression",
          "config": {
            "expression": "$sum($.items.price * $.items.quantity) * 1.1"
          }
        }
      }
    ]
  }
}
```

### Example 2: Temperature Monitoring

Convert and format temperature:

```json
{
  "config": {
    "dataMapping": [
      {
        "sourceField": "sensor.tempF",
        "targetField": "temperature.celsius",
        "transformation": {
          "type": "custom",
          "id": "expression",
          "config": {
            "expression": "($ - 32) * 5 / 9"
          }
        }
      },
      {
        "sourceField": "temperature.celsius",
        "targetField": "temperature.formatted",
        "transformation": {
          "type": "custom",
          "id": "expression",
          "config": {
            "expression": "$round($, 1) & '°C'"
          }
        }
      }
    ]
  }
}
```

### Example 3: Data Aggregation

Aggregate multiple metrics:

```json
{
  "config": {
    "dataMapping": [
      {
        "sourceField": "metrics",
        "targetField": "summary",
        "transformation": {
          "type": "custom",
          "id": "expression",
          "config": {
            "expression": "{ 'total': $sum($.value), 'average': $average($.value), 'max': $max($.value), 'min': $min($.value) }"
          }
        }
      }
    ]
  }
}
```

## JSONata Functions Reference

### Mathematical Functions

- `$abs(value)` - Absolute value
- `$floor(value)` - Floor
- `$ceil(value)` - Ceiling
- `$round(value, precision)` - Round to precision
- `$sqrt(value)` - Square root
- `$power(base, exponent)` - Power
- `$random()` - Random number

### String Functions

- `$uppercase(string)` - Convert to uppercase
- `$lowercase(string)` - Convert to lowercase
- `$substring(string, start, length)` - Extract substring
- `$length(string)` - String length
- `$split(string, separator)` - Split string

### Array Functions

- `$count(array)` - Count elements
- `$sum(array)` - Sum numeric values
- `$average(array)` - Average of numeric values
- `$min(array)` - Minimum value
- `$max(array)` - Maximum value
- `$sort(array, function)` - Sort array
- `$filter(array, function)` - Filter array
- `$map(array, function)` - Map array

### Object Functions

- `$merge([object1, object2, ...])` - Merge objects
- `$keys(object)` - Get object keys
- `$values(object)` - Get object values

### Date Functions

- `$now()` - Current timestamp
- `$fromMillis(millis)` - Convert milliseconds to date
- `$toMillis(date)` - Convert date to milliseconds

## Error Handling

Expressions that fail will return the original value and log an error:

```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$invalidFunction($)"  // Will return original value
    }
  }
}
```

Check the browser console for error messages.

## Validation

You can validate expressions before using them:

```typescript
import { ExpressionEngine } from '@/core/data/expression-engine';

const validation = await ExpressionEngine.validate(
  '$sum(data.values)',
  'jsonata'
);

if (validation.valid) {
  // Expression is valid
} else {
  console.error('Invalid expression:', validation.error);
}
```

## Performance Considerations

- Expressions are compiled once and cached
- Simple expressions are very fast
- Complex expressions with large datasets may be slower
- Consider using built-in transformations for common operations (they're optimized)

## Security

✅ **Safe**: JSONata is a sandboxed expression language
✅ **No arbitrary code**: Cannot execute JavaScript
✅ **No file system access**: Cannot read/write files
✅ **No network access**: Cannot make HTTP requests
✅ **Type-safe**: Inputs and outputs are validated

## Limitations

- JSONata expressions cannot:
  - Execute arbitrary JavaScript
  - Access the file system
  - Make network requests
  - Access browser APIs directly
  - Modify global state

For complex logic that requires these capabilities, use transformation plugins instead.

## Best Practices

1. **Use built-in transformations when possible** - They're optimized and tested
2. **Keep expressions simple** - Complex expressions are harder to debug
3. **Validate expressions** - Test expressions before deploying
4. **Document expressions** - Add comments in your JSON Schema
5. **Error handling** - Always handle potential errors in expressions

## Troubleshooting

### Expression not evaluating

1. Check that JSONata is installed: `yarn list jsonata`
2. Verify expression syntax in JSONata documentation
3. Check browser console for error messages
4. Ensure data context is correct (use `$`, `value`, or `data`)

### Performance issues

1. Simplify complex expressions
2. Use built-in transformations for common operations
3. Consider caching results for repeated calculations

## Resources

- [JSONata Documentation](https://docs.jsonata.org/)
- [JSONata Playground](https://try.jsonata.org/)
- [JSONata Tutorial](https://docs.jsonata.org/tutorial)

