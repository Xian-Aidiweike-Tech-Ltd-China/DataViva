# 转换注册表使用指南

## 概述

转换注册表提供了一种安全的方式，在 JSON Schema 配置中应用自定义数据转换，而无需允许任意 JavaScript 执行。

## 基本使用

### 在 JSON Schema 中

使用 `custom` 转换类型和 `id` 字段来引用已注册的转换：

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

## 可用的内置转换

### 温度转换

- `fahrenheit-to-celsius` - 将华氏度转换为摄氏度
- `celsius-to-fahrenheit` - 将摄氏度转换为华氏度
- `kelvin-to-celsius` - 将开尔文转换为摄氏度

### 货币格式化

- `currency-format` - 将数字格式化为货币
  - 配置: `{ currency?: string, locale?: string, minimumFractionDigits?: number, maximumFractionDigits?: number }`
  - 示例: `{ "id": "currency-format", "config": { "currency": "CNY", "locale": "zh-CN" } }`

### 数字格式化

- `number-format` - 使用区域设置特定的格式格式化数字
  - 配置: `{ locale?: string, minimumFractionDigits?: number, maximumFractionDigits?: number, style?: 'decimal' | 'percent' }`

### 日期格式化

- `date-format` - 格式化日期值
  - 配置: `{ format?: string, locale?: string, timeZone?: string }`
  - 格式选项: `'date'`, `'time'`, `'datetime'`, `'iso'`, `'timestamp'`

### 数组操作

- `array-sum` - 对数组中的数值求和
  - 配置: `{ field?: string }` - 要求和的字段名（默认: 'value'）
- `array-average` - 计算数组中数值的平均值
  - 配置: `{ field?: string }`
- `array-max` - 查找数组中的最大值
  - 配置: `{ field?: string }`
- `array-min` - 查找数组中的最小值
  - 配置: `{ field?: string }`

### 单位转换

- `meters-to-feet` - 将米转换为英尺
- `feet-to-meters` - 将英尺转换为米
- `kilograms-to-pounds` - 将千克转换为磅
- `pounds-to-kilograms` - 将磅转换为千克

### 百分比

- `to-percentage` - 将小数转换为百分比字符串
  - 配置: `{ decimals?: number }` - 小数位数（默认: 2）

### 舍入

- `round` - 将数字舍入到指定的小数位数
  - 配置: `{ decimals?: number }` - 小数位数（默认: 0）

### 字符串操作

- `uppercase` - 将字符串转换为大写
- `lowercase` - 将字符串转换为小写
- `capitalize` - 将字符串的首字母大写

### 类型转换

- `to-string` - 将值转换为字符串
- `to-number` - 将值转换为数字
- `to-boolean` - 将值转换为布尔值

## 注册自定义转换

### 在应用代码中

```typescript
import { TransformationRegistry } from '@/core/data/transformation-registry';

// 注册一个简单的转换
TransformationRegistry.register(
  'my-custom-transform',
  (value: any, config?: any) => {
    // 您的转换逻辑
    return transformedValue;
  },
  {
    name: '我的自定义转换',
    description: '此转换功能的描述',
    version: '1.0.0'
  }
);
```

### 示例：自定义业务逻辑

```typescript
// 注册一个计算分数的转换
TransformationRegistry.register(
  'calculate-score',
  (value: any, config?: { weight?: number; multiplier?: number }) => {
    if (typeof value !== 'number') return 0;
    const weight = config?.weight || 1;
    const multiplier = config?.multiplier || 1;
    return value * weight * multiplier;
  },
  {
    name: '计算分数',
    description: '计算加权分数',
    version: '1.0.0'
  }
);
```

### 在 JSON Schema 中使用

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

## 编程访问

### 检查转换是否存在

```typescript
import { TransformationRegistry } from '@/core/data/transformation-registry';

if (TransformationRegistry.has('fahrenheit-to-celsius')) {
  // 转换可用
}
```

### 获取所有已注册的转换

```typescript
const allIds = TransformationRegistry.getAllIds();
const allMetadata = TransformationRegistry.getAllMetadata();
```

### 编程方式应用转换

```typescript
const result = TransformationRegistry.apply('fahrenheit-to-celsius', 100);
// result = 37.77777777777778
```

## 最佳实践

1. **尽可能使用内置转换** - 它们经过测试和优化
2. **尽早注册转换** - 在应用初始化期间注册自定义转换
3. **提供元数据** - 注册时始终包含名称、描述和版本
4. **优雅处理错误** - 转换应在出错时返回原始值
5. **保持转换纯函数** - 避免在转换函数中使用副作用
6. **类型安全** - 为配置对象使用 TypeScript 类型

## 安全考虑

- ✅ 只能使用预先注册的转换
- ✅ 无任意 JavaScript 执行
- ✅ 所有转换在使用前都经过验证
- ✅ 错误被捕获并记录，不会中断数据流

## 示例

### 完整示例：温度仪表板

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

### 示例：财务仪表板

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

