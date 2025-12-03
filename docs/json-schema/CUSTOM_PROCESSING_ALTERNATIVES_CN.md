# JSON Schema 自定义处理替代方案

## 执行摘要

**建议：不要在 JSON Schema 中直接添加 JavaScript 脚本。**

相反，请使用以下安全、可维护的替代方案之一：
1. **扩展现有的转换系统**（推荐用于简单场景）
2. **创建转换插件**（推荐用于复杂、可复用的逻辑）
3. **使用表达式语言**（推荐用于用户友好的公式）
4. **利用插件生命周期钩子**（用于插件特定的处理）

---

## 为什么不应该在 JSON Schema 中添加 JavaScript

### 安全风险

1. **代码注入漏洞**
   - JSON Schema 文件通常可由用户编辑或来自外部源
   - 执行任意 JavaScript 会打开攻击向量（XSS、数据泄露、系统访问）
   - 在浏览器环境中无法保证沙箱隔离

2. **验证复杂性**
   - JSON Schema 验证器无法验证 JavaScript 代码
   - 语法错误仅在运行时出现
   - 破坏了 JSON Schema 的声明式特性

3. **可维护性问题**
   - JSON 中的 JavaScript 难以调试和测试
   - 没有 IDE 支持（语法高亮、自动完成、错误检查）
   - 版本控制差异更难审查

4. **性能问题**
   - 动态代码评估比编译/注册的转换慢
   - 没有优化机会
   - 闭包可能导致内存泄漏

5. **架构违规**
   - 违反关注点分离（JSON Schema 应描述结构，而非行为）
   - 使系统更难理解
   - 与基于插件的架构冲突

---

## 替代解决方案

### 方案 1：扩展现有转换系统（推荐用于简单场景）

**当前状态：**
系统已经有一个转换基础设施，其中包含 `custom` 类型占位符：

```351:353:src/plugins/presentation/helpers/PluginDataTransformer.ts
    case 'custom':
      // Custom transformation would use config.function or similar
      return value;
```

**实现方法：**

使用**转换注册表**模式，而不是 JavaScript 代码：

```typescript
// src/core/data/transformation-registry.ts
export class TransformationRegistry {
  private static transformations = new Map<string, (value: any, config?: any) => any>();

  /**
   * 注册自定义转换函数
   * @param id - 转换的唯一标识符
   * @param transformFn - 转换值的纯函数
   */
  static register(id: string, transformFn: (value: any, config?: any) => any): void {
    this.transformations.set(id, transformFn);
  }

  /**
   * 获取已注册的转换
   */
  static get(id: string): ((value: any, config?: any) => any) | undefined {
    return this.transformations.get(id);
  }

  /**
   * 通过 ID 应用转换
   */
  static apply(id: string, value: any, config?: any): any {
    const transformFn = this.get(id);
    if (!transformFn) {
      console.warn(`转换 "${id}" 未找到`);
      return value;
    }
    try {
      return transformFn(value, config);
    } catch (error) {
      console.error(`应用转换 "${id}" 时出错:`, error);
      return value;
    }
  }
}
```

**在 JSON Schema 中的使用：**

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

**注册转换：**

```typescript
// src/core/data/built-in-transformations.ts
import { TransformationRegistry } from './transformation-registry';

// 注册内置转换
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
  // 使用日期格式化库，如 date-fns 或 dayjs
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

**更新 PluginDataTransformer：**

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
      // ... 现有格式逻辑 ...

    case 'filter':
      // ... 现有过滤逻辑 ...

    case 'aggregate':
      // ... 现有聚合逻辑 ...

    case 'custom':
      // 使用转换注册表而不是执行 JavaScript
      if (config?.id) {
        return TransformationRegistry.apply(config.id, value, config.config || config);
      }
      console.warn('自定义转换需要 "id" 字段');
      return value;

    default:
      return value;
  }
}
```

