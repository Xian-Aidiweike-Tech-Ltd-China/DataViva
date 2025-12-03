# Custom Processing Alternatives for JSON Schema

## Executive Summary

**Recommendation: DO NOT add JavaScript scripts directly in JSON Schema.**

Instead, use one of the following secure, maintainable alternatives:
1. **Extend the existing transformation system** (Recommended for simple cases)
2. **Create transformation plugins** (Recommended for complex, reusable logic)
3. **Use expression languages** (Recommended for user-friendly formulas)
4. **Leverage plugin lifecycle hooks** (For plugin-specific processing)

---

## Why NOT to Add JavaScript in JSON Schema

### Security Risks

1. **Code Injection Vulnerabilities**
   - JSON Schema files are often user-editable or come from external sources
   - Executing arbitrary JavaScript opens attack vectors (XSS, data exfiltration, system access)
   - No sandboxing guarantees in browser environments

2. **Validation Complexity**
   - JSON Schema validators cannot validate JavaScript code
   - Syntax errors only surface at runtime
   - Breaks the declarative nature of JSON Schema

3. **Maintainability Issues**
   - JavaScript in JSON is hard to debug and test
   - No IDE support for syntax highlighting, autocomplete, or error checking
   - Version control diffs become harder to review

4. **Performance Concerns**
   - Dynamic code evaluation is slower than compiled/registered transformations
   - No optimization opportunities
   - Potential memory leaks from closures

5. **Architecture Violations**
   - Violates separation of concerns (JSON Schema should describe structure, not behavior)
   - Makes the system harder to reason about
   - Conflicts with the plugin-based architecture

---

## Alternative Solutions

### Option 1: Extend Existing Transformation System (Recommended for Simple Cases)

**Current State:**
The system already has a transformation infrastructure with a `custom` type placeholder:

```351:353:src/plugins/presentation/helpers/PluginDataTransformer.ts
    case 'custom':
      // Custom transformation would use config.function or similar
      return value;
```

**Implementation Approach:**

Instead of JavaScript code, use a **transformation registry** pattern:

```typescript
// src/core/data/transformation-registry.ts
export class TransformationRegistry {
  private static transformations = new Map<string, (value: any, config?: any) => any>();

  /**
   * Register a custom transformation function
   * @param id - Unique identifier for the transformation
   * @param transformFn - Pure function that transforms the value
   */
  static register(id: string, transformFn: (value: any, config?: any) => any): void {
    this.transformations.set(id, transformFn);
  }

  /**
   * Get a registered transformation
   */
  static get(id: string): ((value: any, config?: any) => any) | undefined {
    return this.transformations.get(id);
  }

  /**
   * Apply a transformation by ID
   */
  static apply(id: string, value: any, config?: any): any {
    const transformFn = this.get(id);
    if (!transformFn) {
      console.warn(`Transformation "${id}" not found`);
      return value;
    }
    try {
      return transformFn(value, config);
    } catch (error) {
      console.error(`Error applying transformation "${id}":`, error);
      return value;
    }
  }
}
```

**Usage in JSON Schema:**

```json
{
  "dataMapping": [
    {
      "sourceField": "temperature.value",
      "targetField": "temperature.celsius",
      "transformation": {
        "type": "custom",
        "id": "fahrenheit-to-celsius",
        "config": {}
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
```

**Register Transformations:**

```typescript
// src/core/data/built-in-transformations.ts
import { TransformationRegistry } from './transformation-registry';

// Register built-in transformations
TransformationRegistry.register('fahrenheit-to-celsius', (value, config) => {
  if (typeof value !== 'number') return value;
  return (value - 32) * 5 / 9;
});

TransformationRegistry.register('currency-format', (value, config) => {
  const currency = config?.currency || 'USD';
  const locale = config?.locale || 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency
  }).format(value);
});

TransformationRegistry.register('date-format', (value, config) => {
  const format = config?.format || 'YYYY-MM-DD';
  const date = new Date(value);
  // Use a date formatting library like date-fns or dayjs
  return formatDate(date, format);
});

TransformationRegistry.register('array-sum', (value, config) => {
  if (!Array.isArray(value)) return value;
  return value.reduce((sum, item) => {
    const field = config?.field || 'value';
    return sum + (typeof item[field] === 'number' ? item[field] : 0);
  }, 0);
});
```

