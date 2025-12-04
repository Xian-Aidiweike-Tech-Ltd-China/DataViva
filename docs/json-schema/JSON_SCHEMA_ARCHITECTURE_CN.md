# JSON Schema 架构用于数据呈现

## 🚀 快速链接

- 📖 **[快速开始指南](./JSON_SCHEMA_QUICK_START_CN.md)** - 从这里开始！从简单到复杂的渐进式示例
- 📚 **[常见模式](./JSON_SCHEMA_COMMON_PATTERNS_CN.md)** - 即用配置模板
- 🎨 **[完整自定义指南](../dashboard/DASHBOARD_JSON_CUSTOMIZATION.md)** - 完整的自定义选项

---

## 概述

本文档描述了 JSON Schema 如何用于定义数据源结构，在 DataViva 平台中实现智能数据转换和验证。Schema
系统支持多样化的呈现模式，包括视觉（图表、GIS、3D 模型）、音频和其他创新的数据呈现方式。

## 为什么 JSON Schema 至关重要

### 1\. 数据结构定义

- **类型安全**：确保数据匹配预期结构
- **验证**：防止因格式错误导致的运行时错误
- **文档化**：自文档化的数据契约
- **转换**：实现智能数据映射

### 2\. 呈现层优势

- **自动字段检测**：知道哪些字段用于不同的呈现类型（图表的 x/y 轴、声音化的音频参数、模型的 3D 坐标）
- **数据质量验证**：确保数据满足呈现要求（视觉、音频、交互式）
- **错误预防**：在呈现前捕获数据问题
- **性能**：基于已知结构的优化转换

## 架构组件

### 分离文件结构

平台支持分离文件结构以便更好地组织。数据源通常在单独的 `dataSources.json` 文件中定义，并从主 `manifest.json` 中引用：

**分离结构的优势：**

- **更好的组织**：分离关注点（数据源、页面、主题）
- **可重用性**：数据源可以在多个页面之间共享
- **可维护性**：更容易更新数据源配置
- **版本控制**：更好地跟踪单个组件的差异

**manifest.json** 结构：此文件作为分离模式仪表板的入口点，引用所有组件文件。

**字段说明**：
- `$schema`（字符串）：用于验证的 JSON schema 文件的引用
- `version`（字符串）：仪表板 schema 版本，`"2.0.0"` 表示版本 2.0
- `mode`（字符串）：仪表板模式，`"split"` 表示文件被分离到单独的 JSON 文件中
- `files`（对象）：将组件类型映射到其文件路径的对象
  - `metadata`（字符串）：包含仪表板标题、描述、作者等的元数据文件路径
  - `dataSources`（字符串）：数据源配置文件路径
  - `theme`（数组）：主题文件路径数组，按顺序加载
  - `pages`（数组）：页面配置文件路径数组

```json
{
  "$schema": "../dashboard-schema.json",
  "version": "2.0.0",
  "mode": "split",
  "files": {
    "metadata": "metadata.json",
    "dataSources": "dataSources.json",
    "theme": [
      "/themes/factory-dark/theme-tokens.json",
      "/themes/factory-dark/theme-common-styles.json"
    ],
    "pages": [
      "pages/overview.json",
      "pages/overview-2.json"
    ]
  }
}
```
### 1\. 数据源 Schema

```typescript
interface DataSource {
  id: string;
  type: 'http' | 'static';
  endpoint?: string;                    // 传统格式：单个端点 URL（字符串）
  endpoints?: Record<string, string>;   // 现代格式：多个端点（对象，值为字符串）
  enableRefresh?: boolean;
  refreshInterval?: number;
  dataSchema: DataSourceSchema;
  dataMapping?: DataMapping;
  validation?: ValidationRules;
}

interface DataSourceSchema {
  type: 'object' | 'array';
  description?: string;
  required?: boolean | string[];
  properties?: Record<string, FieldSchema>;  // 对于 object 类型
  items?: FieldSchema | ItemsSchema;         // 对于 array 类型
}

interface FieldSchema {
  name?: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
  description?: string;
  required?: boolean;
  constraints?: {
    min?: number;
    max?: number;
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    enum?: any[];
  };
  items?: FieldSchema | ItemsSchema;         // 对于数组字段
  properties?: Record<string, FieldSchema>;  // 对于对象字段
}

interface ItemsSchema {
  name?: string;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  properties?: Record<string, FieldSchema>;
  items?: FieldSchema | ItemsSchema;
  constraints?: {
    minLength?: number;
    maxLength?: number;
  };
}

interface DataMapping {
  xField?: string;
  yField?: string;
  nameField?: string;
  valueField?: string;
  coordinateFields?: string[];
}

interface ValidationRules {
  minDataPoints?: number;
  maxDataPoints?: number;
  requiredFields?: string[];
}
```
### 2\. 数据源定义

**dataSources.json**（实际的数据源定义）：

**单端点配置（字符串格式）**：此示例展示了一个使用字符串定义单个端点 URL 的数据源。它包含 schema 验证、数据映射和验证规则。

