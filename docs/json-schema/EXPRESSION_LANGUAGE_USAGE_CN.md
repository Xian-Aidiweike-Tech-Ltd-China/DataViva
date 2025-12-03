# 表达式语言使用指南

## 概述

表达式语言功能允许您使用 **JSONata**（一种安全且强大的 JSON 查询和转换语言）在 JSON Schema 配置中编写类似公式的表达式。

## 安装

首先，安装 JSONata 依赖：

```bash
yarn add jsonata
```

或使用 npm：

```bash
npm install jsonata
```

## 基本使用

### 在 JSON Schema 中

使用 `expression` 转换来评估 JSONata 表达式：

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

## JSONata 表达式示例

### 基本操作

**求和：**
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

**计算平均值：**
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

**查找最大值：**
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

### 数学运算

**温度转换（华氏度转摄氏度）：**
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

**计算百分比：**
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

### 数组操作

**过滤数组：**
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

**映射数组：**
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

**排序数组：**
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

### 字符串操作

**连接字符串：**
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

**提取子字符串：**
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

### 对象操作

**访问嵌套属性：**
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

**合并对象：**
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

### 条件逻辑

**If-else：**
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

**复杂条件：**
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

## 数据上下文

表达式可以通过多个变量访问输入值：

- `$` - 根上下文（输入值）
- `value` - 输入值的别名
- `data` - 输入值的别名

### 不同上下文的示例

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

对于数组数据：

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

## 完整示例

### 示例 1：财务仪表板

计算含税总收入：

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

### 示例 2：温度监控

转换并格式化温度：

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

### 示例 3：数据聚合

聚合多个指标：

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

## JSONata 函数参考

### 数学函数

- `$abs(value)` - 绝对值
- `$floor(value)` - 向下取整
- `$ceil(value)` - 向上取整
- `$round(value, precision)` - 四舍五入
- `$sqrt(value)` - 平方根
- `$power(base, exponent)` - 幂运算
- `$random()` - 随机数

### 字符串函数

- `$uppercase(string)` - 转换为大写
- `$lowercase(string)` - 转换为小写
- `$substring(string, start, length)` - 提取子字符串
- `$length(string)` - 字符串长度
- `$split(string, separator)` - 分割字符串

### 数组函数

- `$count(array)` - 计数元素
- `$sum(array)` - 求和
- `$average(array)` - 平均值
- `$min(array)` - 最小值
- `$max(array)` - 最大值
- `$sort(array, function)` - 排序
- `$filter(array, function)` - 过滤
- `$map(array, function)` - 映射

### 对象函数

- `$merge([object1, object2, ...])` - 合并对象
- `$keys(object)` - 获取对象键
- `$values(object)` - 获取对象值

### 日期函数

- `$now()` - 当前时间戳
- `$fromMillis(millis)` - 毫秒转日期
- `$toMillis(date)` - 日期转毫秒

## 错误处理

失败的表达式将返回原始值并记录错误：

```json
{
  "transformation": {
    "type": "custom",
    "id": "expression",
    "config": {
      "expression": "$invalidFunction($)"  // 将返回原始值
    }
  }
}
```

检查浏览器控制台以查看错误消息。

## 验证

您可以在使用之前验证表达式：

```typescript
import { ExpressionEngine } from '@/core/data/expression-engine';

const validation = await ExpressionEngine.validate(
  '$sum(data.values)',
  'jsonata'
);

if (validation.valid) {
  // 表达式有效
} else {
  console.error('无效表达式:', validation.error);
}
```

## 性能考虑

- 表达式编译一次并缓存
- 简单表达式非常快
- 大型数据集的复杂表达式可能较慢
- 对于常见操作，考虑使用内置转换（它们已优化）

## 安全性

✅ **安全**：JSONata 是沙箱隔离的表达式语言
✅ **无任意代码**：无法执行 JavaScript
✅ **无文件系统访问**：无法读写文件
✅ **无网络访问**：无法进行 HTTP 请求
✅ **类型安全**：输入和输出都经过验证

## 限制

JSONata 表达式不能：
- 执行任意 JavaScript
- 访问文件系统
- 进行网络请求
- 直接访问浏览器 API
- 修改全局状态

对于需要这些功能的复杂逻辑，请改用转换插件。

## 最佳实践

1. **尽可能使用内置转换** - 它们经过优化和测试
2. **保持表达式简单** - 复杂表达式更难调试
3. **验证表达式** - 在部署前测试表达式
4. **记录表达式** - 在 JSON Schema 中添加注释
5. **错误处理** - 始终处理表达式中的潜在错误

## 故障排除

### 表达式未评估

1. 检查 JSONata 是否已安装：`yarn list jsonata`
2. 在 JSONata 文档中验证表达式语法
3. 检查浏览器控制台中的错误消息
4. 确保数据上下文正确（使用 `$`、`value` 或 `data`）

### 性能问题

1. 简化复杂表达式
2. 对常见操作使用内置转换
3. 考虑缓存重复计算的结果

## 资源

- [JSONata 文档](https://docs.jsonata.org/)
- [JSONata  playground](https://try.jsonata.org/)
- [JSONata 教程](https://docs.jsonata.org/tutorial)