**Update PluginDataTransformer:**

```typescript
// src/plugins/presentation/helpers/PluginDataTransformer.ts
import { TransformationRegistry } from '@/core/data/transformation-registry';

function applyTransformation(
  value: any,
  type: string,
  config?: any
): any {
  switch (type) {
    case 'direct':
      return value;

    case 'scale':
      if (typeof value === 'number' && config?.factor) {
        return value * config.factor;
      }
      return value;

    case 'format':
      // ... existing format logic ...

    case 'filter':
      // ... existing filter logic ...

    case 'aggregate':
      // ... existing aggregate logic ...

    case 'custom':
      // Use transformation registry instead of executing JavaScript
      if (config?.id) {
        return TransformationRegistry.apply(config.id, value, config.config || config);
      }
      console.warn('Custom transformation requires an "id" field');
      return value;

    default:
      return value;
  }
}
```

**Benefits:**
- ✅ Secure: Only pre-registered transformations can be used
- ✅ Testable: Each transformation is a pure function
- ✅ Maintainable: Transformations are versioned and documented
- ✅ Performant: No runtime code evaluation
- ✅ Type-safe: Can add TypeScript types for configs

**Limitations:**
- Requires registering transformations before use
- Less flexible than arbitrary JavaScript

---

### Option 2: Create Transformation Plugins (Recommended for Complex Logic)

For complex, reusable transformations, create dedicated transformation plugins:

**Plugin Structure:**

```
src/plugins/transformations/
├── currency-formatter/
│   ├── src/
│   │   ├── index.ts
│   │   └── metadata.ts
│   ├── package.json
│   └── manifest.json
├── date-formatter/
│   └── ...
└── data-aggregator/
    └── ...
```

**Example: Currency Formatter Plugin**

```typescript
// src/plugins/transformations/currency-formatter/src/index.ts
import { BasePlugin } from '@/plugins/BasePlugin';
import { PLUGIN_METADATA } from './metadata';

export default class CurrencyFormatterPlugin extends BasePlugin {
  readonly metadata = PLUGIN_METADATA;

  /**
   * Transform a numeric value to formatted currency string
   */
  transform(value: any, config?: {
    currency?: string;
    locale?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  }): string {
    if (typeof value !== 'number') {
      return String(value);
    }

    const currency = config?.currency || 'USD';
    const locale = config?.locale || 'en-US';

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: config?.minimumFractionDigits,
      maximumFractionDigits: config?.maximumFractionDigits
    }).format(value);
  }
}
```

**Register in Transformation System:**

```typescript
// src/core/data/transformation-registry.ts
import { PluginRegistry } from '@/core/plugin-registry';

export class TransformationRegistry {
  // ... existing code ...

  /**
   * Load transformations from registered plugins
   */
  static loadFromPlugins(): void {
    const transformationPlugins = PluginRegistry.getPluginsByType('transformation');
    
    for (const plugin of transformationPlugins) {
      if (plugin.metadata.id && typeof (plugin as any).transform === 'function') {
        this.register(plugin.metadata.id, (value, config) => {
          return (plugin as any).transform(value, config);
        });
      }
    }
  }
}
```

**Usage in JSON Schema:**

```json
{
  "dataMapping": [
    {
      "sourceField": "price",
      "targetField": "price.formatted",
      "transformation": {
        "type": "custom",
        "id": "currency-formatter",
        "config": {
          "currency": "CNY",
          "locale": "zh-CN"
        }
      }
    }
  ]
}
```

**Benefits:**
- ✅ Follows existing plugin architecture
- ✅ Reusable across dashboards
- ✅ Can be developed by third parties
- ✅ Versioned and maintainable
- ✅ Can have dependencies and complex logic