**字段说明**：
- `runway-usage-source`（对象键）：数据源的唯一标识符
- `id`（字符串）：数据源标识符，必须与对象键匹配
- `type`（字符串）：数据源类型，`"http"` 表示 HTTP API 端点
- `endpoint`（字符串）：用于获取数据的单个端点 URL（传统格式）
- `enableRefresh`（布尔值）：启用按间隔自动刷新数据
- `refreshInterval`（数字）：刷新间隔（毫秒），10000 = 10 秒
- `dataSchema`（对象）：用于验证数据结构的 schema 定义
  - `type`（字符串）：根 schema 类型，`"object"` 表示对象结构
  - `properties`（对象）：每个属性的字段定义
    - `time`（对象）：时间数组的字段定义
      - `type`（字符串）：字段类型，`"array"` 表示数组值
      - `description`（字符串）：字段的人类可读描述
      - `required`（布尔值）：此字段是否为必填
      - `items`（对象）：数组项的 schema
        - `type`（字符串）：项类型，`"string"` 表示字符串值
        - `constraints`（对象）：验证约束
          - `pattern`（字符串）：用于字符串验证的正则表达式模式
    - `flightCount`（对象）：航班数量数组的字段定义
      - `type`（字符串）：字段类型，`"array"` 表示数组值
      - `description`（字符串）：字段的人类可读描述
      - `required`（布尔值）：此字段是否为必填
      - `items`（对象）：数组项的 schema
        - `type`（字符串）：项类型，`"number"` 表示数值
        - `constraints`（对象）：验证约束
          - `min`（数字）：允许的最小值
          - `max`（数字）：允许的最大值
  - `required`（数组）：根级别必填字段名称列表
- `dataMapping`（对象）：用于呈现插件的数据映射配置
  - `xField`（字符串）：用于 x 轴（类别轴）的字段名称
  - `yField`（字符串）：用于 y 轴（数值轴）的字段名称
- `validation`（对象）：数据质量验证规则
  - `minDataPoints`（数字）：所需的最小数据点数
  - `maxDataPoints`（数字）：允许的最大数据点数
  - `requiredFields`（数组）：数据中必须存在的字段列表

```json
{
  "runway-usage-source": {
    "id": "runway-usage-source",
    "type": "http",
    "endpoint": "http://http://192.168.40.32:3001/api/runway-usage",
    "enableRefresh": true,
    "refreshInterval": 10000,
    "dataSchema": {
      "type": "object",
      "properties": {
        "time": {
          "type": "array",
          "description": "时间段标签（小时）",
          "required": true,
          "items": {
            "type": "string",
            "constraints": {
              "pattern": "^\\d{1,2}:\\d{2}$"
            }
          }
        },
        "flightCount": {
          "type": "array",
          "description": "每个时间段的航班数量",
          "required": true,
          "items": {
            "type": "number",
            "constraints": {
              "min": 0,
              "max": 200
            }
          }
        }
      },
      "required": ["time", "flightCount"]
    },
    "dataMapping": {
      "xField": "time",
      "yField": "flightCount"
    },
    "validation": {
      "minDataPoints": 1,
      "maxDataPoints": 100,
      "requiredFields": ["time", "flightCount"]
    }
  }
}
```

**多端点配置（对象格式）**：此示例展示了一个使用对象定义多个端点的数据源。每个键是端点名称，值是端点 URL 字符串。

**字段说明**：
- `multi-endpoint-source`（对象键）：数据源的唯一标识符
- `id`（字符串）：数据源标识符，必须与对象键匹配
- `type`（字符串）：数据源类型，`"http"` 表示 HTTP API 端点
- `endpoints`（对象）：按名称映射的多个端点 URL（现代格式）
  - `default`（字符串）：默认端点 URL，未指定特定端点时使用
  - `users`（字符串）：用户相关数据的端点 URL
  - `metrics`（字符串）：指标数据的端点 URL
- `enableRefresh`（布尔值）：启用按间隔自动刷新数据
- `refreshInterval`（数字）：刷新间隔（毫秒），10000 = 10 秒
- `dataSchema`（对象）：用于验证数据结构的 schema 定义
  - `type`（字符串）：根 schema 类型，`"object"` 表示对象结构
  - `properties`（对象）：每个属性的字段定义
    - `data`（对象）：数据数组的字段定义
      - `type`（字符串）：字段类型，`"array"` 表示数组值
      - `items`（对象）：数组项的 schema
        - `type`（字符串）：项类型，`"object"` 表示对象值

```json
{
  "multi-endpoint-source": {
    "id": "multi-endpoint-source",
    "type": "http",
    "endpoints": {
      "default": "http://http://192.168.40.32:3001/api/data",
      "users": "http://http://192.168.40.32:3001/api/users",
      "metrics": "http://http://192.168.40.32:3001/api/metrics"
    },
    "enableRefresh": true,
    "refreshInterval": 10000,
    "dataSchema": {
      "type": "object",
      "properties": {
        "data": {
          "type": "array",
          "items": { "type": "object" }
        }
      }
    }
  }
}
```

**关于端点类型的说明**：
- `endpoint` 字段是字符串类型，用于单个端点（传统格式）
- `endpoints` 字段是对象类型，键为端点名称，值为端点 URL 字符串，用于多个端点（现代格式）
- 如果同时提供 `endpoint` 和 `endpoints`，`endpoint` 会自动映射到 `endpoints.default`
- 对于 HTTP 数据源，至少需要提供 `endpoint` 或 `endpoints` 之一

### 3\. 插件配置

插件通过 ID 引用数据源，并可以指定其他配置。此示例展示了插件如何引用数据源并使用字段路径访问嵌套数据。