**优势：**
- ✅ 安全：只能使用预先注册的转换
- ✅ 可测试：每个转换都是纯函数
- ✅ 可维护：转换被版本化和文档化
- ✅ 高性能：无需运行时代码评估
- ✅ 类型安全：可以为配置添加 TypeScript 类型

**限制：**
- 使用前需要注册转换
- 不如任意 JavaScript 灵活

---

### 方案 2：创建转换插件（推荐用于复杂逻辑）

对于复杂、可复用的转换，创建专用的转换插件：

**插件结构：**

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

**示例：货币格式化插件**

```typescript
// src/plugins/transformations/currency-formatter/src/index.ts
import { BasePlugin } from '@/plugins/BasePlugin';
import { PLUGIN_METADATA } from './metadata';

export default class CurrencyFormatterPlugin extends BasePlugin {
  readonly metadata = PLUGIN_METADATA;

  /**
   * 将数值转换为格式化的货币字符串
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

**在转换系统中注册：**

```typescript
// src/core/data/transformation-registry.ts
import { PluginRegistry } from '@/core/plugin-registry';

export class TransformationRegistry {
  // ... 现有代码 ...

  /**
   * 从注册的插件加载转换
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

**在 JSON Schema 中的使用：**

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

**优势：**
- ✅ 遵循现有插件架构
- ✅ 可在仪表板间复用
- ✅ 可由第三方开发
- ✅ 可版本化和维护
- ✅ 可以有依赖和复杂逻辑

---

### 方案 3：使用表达式语言（推荐用于用户友好的公式）

对于用户友好的类公式表达式，集成安全的表达式语言：

**方案 3a：JSONata（推荐）**

JSONata 是一种 JSON 查询和转换语言，类似于 JSON 的 XPath。

**安装：**

```bash
yarn add jsonata
```

**实现：**

```typescript
// src/core/data/expression-engine.ts
import jsonata from 'jsonata';

export class ExpressionEngine {
  /**
   * 评估 JSONata 表达式
   * @param expression - JSONata 表达式字符串
   * @param data - 数据上下文
   */
  static evaluate(expression: string, data: any): any {
    try {
      const compiled = jsonata(expression);
      return compiled.evaluate(data);
    } catch (error) {
      console.error(`表达式评估错误: ${error}`);
      throw error;
    }
  }

  /**
   * 在不执行的情况下验证表达式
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

**在 JSON Schema 中的使用：**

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

**更新 PluginDataTransformer：**

```typescript
import { ExpressionEngine } from '@/core/data/expression-engine';

function applyTransformation(
  value: any,
  type: string,
  config?: any
): any {
  switch (type) {
    // ... 现有情况 ...

    case 'expression':
      if (config?.expression && config?.language === 'jsonata') {
        // 将值作为上下文传递给表达式
        return ExpressionEngine.evaluate(config.expression, { $: value, value: value });
      }
      return value;

    // ... 其余情况 ...
  }
}
```

**方案 3b：JMESPath（替代方案）**

JMESPath 是另一种流行的 JSON 查询语言：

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
    // ... JSONata 实现 ...
  }
}
```

**优势：**
- ✅ 用户友好：非程序员可以编写表达式
- ✅ 安全：表达式语言被沙箱隔离
- ✅ 强大：支持复杂的查询和转换
- ✅ 可验证：可以在执行前验证表达式
- ✅ 无代码执行：没有任意 JavaScript

**限制：**
- 用户学习曲线
- 不如完整 JavaScript 灵活
- 额外的依赖

---

### 方案 4：插件生命周期钩子（用于插件特定处理）

对于插件特定的自定义处理，使用现有的插件生命周期：

**在呈现插件中：**

```typescript
// src/plugins/presentation/my-plugin/src/index.ts
export default class MyPlugin extends BasePresentationPlugin {
  /**
   * 覆盖数据处理钩子
   */
  protected processData(data: any, config?: any): any {
    // 自定义处理逻辑
    if (config?.customProcessing) {
      return this.applyCustomProcessing(data, config.customProcessing);
    }
    return data;
  }