---

### Option 3: Use Expression Languages (Recommended for User-Friendly Formulas)

For user-friendly formula-like expressions, integrate a safe expression language:

**Option 3a: JSONata (Recommended)**

JSONata is a JSON query and transformation language, similar to XPath for JSON.

**Installation:**

```bash
yarn add jsonata
```

**Implementation:**

```typescript
// src/core/data/expression-engine.ts
import jsonata from 'jsonata';

export class ExpressionEngine {
  /**
   * Evaluate a JSONata expression
   * @param expression - JSONata expression string
   * @param data - Data context
   */
  static evaluate(expression: string, data: any): any {
    try {
      const compiled = jsonata(expression);
      return compiled.evaluate(data);
    } catch (error) {
      console.error(`Expression evaluation error: ${error}`);
      throw error;
    }
  }

  /**
   * Validate an expression without executing it
   */
  static validate(expression: string): { valid: boolean; error?: string } {
    try {
      jsonata(expression);
      return { valid: true };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }
}
```

**Usage in JSON Schema:**

```json
{
  "dataMapping": [
    {
      "sourceField": "items",
      "targetField": "total",
      "transformation": {
        "type": "expression",
        "expression": "$sum(items.price * items.quantity)",
        "language": "jsonata"
      }
    },
    {
      "sourceField": "temperature",
      "targetField": "temperature.celsius",
      "transformation": {
        "type": "expression",
        "expression": "($ - 32) * 5 / 9",
        "language": "jsonata"
      }
    },
    {
      "sourceField": "data",
      "targetField": "filtered",
      "transformation": {
        "type": "expression",
        "expression": "$filter(data, function($v) { $v.value > 100 })",
        "language": "jsonata"
      }
    }
  ]
}
```

**Update PluginDataTransformer:**

```typescript
import { ExpressionEngine } from '@/core/data/expression-engine';

function applyTransformation(
  value: any,
  type: string,
  config?: any
): any {
  switch (type) {
    // ... existing cases ...

    case 'expression':
      if (config?.expression && config?.language === 'jsonata') {
        // Pass the value as context to the expression
        return ExpressionEngine.evaluate(config.expression, { $: value, value: value });
      }
      return value;

    // ... rest of cases ...
  }
}
```

**Option 3b: JMESPath (Alternative)**

JMESPath is another popular JSON query language:

```bash
yarn add jmespath
```

```typescript
import jmespath from 'jmespath';

export class ExpressionEngine {
  static evaluate(expression: string, data: any, language: 'jsonata' | 'jmespath' = 'jsonata'): any {
    if (language === 'jmespath') {
      return jmespath.search(data, expression);
    }
    // ... JSONata implementation ...
  }
}
```

**Benefits:**
- ✅ User-friendly: Non-programmers can write expressions
- ✅ Safe: Expression languages are sandboxed
- ✅ Powerful: Supports complex queries and transformations
- ✅ Validatable: Can validate expressions before execution
- ✅ No code execution: No arbitrary JavaScript

**Limitations:**
- Learning curve for users
- Less flexible than full JavaScript
- Additional dependency

---

### Option 4: Plugin Lifecycle Hooks (For Plugin-Specific Processing)

For plugin-specific custom processing, use the existing plugin lifecycle:

**In Presentation Plugins:**

```typescript
// src/plugins/presentation/my-plugin/src/index.ts
export default class MyPlugin extends BasePresentationPlugin {
  /**
   * Override data processing hook
   */
  protected processData(data: any, config?: any): any {
    // Custom processing logic here
    if (config?.customProcessing) {
      return this.applyCustomProcessing(data, config.customProcessing);
    }
    return data;
  }

  private applyCustomProcessing(data: any, processingConfig: any): any {
    // Implement custom logic
    // This is safe because it's in plugin code, not JSON Schema
    return data;
  }
}
```

**In Data Source Plugins:**