**字段说明**：
- `id`（字符串）：此插件实例的唯一标识符
- `pluginId`（字符串）：插件类型标识符，`"echarts"` 表示 ECharts 可视化插件
- `dataSource`（字符串）：对 `dataSources.json` 中定义的数据源 ID 的引用
- `config`（对象）：插件特定配置
  - `chartType`（字符串）：要渲染的图表类型，`"line"` 表示折线图
  - `xAxis`（对象）：X 轴配置
    - `type`（字符串）：轴类型，`"category"` 表示分类数据
    - `dataField`（字符串）：从数据源用于 x 轴数据的字段路径
  - `yAxis`（对象）：Y 轴配置
    - `type`（字符串）：轴类型，`"value"` 表示数值
  - `series`（数组）：要显示的数据系列数组
    - `name`（字符串）：此系列的显示名称
    - `type`（字符串）：系列类型，`"line"` 表示折线系列
    - `dataField`（字符串）：访问嵌套数据的字段路径，`"materials[0].data"` 访问第一个物料的数据数组

```json
{
  "id": "material-line-chart",
  "pluginId": "echarts",
  "dataSource": "material-consumption-source",
  "config": {
    "chartType": "line",
    "xAxis": {
      "type": "category",
      "dataField": "dates"
    },
    "yAxis": {
      "type": "value"
    },
    "series": [
      {
        "name": "物料1",
        "type": "line",
        "dataField": "materials[0].data"
      }
    ]
  }
}
```
插件自动使用引用数据源的 schema 进行验证和数据映射。

## 带 Schema 验证的数据流

### 1\. 数据源层

```typescript
// API 返回: {"dates":["2.03","2.04"],"waterConsumption":[2.1,2.3]}
// Schema 验证结构是否匹配预期格式
const validation = DataSourceSchemaValidator.validate(apiData, dataSchema);
```
### 2\. 核心转换层

```typescript
// DataTransformer 使用 schema 进行类型安全转换
const unifiedData = DataTransformer.toUnifiedFormat(apiData, 'http', {
  schema: dataSchema,
  validation: true
});
```
### 3\. 数据适配器层

```typescript
// 呈现适配器使用 schema 进行智能字段检测
// 适用于视觉（图表）、音频、3D 模型、GIS 等
const adapter = DataAdapterRegistry.getAdapterForFormat('bar');
const presentationOptions = adapter.adapt(unifiedData, 'bar', {
  schema: dataSchema,
  xField: 'dates',
  yField: 'waterConsumption'
});
```
### 4\. 呈现层

```typescript
// 呈现插件在呈现前验证数据
// 适用于视觉、音频、3D 模型、GIS 和其他模式
if (adapter.validateData(data, schema)) {
  // 对于视觉呈现（图表、表格、GIS）
  chart.setOption(presentationOptions);
  // 对于音频呈现
  // audioPlugin.present(audioOptions);
  // 对于 3D 模型呈现
  // model3dPlugin.render(modelOptions);
} else {
  showError('数据验证失败');
}
```
## Schema 类型和示例

### 1\. 时间序列数据（带数组的对象）

此 schema 定义时间序列数据，其中 x 轴（时间）和 y 轴（温度）是对象结构内的独立数组。

**字段说明**：
- `type`（字符串）：根 schema 类型，`"object"` 表示这是对象结构
- `properties`（对象）：包含字段定义的对象
  - `times`（对象）：时间数组的字段定义
    - `name`（字符串）：字段名称标识符
    - `type`（字符串）：字段类型，`"array"` 表示数组值
    - `description`（字符串）：字段用途的人类可读描述
    - `required`（布尔值）：此字段是否必须在数据中存在
    - `items`（对象）：数组项的 schema 定义
      - `name`（字符串）：项名称标识符
      - `type`（字符串）：项数据类型，`"string"` 表示字符串值
  - `temperatures`（对象）：温度数组的字段定义
    - `name`（字符串）：字段名称标识符
    - `type`（字符串）：字段类型，`"array"` 表示数组值
    - `description`（字符串）：字段用途的人类可读描述
    - `required`（布尔值）：此字段是否必须在数据中存在
    - `items`（对象）：数组项的 schema 定义
      - `name`（字符串）：项名称标识符
      - `type`（字符串）：项数据类型，`"number"` 表示数值
      - `constraints`（对象）：数值的验证约束
        - `min`（数字）：允许的最小值（-50）
        - `max`（数字）：允许的最大值（100）
- `required`（数组）：根级别必须存在的字段名称列表

```json
{
  "type": "object",
  "properties": {
    "times": {
      "name": "times",
      "type": "array",
      "description": "x 轴的时间标签",
      "required": true,
      "items": {
        "name": "time",
        "type": "string"
      }
    },
    "temperatures": {
      "name": "temperatures",
      "type": "array",
      "description": "y 轴的温度值",
      "required": true,
      "items": {
        "name": "temperature",
        "type": "number",
        "constraints": {
          "min": -50,
          "max": 100
        }
      }
    }
  },
  "required": ["times", "temperatures"]
}
```
### 2\. 状态/指标数据（带命名字段的对象）

此 schema 定义状态或指标数据，其中每个字段代表一个带数值的命名类别。适用于饼图、状态指示器或指标卡片。