  private applyCustomProcessing(data: any, processingConfig: any): any {
    // 实现自定义逻辑
    // 这是安全的，因为它在插件代码中，而不是 JSON Schema 中
    return data;
  }
}
```

**在数据源插件中：**

```typescript
// src/plugins/data-source/my-source/src/index.ts
export default class MyDataSourcePlugin extends BaseDataSourcePlugin {
  /**
   * 覆盖转换方法
   */
  async transformData(rawData: any, sourceType: string, options?: any): Promise<any> {
    // 应用自定义转换
    let transformed = await super.transformData(rawData, sourceType, options);
    
    // 添加插件特定处理
    if (this.config?.customTransform) {
      transformed = this.applyCustomTransform(transformed);
    }
    
    return transformed;
  }
}
```

**优势：**
- ✅ 在插件代码中完全灵活
- ✅ 类型安全和可测试
- ✅ 遵循现有架构
- ✅ 可以与插件一起版本化

**限制：**
- 需要创建/修改插件
- 无法通过 JSON Schema 配置

---

## 对比矩阵

| 方法 | 安全性 | 灵活性 | 易用性 | 可维护性 | 性能 |
|------|--------|--------|--------|----------|------|
| **Schema 中的 JavaScript** | ❌ 低 | ✅ 高 | ✅ 高 | ❌ 低 | ⚠️ 中 |
| **转换注册表** | ✅ 高 | ⚠️ 中 | ✅ 高 | ✅ 高 | ✅ 高 |
| **转换插件** | ✅ 高 | ✅ 高 | ⚠️ 中 | ✅ 高 | ✅ 高 |
| **表达式语言** | ✅ 高 | ⚠️ 中 | ⚠️ 中 | ✅ 高 | ✅ 高 |
| **插件钩子** | ✅ 高 | ✅ 高 | ❌ 低 | ✅ 高 | ✅ 高 |

---

## 推荐的实施策略

### 阶段 1：扩展转换注册表（立即）

1. 实现 `TransformationRegistry` 类
2. 注册常见的内置转换
3. 更新 `PluginDataTransformer` 以使用注册表处理 `custom` 类型
4. 记录可用转换

### 阶段 2：添加表达式语言支持（短期）

1. 集成 JSONata 或 JMESPath
2. 添加 `expression` 转换类型
3. 在 schema 中创建表达式验证
4. 在文档中提供表达式示例

### 阶段 3：转换插件系统（长期）

1. 创建转换插件模板
2. 更新插件注册表以支持转换插件
3. 创建示例转换插件
4. 记录转换的插件开发

---

## 示例：完整实现

以下是一个完整示例，展示所有方法协同工作：

**JSON Schema 配置：**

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

**实现代码：**

```typescript
// 1. 注册内置转换
TransformationRegistry.register('fahrenheit-to-celsius', (value) => {
  return (value - 32) * 5 / 9;
});

// 2. 从插件加载转换
TransformationRegistry.loadFromPlugins();

// 3. 应用转换
const result = transformDataForPlugin(data, config);
```

---

## 安全考虑

所有推荐的方法通过以下方式维护安全性：

1. **无任意代码执行**：只有预定义的转换或沙箱隔离的表达式
2. **输入验证**：所有输入在处理前都经过验证
3. **错误处理**：优雅的回退防止系统崩溃
4. **审计跟踪**：可以记录转换以进行调试
5. **类型安全**：TypeScript 确保类型正确性

---

## 结论

**不要在 JSON Schema 中添加 JavaScript 脚本。** 相反：

- ✅ 使用**转换注册表**进行简单、常见的转换
- ✅ 使用**表达式语言**进行用户友好的公式
- ✅ 使用**转换插件**进行复杂、可复用的逻辑
- ✅ 使用**插件钩子**进行插件特定处理

这种方法保持了安全性，遵循了现有架构，并在不损害可维护性的情况下提供了灵活性。