```typescript
// src/plugins/data-source/my-source/src/index.ts
export default class MyDataSourcePlugin extends BaseDataSourcePlugin {
  /**
   * Override transformation method
   */
  async transformData(rawData: any, sourceType: string, options?: any): Promise<any> {
    // Apply custom transformations
    let transformed = await super.transformData(rawData, sourceType, options);
    
    // Add plugin-specific processing
    if (this.config?.customTransform) {
      transformed = this.applyCustomTransform(transformed);
    }
    
    return transformed;
  }
}
```

**Benefits:**
- ✅ Full flexibility within plugin code
- ✅ Type-safe and testable
- ✅ Follows existing architecture
- ✅ Can be versioned with plugin

**Limitations:**
- Requires creating/modifying plugins
- Not configurable via JSON Schema

---

## Comparison Matrix

| Approach | Security | Flexibility | Ease of Use | Maintainability | Performance |
|----------|----------|-------------|-------------|-----------------|-------------|
| **JavaScript in Schema** | ❌ Low | ✅ High | ✅ High | ❌ Low | ⚠️ Medium |
| **Transformation Registry** | ✅ High | ⚠️ Medium | ✅ High | ✅ High | ✅ High |
| **Transformation Plugins** | ✅ High | ✅ High | ⚠️ Medium | ✅ High | ✅ High |
| **Expression Languages** | ✅ High | ⚠️ Medium | ⚠️ Medium | ✅ High | ✅ High |
| **Plugin Hooks** | ✅ High | ✅ High | ❌ Low | ✅ High | ✅ High |

---

## Recommended Implementation Strategy

### Phase 1: Extend Transformation Registry (Immediate)

1. Implement `TransformationRegistry` class
2. Register common built-in transformations
3. Update `PluginDataTransformer` to use registry for `custom` type
4. Document available transformations

### Phase 2: Add Expression Language Support (Short-term)

1. Integrate JSONata or JMESPath
2. Add `expression` transformation type
3. Create expression validation in schema
4. Provide expression examples in documentation

### Phase 3: Transformation Plugin System (Long-term)

1. Create transformation plugin template
2. Update plugin registry to support transformation plugins
3. Create example transformation plugins
4. Document plugin development for transformations

---

## Example: Complete Implementation

Here's a complete example showing all approaches working together:

**JSON Schema Configuration:**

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
        "sourceField": "items",
        "targetField": "total",
        "transformation": {
          "type": "expression",
          "expression": "$sum(items.price * items.quantity)",
          "language": "jsonata"
        }
      },
      {
        "sourceField": "price",
        "targetField": "price.formatted",
        "transformation": {
          "type": "custom",
          "id": "currency-formatter",
          "config": {
            "currency": "USD"
          }
        }
      }
    ]
  }
}
```

**Implementation Code:**

```typescript
// 1. Register built-in transformations
TransformationRegistry.register('fahrenheit-to-celsius', (value) => {
  return (value - 32) * 5 / 9;
});

// 2. Load transformation plugins
TransformationRegistry.loadFromPlugins();

// 3. Apply transformations
const result = transformDataForPlugin(data, config);
```

---

## Security Considerations

All recommended approaches maintain security by:

1. **No Arbitrary Code Execution**: Only pre-defined transformations or sandboxed expressions
2. **Input Validation**: All inputs are validated before processing
3. **Error Handling**: Graceful fallbacks prevent system crashes
4. **Audit Trail**: Transformations can be logged for debugging
5. **Type Safety**: TypeScript ensures type correctness

---

## Conclusion

**Do NOT add JavaScript scripts to JSON Schema.** Instead:

- ✅ Use **Transformation Registry** for simple, common transformations
- ✅ Use **Expression Languages** for user-friendly formulas
- ✅ Use **Transformation Plugins** for complex, reusable logic
- ✅ Use **Plugin Hooks** for plugin-specific processing

This approach maintains security, follows the existing architecture, and provides flexibility without compromising maintainability.