**字段说明**：
- `type`（字符串）：根 schema 类型，`"object"` 表示这是对象结构
- `properties`（对象）：包含字段定义的对象
  - `online`（对象）：在线状态计数的字段定义
    - `name`（字符串）：字段名称标识符
    - `type`（字符串）：字段数据类型，`"number"` 表示数值
    - `description`（字符串）：此字段表示内容的人类可读描述
    - `required`（布尔值）：此字段是否必须在数据中存在
    - `constraints`（对象）：验证约束
      - `min`（数字）：允许的最小值（0，表示不允许负值）
  - `offline`（对象）：离线状态计数的字段定义
    - `name`（字符串）：字段名称标识符
    - `type`（字符串）：字段数据类型，`"number"` 表示数值
    - `description`（字符串）：此字段表示内容的人类可读描述
    - `required`（布尔值）：此字段是否必须在数据中存在
    - `constraints`（对象）：验证约束
      - `min`（数字）：允许的最小值（0）
  - `fault`（对象）：故障状态计数的字段定义
    - `name`（字符串）：字段名称标识符
    - `type`（字符串）：字段数据类型，`"number"` 表示数值
    - `description`（字符串）：此字段表示内容的人类可读描述
    - `required`（布尔值）：此字段是否必须在数据中存在
    - `constraints`（对象）：验证约束
      - `min`（数字）：允许的最小值（0）
- `required`（数组）：根级别必须存在的字段名称列表

```json
{
  "type": "object",
  "properties": {
    "online": {
      "name": "online",
      "type": "number",
      "description": "活跃跑道数量",
      "required": true,
      "constraints": {
        "min": 0
      }
    },
    "offline": {
      "name": "offline",
      "type": "number",
      "description": "关闭跑道数量",
      "required": true,
      "constraints": {
        "min": 0
      }
    },
    "fault": {
      "name": "fault",
      "type": "number",
      "description": "故障设备数量",
      "required": true,
      "constraints": {
        "min": 0
      }
    }
  },
  "required": ["online", "offline", "fault"]
}
```

**数据映射** 对于此类型：
- `dataMapping`（对象）：将数据映射到呈现格式的配置
  - `nameField`（字符串）：在图表中用于类别/名称标签的字段名称
  - `valueField`（字符串）：在图表中用于数值的字段名称

```json
{
  "dataMapping": {
    "nameField": "status",
    "valueField": "count"
  }
}
```
### 3\. 对象数组（表格/列表数据）

此 schema 将数据定义为对象数组，其中每个对象代表一行或一条记录。适用于表格、列表或任何表格数据呈现。

**字段说明**：
- `type`（字符串）：根 schema 类型，`"array"` 表示这是数组结构
- `description`（字符串）：整体数据结构的人类可读描述
- `required`（布尔值）：此数据结构是否必须存在
- `items`（对象）：数组项的 schema 定义
  - `name`（字符串）：项名称标识符
  - `type`（字符串）：项类型，`"object"` 表示每个数组元素是一个对象
  - `properties`（对象）：包含每个项的字段定义的对象
    - `level`（对象）：告警级别的字段定义
      - `name`（字符串）：字段名称标识符
      - `type`（字符串）：字段数据类型，`"string"` 表示字符串值
    - `event`（对象）：告警事件名称的字段定义
      - `name`（字符串）：字段名称标识符
      - `type`（字符串）：字段数据类型，`"string"` 表示字符串值
    - `status`（对象）：告警状态的字段定义
      - `name`（字符串）：字段名称标识符
      - `type`（字符串）：字段数据类型，`"string"` 表示字符串值
    - `time`（对象）：告警时间的字段定义
      - `name`（字符串）：字段名称标识符
      - `type`（字符串）：字段数据类型，`"string"` 表示字符串值

```json
{
  "type": "array",
  "description": "告警数据作为对象数组",
  "required": true,
  "items": {
    "name": "alarm",
    "type": "object",
    "properties": {
      "level": {
        "name": "level",
        "type": "string"
      },
      "event": {
        "name": "event",
        "type": "string"
      },
      "status": {
        "name": "status",
        "type": "string"
      },
      "time": {
        "name": "time",
        "type": "string"
      }
    }
  }
}
```

**数据映射** 对于对象数组：
- `dataMapping`（对象）：将数据映射到呈现格式的配置
  - `nameField`（字符串）：从每个对象中用于类别/名称标签的字段名称
  - `valueField`（字符串）：从每个对象中用于值的字段名称

```json
{
  "dataMapping": {
    "nameField": "event",
    "valueField": "level"
  }
}
```
### 4\. 嵌套对象结构（卡片/指标数据）

此 schema 定义嵌套对象结构，其中每个顶级属性包含一个完整的指标对象，具有标题、值、图标和副标题。适用于基于卡片的呈现或指标仪表板。

**字段说明**：
- `type`（字符串）：根 schema 类型，`"object"` 表示这是对象结构
- `description`（字符串）：整体数据结构的人类可读描述
- `required`（布尔值）：此数据结构是否必须存在
- `properties`（对象）：包含字段定义的对象
  - `temperature`（对象）：温度指标的字段定义
    - `type`（字符串）：字段类型，`"object"` 表示这是嵌套对象
    - `properties`（对象）：包含指标字段的嵌套对象
      - `title`（对象）：指标标题的字段定义
        - `type`（字符串）：字段数据类型，`"string"` 表示字符串值
      - `value`（对象）：指标值的字段定义
        - `type`（字符串）：字段数据类型，`"string"` 表示字符串值（可以是数字形式的字符串）
      - `icon`（对象）：指标图标标识符的字段定义
        - `type`（字符串）：字段数据类型，`"string"` 表示图标名称/URL
      - `subtitle`（对象）：指标副标题/描述的字段定义
        - `type`（字符串）：字段数据类型，`"string"` 表示字符串值
  - `noise`（对象）：噪声指标的字段定义（与 temperature 相同的结构）
  - `dust`（对象）：灰尘指标的字段定义（与 temperature 相同的结构）

```json
{
  "type": "object",
  "description": "环境指标数据作为嵌套对象结构",
  "required": true,
  "properties": {
    "temperature": {
      "type": "object",
      "properties": {
        "title": {"type": "string"},
        "value": {"type": "string"},
        "icon": {"type": "string"},
        "subtitle": {"type": "string"}
      }
    },
    "noise": {
      "type": "object",
      "properties": {
        "title": {"type": "string"},
        "value": {"type": "string"},
        "icon": {"type": "string"},
        "subtitle": {"type": "string"}
      }
    },
    "dust": {
      "type": "object",
      "properties": {
        "title": {"type": "string"},
        "value": {"type": "string"},
        "icon": {"type": "string"},
        "subtitle": {"type": "string"}
      }
    }
  }
}
```
### 5\. 多系列图表数据（嵌套数组）

此 schema 定义多系列图表数据，其中 x 轴是单个数组（日期），y 轴是对象数组，每个对象包含系列名称及其数据数组。适用于折线图、柱状图或带多个系列的面积图。

**字段说明**：
- `type`（字符串）：根 schema 类型，`"object"` 表示这是对象结构
- `properties`（对象）：包含字段定义的对象
  - `dates`（对象）：日期数组的字段定义（x 轴）
    - `type`（字符串）：字段类型，`"array"` 表示数组值
    - `description`（字符串）：字段用途的人类可读描述
    - `required`（布尔值）：此字段是否必须在数据中存在
    - `items`（对象）：数组项的 schema 定义
      - `name`（字符串）：项名称标识符
      - `type`（字符串）：项数据类型，`"string"` 表示字符串值
  - `materials`（对象）：物料数组的字段定义（y 轴系列）
    - `name`（字符串）：字段名称标识符
    - `type`（字符串）：字段类型，`"array"` 表示数组值
    - `description`（字符串）：字段用途的人类可读描述
    - `required`（布尔值）：此字段是否必须在数据中存在
    - `items`（对象）：数组项的 schema 定义（每个项是一个物料系列）
      - `name`（字符串）：项名称标识符
      - `type`（字符串）：项类型，`"object"` 表示每个数组元素是一个对象
      - `properties`（对象）：包含每个物料的字段定义的对象
        - `name`（对象）：物料名称的字段定义
          - `name`（字符串）：字段名称标识符
          - `type`（字符串）：字段数据类型，`"string"` 表示字符串值
        - `data`（对象）：物料数据数组的字段定义
          - `name`（字符串）：字段名称标识符
          - `type`（字符串）：字段类型，`"array"` 表示数组值
          - `items`（对象）：数据数组项的 schema 定义
            - `name`（字符串）：项名称标识符
            - `type`（字符串）：项数据类型，`"number"` 表示数值
- `required`（数组）：根级别必须存在的字段名称列表

```json
{
  "type": "object",
  "properties": {
    "dates": {
      "type": "array",
      "description": "x 轴的日期标签",
      "required": true,
      "items": {
        "name": "date",
        "type": "string"
      }
    },
    "materials": {
      "name": "materials",
      "type": "array",
      "description": "物料消耗数据",
      "required": true,
      "items": {
        "name": "material",
        "type": "object",
        "properties": {
          "name": {
            "name": "name",
            "type": "string"
          },
          "data": {
            "name": "data",
            "type": "array",
            "items": {
              "name": "value",
              "type": "number"
            }
          }
        }
      }
    }
  },
  "required": ["dates", "materials"]
}
```

**数据映射** 对于多系列：
- `dataMapping`（对象）：将数据映射到呈现格式的配置
  - `xField`（字符串）：用于 x 轴（类别轴）的字段名称
  - `yField`（字符串）：用于 y 轴（系列数组）的字段名称

```json
{
  "dataMapping": {
    "xField": "dates",
    "yField": "materials"
  }
}
```

**插件配置** 访问嵌套数据：
- `series`（数组）：系列配置数组
  - `name`（字符串）：此系列的显示名称
  - `dataField`（字符串）：访问嵌套数据的字段路径，`"materials[0].data"` 使用方括号表示法访问第一个物料的数据数组

```json
{
  "series": [
    {
      "name": "物料1",
      "dataField": "materials[0].data"
    },
    {
      "name": "物料2",
      "dataField": "materials[1].data"
    }
  ]
}
```
### 6\. 坐标数组数据（GIS/散点图）

此 schema 将坐标数据定义为数组的数组，其中每个内部数组恰好包含两个数字，表示 x 和 y 坐标。用于散点图、GIS 映射或任何基于坐标的可视化。

**字段说明**：
- `type`（字符串）：根 schema 类型，`"array"` 表示这是数组结构
- `description`（字符串）：整体数据结构的人类可读描述
- `required`（布尔值）：此数据结构是否必须存在
- `items`（对象）：数组项的 schema 定义（每个项是一个坐标点）
  - `name`（字符串）：项名称标识符
  - `type`（字符串）：项类型，`"array"` 表示每个数组元素本身是一个数组
  - `items`（对象）：坐标数组项的 schema 定义
    - `name`（字符串）：项名称标识符
    - `type`（字符串）：项数据类型，`"number"` 表示数值坐标值
  - `constraints`（对象）：坐标数组的验证约束
    - `minLength`（数字）：最小数组长度（2，表示恰好 2 个坐标）
    - `maxLength`（数字）：最大数组长度（2，表示恰好 2 个坐标）

```json
{
  "type": "array",
  "description": "质量数据点作为坐标数组",
  "required": true,
  "items": {
    "name": "point",
    "type": "array",
    "items": {
      "name": "coordinate",
      "type": "number"
    },
    "constraints": {
      "minLength": 2,
      "maxLength": 2
    }
  }
}
```

**数据映射** 对于坐标：
- `dataMapping`（对象）：将坐标数据映射到呈现格式的配置
  - `coordinateFields`（数组）：坐标轴的字段名称数组，`["x", "y"]` 映射到 x 和 y 坐标

```json
{
  "dataMapping": {
    "coordinateFields": ["x", "y"]
  }
}
```
## 验证和错误处理

### 1\. Schema 验证

```typescript
const validation = DataSourceSchemaValidator.validate(data, schema);
if (!validation.isValid) {
  console.error('Schema 验证失败:', validation.errors);
  // 处理验证错误
}
```
### 2\. 数据质量检查

数据质量检查在数据源的 `validation` 部分定义。此示例展示了强制执行最小/最大数据点和必需字段的验证规则。

**字段说明**：
- `validation`（对象）：数据质量验证配置
  - `minDataPoints`（数字）：数据集中所需的最小数据点数（1 表示至少一个数据点）
  - `maxDataPoints`（数字）：数据集中允许的最大数据点数（100 表示不超过 100 个数据点）
  - `requiredFields`（数组）：数据中必须存在的字段名称列表，如果缺少任何字段，验证将失败

```json
{
  "validation": {
    "minDataPoints": 1,
    "maxDataPoints": 100,
    "requiredFields": ["time", "flightCount"]
  }
}
```

这些规则在数据转换期间强制执行，如果违反可能会触发警告或错误。

### 3\. 回退策略

```typescript
// 1. 尝试使用 schema 验证
if (adapter.validateData(data, schema)) {
  return adapter.adapt(data, format, { schema });
}

// 2. 回退到自动检测
return adapter.adapt(data, format, { autoDetect: true });

// 3. 回退到传统转换
return legacyConverter.convert(data, format);
```
## Schema 驱动架构的优势

### 1\. 类型安全

- **编译时验证**数据结构
- **运行时类型检查**防止错误
- **IDE 中的 IntelliSense 支持**

### 2\. 性能

- **基于已知结构的优化转换**
- **早期验证**防止不必要的处理
- **已验证数据结构的缓存**

### 3\. 开发体验

- **自文档化**的数据契约
- **验证失败时的清晰错误消息**
- **使用结构化验证报告轻松调试**

### 4\. 可维护性

- **数据源的集中式 schema 定义**
- **Schema 变更的版本控制**
- **通过 schema 演进实现向后兼容**

## 迁移策略

### 1\. 传统支持

```typescript
// 现有仪表板继续工作
const legacyConfig = loadLegacyDashboard();
const enhancedConfig = SchemaMigration.migrateLegacyConfig(legacyConfig);
```
### 2\. 渐进式采用

```typescript
// 逐步添加 schemas
if (config.dataSchema) {
  // 使用增强验证
  return enhancedAdapter.adapt(data, format, { schema: config.dataSchema });
} else {
  // 回退到传统方法
  return legacyAdapter.adapt(data, format);
}
```
### 3\. Schema 推断

```typescript
// 从样本数据自动推断 schemas
const inferredSchema = SchemaInference.inferFromData(sampleData);
const validation = DataSourceSchemaValidator.validate(data, inferredSchema);
```
## 最佳实践

### 1\. Schema 设计

- **保持 schemas 简单**且专注
- **使用描述性字段名**和描述
- **定义约束**用于数据验证
- **对 schemas 进行版本控制**以实现兼容性

### 2\. 验证策略

- **在数据管道早期验证**
- **为验证失败提供清晰的错误消息**
- **实现回退策略**以提高健壮性
- **记录验证结果**以便调试

### 3\. 性能考虑

- **缓存已验证的 schemas**以避免重复验证
- **对大型数据集使用延迟验证**
- **为流式数据实现增量验证**
- **分析验证性能**并根据需要进行优化

## 未来增强

### 1\. 高级验证

- **跨字段验证**（例如，xAxis.length === yAxis.length）
- **自定义验证函数**用于复杂业务规则
- **流式数据源的实时验证**

### 2\. Schema 演进

- **Schema 变更的向后兼容性**
- **Schema 更新的迁移工具**
- **Schema 定义的版本管理**

### 3\. 性能优化

- **Schema 编译**以加快验证速度
- **大型数据集的并行验证**
- **实时更新的增量验证**

这种 schema 驱动的架构为数据呈现（视觉、音频、交互式和其他模式）提供了强大的基础，具有类型安全、验证和智能转换能力。Schema
系统是模式无关的，支持图表、GIS、3D 模型、音频声音化以及未来的呈现方法。

---

## 仪表板 JSON Schema 组件

仪表板 JSON Schema 由多个组件组成，这些组件协同工作以定义完整的仪表板配置。每个组件都有自己的结构和用途。

### 1\. 元数据配置

**metadata.json**：包含仪表板元数据，如标题、描述、作者和标签。

**字段描述**：
- `title`（字符串，必需）：仪表板标题（1-100 个字符）
- `description`（字符串，可选）：仪表板描述（最多 500 个字符）
- `createdAt`（字符串，必需）：创建时间戳，ISO 8601 格式（例如："2024-10-20T00:00:00.000Z"）
- `updatedAt`（字符串，可选）：最后更新时间戳，ISO 8601 格式
- `author`（字符串，可选）：仪表板作者名称（最多 100 个字符）
- `tags`（数组，可选）：用于分类的标签字符串数组（最多 10 个标签，每个最多 50 个字符，唯一项）

```json
{
  "title": "西安国际机场",
  "description": "Xi'an International Airport - Real-time monitoring of runway operations and airport metrics",
  "createdAt": "2024-10-20T00:00:00.000Z",
  "updatedAt": "2024-12-19T00:00:00.000Z",
  "author": "DataViva Team",
  "tags": [
    "airport",
    "runway",
    "aviation",
    "real-time",
    "monitoring",
    "3d",
    "gis"
  ]
}
```

### 2\. 导航配置

**navigation.json**：定义用户如何在仪表板页面之间导航。

**字段描述**：
- `type`（字符串，必需）：导航类型，可选值：`"tabs"`、`"sidebar"`、`"breadcrumb"`、`"dropdown"`、`"none"`、`"buttons"`
- `position`（字符串或对象，必需）：导航位置，可以是字符串（`"top"`、`"left"`、`"right"`、`"bottom"`）或位置对象
- `defaultPage`（字符串，必需）：仪表板加载时显示的默认页面 ID（最少 1 个字符）
- `persistState`（布尔值，可选）：是否在会话之间持久化导航状态（默认：false）
- `animation`（对象，可选）：页面过渡动画配置
  - `type`（字符串）：动画类型，可选值：`"slide"`、`"fade"`、`"zoom"`、`"none"`（默认："slide"）
  - `duration`（数字）：动画持续时间（毫秒）（0-5000，默认：300）

```json
{
  "type": "none",
  "position": "top",
  "defaultPage": "overview"
}
```

### 3\. 头部配置

**header.json**：配置仪表板头部，包括标题、徽标和导航元素。

**字段描述**：
- `showTitle`（布尔值）：是否显示仪表板标题
- `showDescription`（布尔值）：是否显示仪表板描述
- `showLogo`（布尔值）：是否显示徽标
- `logo`（对象，可选）：徽标配置
  - `src`（字符串）：徽标图像源路径
  - `alt`（字符串）：徽标的替代文本
  - `position`（对象）：徽标定位配置
    - `position`（字符串）：CSS position 值（例如："absolute"）
    - `left`、`top`、`right`、`bottom`（字符串）：CSS 定位值
    - `width`、`height`（字符串）：CSS 尺寸值
  - `style`（对象）：徽标的其他 CSS 样式
- `position`（对象）：头部在网格布局中的位置
  - `gridColumn`（对象）：网格列跨度
    - `start`（数字）：起始列（从 1 开始）
    - `end`（数字）：结束列（不包含）
  - `gridRow`（对象）：网格行跨度
    - `start`（数字）：起始行（从 1 开始）
    - `end`（数字）：结束行（不包含）
  - `zIndex`（数字）：CSS z-index 值
- `gridColumns`（数字）：头部布局的网格列数
- `gridRows`（数字）：头部布局的网格行数
- `gap`（字符串）：头部元素之间的间距（CSS 值）
- `titlePosition`（字符串）：标题位置（例如："center"、"left"、"right"）
- `descriptionPosition`（对象，可选）：描述在网格中的位置
- `children`（数组，可选）：头部内的子组件（例如，导航插件）

```json
{
  "showTitle": true,
  "showDescription": false,
  "showLogo": true,
  "logo": {
    "src": "/logo.png",
    "alt": "DataViva Logo",
    "position": {
      "position": "absolute",
      "left": "16px",
      "top": "50%",
      "height": "100%",
      "width": "auto"
    },
    "style": {
      "height": "40px",
      "maxHeight": "100%",
      "objectFit": "contain",
      "transform": "translateY(-50%)"
    }
  },
  "position": {
    "gridColumn": {
      "start": 1,
      "end": 13
    },
    "gridRow": {
      "start": 1,
      "end": 2
    },
    "zIndex": 20
  },
  "gridColumns": 12,
  "gridRows": 1,
  "gap": "8px",
  "titlePosition": "center"
}
```

### 4\. 布局配置

**layout.json**：定义仪表板的全局网格布局系统。

**字段描述**：
- `type`（字符串）：布局类型，通常是 `"grid"` 用于 CSS Grid 布局
- `grid`（对象）：网格配置
  - `columns`（数字）：网格列数（例如，12 表示 12 列网格）
  - `rows`（数字或字符串）：网格行数或 `"auto"` 表示自动行
  - `gap`（字符串）：网格项之间的间距（CSS 值，例如："12px"）
  - `showGrid`（布尔值）：是否显示网格线用于调试（默认：false）
  - `gridColor`（字符串）：当 `showGrid` 为 true 时网格线的颜色（CSS 颜色值）

```json
{
  "type": "grid",
  "grid": {
    "columns": 12,
    "rows": 24,
    "gap": "12px",
    "showGrid": false,
    "gridColor": "rgba(255, 0, 0, 0.50)"
  }
}
```

### 5\. 全局背景配置

**globalBackground.json**：配置全局背景元素，通常是跨越整个仪表板的 GIS 地图或 3D 场景。

**字段描述**：
- `type`（字符串）：背景类型，通常是 `"map"` 用于 GIS 背景
- `pluginId`（字符串）：插件标识符，通常是 `"gis"` 用于 GIS 插件
- `version`（字符串）：插件版本
- `config`（对象）：插件特定配置
  - `title`（字符串，可选）：背景标题
  - `showHeader`（布尔值）：是否显示插件头部
  - `initialView`（对象）：初始相机/视图位置
    - `longitude`（数字）：经度坐标
    - `latitude`（数字）：纬度坐标
    - `height`（数字）：相机高度（米）
    - `heading`（数字）：相机朝向（度，0-360）
    - `pitch`（数字）：相机俯仰角（度，-90 到 90）
    - `roll`（数字）：相机翻滚角（度）
    - `range`（数字）：相机范围/距离
  - `terrain`（对象，可选）：地形提供者配置
    - `provider`（字符串）：地形提供者类型（例如："ellipsoid"）
  - `coordinateSystem`（字符串）：坐标系标识符（例如："GCJ02"）
  - `masking`（对象，可选）：非矩形背景的遮罩配置
    - `enabled`（布尔值）：是否启用遮罩
    - `type`（字符串）：遮罩类型（例如："inverse"）
    - `polygon`（数组）：定义遮罩多边形的坐标点数组
      - 每个点包含 `longitude` 和 `latitude`（数字）
    - `backgroundColor`（字符串）：遮罩区域的背景颜色
    - `backgroundAlpha`（数字）：背景不透明度（0-1）
    - `edgeColor`（字符串）：遮罩边界的边缘颜色
    - `edgeWidth`（数字）：边缘宽度（像素）

```json
{
  "type": "map",
  "pluginId": "gis",
  "version": "1.0.0",
  "config": {
    "title": "Global Factory Map",
    "showHeader": false,
    "initialView": {
      "longitude": 108.765245,
      "latitude": 34.44044,
      "height": 4000,
      "heading": 0,
      "pitch": -45,
      "roll": 0,
      "range": 0
    },
    "terrain": {
      "provider": "ellipsoid"
    },
    "coordinateSystem": "GCJ02"
  }
}
```

### 6\. 错误处理配置

**errorHandling.json**：定义仪表板如何处理错误和回退策略。

**字段描述**：
- `onPluginError`（字符串）：错误处理策略，可选值：`"fallback"`、`"hide"`、`"show"`、`"retry"`
- `fallbackPlugins`（对象，可选）：发生错误时插件 ID 到回退插件 ID 的映射
  - 键是插件 ID（例如：`"echarts"`）
  - 值是回退插件 ID（例如：`"table"`）
- `retryAttempts`（数字，可选）：放弃前的重试次数（默认：0）

```json
{
  "onPluginError": "fallback",
  "fallbackPlugins": {
    "echarts": "table",
    "gis": "panel"
  },
  "retryAttempts": 3
}
```

### 7\. 主题配置

**theme 文件**：主题配置可以拆分为多个文件或在单个文件中定义。常见的主题文件包括：

- `theme-tokens.json`：颜色令牌、排版、间距值
- `theme-common-styles.json`：通用 CSS 样式和工具
- `theme-backgrounds.json`：背景图案和渐变

**字段描述**（用于主题令牌）：
- `variables`（对象）：CSS 变量定义
  - 键是变量名称（例如：`"primaryColor"`、`"backgroundColor"`）
  - 值是 CSS 值（字符串）
- `tokens`（对象）：按类别组织的设计令牌
  - `colors`（对象）：调色板定义
  - `typography`（对象）：字体和文本样式定义
  - `spacing`（对象）：间距比例定义
  - `shadows`（对象）：阴影定义
  - `borders`（对象）：边框样式定义

### 8\. 页面配置

**pages/[page-name].json**：每个页面文件定义一个仪表板页面及其布局和插件。

**字段描述**：
- `id`（字符串，必需）：唯一页面标识符
- `title`（字符串，可选）：页面标题
- `description`（字符串，可选）：页面描述
- `icon`（字符串，可选）：页面图标（表情符号或图标标识符）
- `order`（数字，可选）：导航中的显示顺序
- `layout`（对象，可选）：页面特定布局配置
  - `type`（字符串）：布局类型（例如：`"grid"`）
  - `columns`（数字）：网格列数
  - `rows`（数字或字符串）：网格行数或 `"auto"`
  - `gap`（字符串）：网格项之间的间距
- `plugins`（数组，必需）：此页面上的插件实例数组
  - 每个插件对象包含：
    - `id`（字符串）：唯一插件实例标识符
    - `type`（字符串）：插件类型类别（`"visualization"`、`"control"` 等）
    - `pluginId`（字符串）：插件类型标识符（例如：`"echarts"`、`"gis"`、`"panel"`）
    - `dataSource`（字符串，可选）：数据源 ID 的引用
    - `position`（对象）：插件在网格布局中的位置
      - `gridColumn`（对象）：列跨度（`start`、`end`）
      - `gridRow`（对象）：行跨度（`start`、`end`）
    - `styles`（对象，可选）：自定义 CSS 样式
    - `config`（对象）：插件特定配置

```json
{
  "id": "overview-2",
  "title": "跑道运营监控 (副本)",
  "description": "Runway operations monitoring and airport metrics (Copy)",
  "icon": "📊",
  "order": 2,
  "plugins": [
    {
      "id": "gis-view-switcher-2",
      "type": "control",
      "pluginId": "button-group",
      "position": {
        "gridColumn": {
          "start": 5,
          "end": 9
        },
        "gridRow": {
          "start": 3,
          "end": 4
        }
      },
      "config": {
        "buttons": [
          {
            "id": "view-initial-position-2",
            "label": "返回初始位置",
            "icon": "🏠",
            "action": "event",
            "eventName": "gis:camera:lookAt"
          }
        ]
      }
    }
  ]
}
```

