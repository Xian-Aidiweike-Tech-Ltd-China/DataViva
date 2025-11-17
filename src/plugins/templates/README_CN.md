# 插件开发指南

本指南为第三方开发者提供创建数据可视化平台插件的全面指导。

## 目录

1. [插件架构概述](#插件架构概述)
2. [插件类型](#插件类型)
3. [开始使用](#开始使用)
4. [插件模板](#插件模板)
5. [插件开发](#插件开发)
6. [测试](#测试)
7. [打包](#打包)
8. [最佳实践](#最佳实践)
9. [故障排除](#故障排除)

## 插件架构概述

平台采用基于插件的架构，允许第三方开发者通过以下方式扩展功能：

- **展示插件**：渲染视觉（图表、地图、表格）、听觉（文本转语音、音频警报）、触觉（振动、触觉反馈）和其他展示形式
- **数据源插件**：从各种来源获取和转换数据
- **工具插件**：提供辅助函数和工具

### 基类

所有插件必须继承以下基类之一：

- `BasePlugin`：用于数据源和工具插件
- `BasePresentationPlugin`：用于展示插件（继承自 BasePlugin）

### 必需方法

每个插件必须实现这些方法：

```typescript
async initialize(config?: any): Promise<void>
async render(container: HTMLElement, data: any, config?: any): Promise<void>
async update(data: any, config?: any): Promise<void>
async destroy(): Promise<void>
```

展示插件还必须实现：

```typescript
resize(): void
setTheme(theme: string | object): void
```

## 插件类型

### 展示插件

展示插件在仪表板中以各种形式（视觉、听觉、触觉等）渲染数据。它们继承 `BasePresentationPlugin` 并必须实现所有必需方法。

**支持的类型：**
- `chart`：图表和图形
- `map`：地图和地理可视化
- `table`：数据表格
- `kpi`：关键绩效指标
- `ai-insight`：AI 驱动的洞察
- `vr-scene`：虚拟现实场景
- `control`：控制面板
- `navigation`：导航组件

### 数据源插件

数据源插件获取数据并提供给展示插件。它们继承 `BasePlugin` 通常不渲染 UI。

**常见功能：**
- `fetch-data`：从外部源检索数据
- `transform-data`：转换数据格式
- `cache-data`：缓存数据以提高性能
- `real-time-updates`：提供实时数据更新
- `polling`：轮询数据变化

## 开始使用

### 先决条件

- Node.js 16+ 和 npm/yarn
- TypeScript 4.0+
- Vue.js 3 基础知识（用于可视化插件）

### 项目结构

```
my-plugin/
├── src/
│   ├── index.ts          # 主插件文件
│   ├── components/       # Vue 组件（用于可视化插件）
│   │   └── index.ts      # 组件导出
│   ├── utils/            # 工具函数
│   │   └── index.ts      # 工具导出
│   ├── types/            # TypeScript 类型定义
│   │   └── index.ts      # 类型导出
│   └── schemas/          # JSON Schema 定义
│       └── index.ts      # Schema 导出
├── tests/
│   └── index.test.ts     # 插件测试
├── package.json          # 插件元数据
├── tsconfig.json         # TypeScript 配置
└── README.md            # 插件文档
```

### 安装

1. 从 `src/plugins/templates/` 复制适当的模板
2. 更新插件名称和元数据
3. 安装依赖：`npm install`
4. 开始开发：`npm run dev`

## 插件模板

平台提供两个模板来帮助您开始：

### 可视化插件模板

位置：`src/plugins/templates/visualization-plugin-template/`

**功能：**
- 完整的插件结构
- 实现所有必需方法
- 示例渲染逻辑
- 主题支持
- 调整大小处理

### 数据源插件模板

位置：`src/plugins/templates/data-source-plugin-template/`

**功能：**
- 完整的插件结构
- 数据获取方法
- Schema 推断
- 数据转换
- 连接测试

## 插件开发

### 1. 插件元数据

定义插件的元数据，包含所有必需字段：

```typescript
readonly metadata: PluginMetadata = {
  id: 'my-plugin',
  name: '我的插件',
  version: '1.0.0',
  type: 'chart' as PluginType,
  description: '插件描述',
  author: '您的姓名',
  category: 'presentation' as const,
  capabilities: ['render', 'update', 'resize'],
  platformVersion: '1.0.0',
  configSchema: {
    type: 'object',
    properties: {
      // 定义配置 schema
    }
  }
};
```

**必需字段：**
- `id`：唯一插件标识符（小写，仅使用连字符）
- `name`：显示名称
- `version`：语义版本（例如 "1.0.0"）
- `type`：插件类型（chart、map、table 等）
- `description`：插件描述
- `author`：插件作者
- `category`：插件类别（visualization、data-source、utility）
- `capabilities`：支持的功能数组
- `platformVersion`：平台版本兼容性
- `configSchema`：用于配置验证的 JSON Schema

### 2. 配置 Schema

使用 JSON Schema 定义插件配置，并进行适当的验证：

```typescript
// 在 schemas/MyPluginSchema.ts 中
export const MY_PLUGIN_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: '插件标题',
      default: '我的插件'
    },
    data: {
      type: 'array',
      description: '要显示的数据',
      items: {
        type: 'object',
        additionalProperties: true
      }
    },
    styles: {
      type: 'object',
      properties: {
        backgroundColor: { type: 'string' },
        color: { type: 'string' },
        fontSize: { type: 'string' }
      }
    }
  },
  required: ['data'],
  additionalProperties: false
};

// 验证函数
export function validateMyPluginConfig(config: any): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!config.data || !Array.isArray(config.data)) {
    errors.push('数据必须是数组');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}
```

### 3. 插件状态

为插件状态添加私有属性：

```typescript
private container?: HTMLElement;
private config: any = {};
private isInitialized: boolean = false;
private isRendered: boolean = false;
private currentData?: any;
```

**状态管理：**
- 使用 `this.container` 存储 DOM 容器
- 使用 `this.config` 存储当前配置
- 使用 `this.currentData` 存储当前数据
- 使用布尔标志跟踪插件状态

### 4. 方法实现

实现所有必需方法，并进行适当的错误处理：

```typescript
async initialize(config?: any): Promise<void> {
  try {
    this.config = { ...this.getDefaultConfig(), ...config };
    this.isInitialized = true;
    console.log(`[${this.metadata.id}] 插件已初始化`);
  } catch (error) {
    console.error(`[${this.metadata.id}] 初始化失败:`, error);
    throw error;
  }
}

async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  try {
    if (!container) {
      throw new Error('需要容器元素');
    }
    
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    this.setData(data);
    
    // 清空容器
    container.innerHTML = '';
    
    // 在这里渲染您的插件 UI
    // 对于 Vue 组件，使用 createApp 和 mount
    // 对于 HTML，使用 container.innerHTML
    
    this.isRendered = true;
    console.log(`[${this.metadata.id}] 插件已渲染`);
  } catch (error) {
    console.error(`[${this.metadata.id}] 渲染失败:`, error);
    throw error;
  }
}

async update(data: any, config?: any): Promise<void> {
  try {
    if (config) {
      this.setConfig({ ...this.getConfig(), ...config });
    }
    if (data) {
      this.setData(data);
    }
    
    // 在这里更新您的插件 UI
    console.log(`[${this.metadata.id}] 插件已更新`);
  } catch (error) {
    console.error(`[${this.metadata.id}] 更新失败:`, error);
    throw error;
  }
}

async destroy(): Promise<void> {
  try {
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.isRendered = false;
    this.isInitialized = false;
    console.log(`[${this.metadata.id}] 插件已销毁`);
  } catch (error) {
    console.error(`[${this.metadata.id}] 销毁失败:`, error);
    throw error;
  }
}
```

### 5. 错误处理

始终将代码包装在 try-catch 块中：

```typescript
try {
  // 您的代码在这里
} catch (error) {
  console.error(`[${this.metadata.id}] 错误:`, error);
  throw error;
}
```

## 测试

### 单元测试

为您的插件创建测试：

```typescript
import MyPlugin from '../src/index';

describe('MyPlugin', () => {
  let plugin: MyPlugin;

  beforeEach(() => {
    plugin = new MyPlugin();
  });

  it('应该正确初始化', async () => {
    await plugin.initialize({ title: '测试' });
    expect(plugin.getConfig().title).toBe('测试');
  });

  it('应该无错误渲染', async () => {
    const container = document.createElement('div');
    await plugin.render(container, []);
    expect(container.children.length).toBeGreaterThan(0);
  });
});
```

### 集成测试

在平台中测试您的插件：

1. 将您的插件复制到平台的插件目录
2. 在平台中注册插件
3. 在仪表板中测试

## 打包

### 构建过程

1. 构建您的插件：`npm run build`
2. 打包分发：`npm run pack`

### 分发

将您的插件打包为 npm 包：

```json
{
  "name": "my-visualization-plugin",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "dependencies": {
    "visualization-platform": "^1.0.0"
  }
}
```

## 最佳实践

### 1. 代码组织

**结构化插件组织：**
```
src/
├── index.ts              # 主插件文件
├── components/           # Vue 组件
│   ├── MyComponent.vue   # Vue 组件
│   └── index.ts          # 组件导出
├── utils/                # 工具函数
│   ├── MyUtils.ts        # 工具函数
│   └── index.ts          # 工具导出
├── types/                # TypeScript 类型
│   ├── MyTypes.ts        # 类型定义
│   └── index.ts          # 类型导出
└── schemas/              # JSON Schema 定义
    ├── MySchema.ts       # Schema 定义
    └── index.ts          # Schema 导出
```

**最佳实践：**
- 保持插件专注于单一职责
- 使用 TypeScript 确保类型安全
- 遵循平台的编码约定
- 将代码组织成逻辑模块
- 通过 index.ts 文件导出所有内容

### 2. 性能

- 在 `destroy()` 中实现适当的清理
- 使用高效的数据结构
- 避免内存泄漏

### 3. 错误处理

- 始终优雅地处理错误
- 提供有意义的错误消息
- 记录错误以便调试

### 4. 配置

- 提供合理的默认值
- 验证配置输入
- 记录所有配置选项

### 5. Vue 组件集成

**用于带 Vue 组件的可视化插件：**

```typescript
// 在 render 方法中
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  const { createApp, h } = await import('vue');
  const MyComponent = await import('./components/MyComponent.vue');
  
  // 创建 Vue 应用并正确绑定上下文
  const self = this;
  const app = createApp({
    render() {
      return h(MyComponent.default, {
        config: self.getConfig(),
        data: data,
        onEvent: (eventData: any) => {
          self.handleEvent(eventData);
        }
      });
    }
  });
  
  app.mount(container);
}
```

**组件结构：**
```vue
<!-- MyComponent.vue -->
<template>
  <div class="my-component">
    <!-- 您的组件模板 -->
  </div>
</template>

<script setup lang="ts">
import { defineProps, defineEmits } from 'vue';

const props = defineProps<{
  config: any;
  data: any;
}>();

const emit = defineEmits<{
  event: [data: any];
}>();

// 组件逻辑在这里
</script>
```

### 6. 无障碍性

- 支持键盘导航
- 提供 ARIA 标签
- 确保颜色对比度

### 7. GIS 插件开发

**用于带 CesiumJS 的 GIS/地图插件：**

```typescript
// GIS 插件结构示例
export default class MyGisPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-gis-plugin',
    name: '我的 GIS 插件',
    version: '1.0.0',
    type: 'map' as PluginType,
    description: '带 CesiumJS 的 GIS 插件',
    author: '开发者',
    category: 'presentation' as const,
    capabilities: ['render', 'update', 'resize'],
    platformVersion: '1.0.0',
    configSchema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        initialView: {
          type: 'object',
          properties: {
            longitude: { type: 'number' },
            latitude: { type: 'number' },
            height: { type: 'number' },
            coordinateSystem: { 
              type: 'string', 
              enum: ['WGS84', 'GCJ02', 'BD09'],
              default: 'WGS84'
            }
          }
        },
        entities: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              type: { type: 'string' },
              position: {
                type: 'object',
                properties: {
                  longitude: { type: 'number' },
                  latitude: { type: 'number' },
                  height: { type: 'number' },
                  coordinateSystem: { type: 'string' }
                }
              }
            }
          }
        }
      }
    }
  };

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    const { createApp, h } = await import('vue');
    const CesiumMap = await import('./components/CesiumMap.vue');
    
    const self = this;
    const app = createApp({
      render() {
        return h(CesiumMap.default, {
          config: {
            options: {
              accessToken: self.getConfig().accessToken,
              camera: {
                position: self.getConfig().initialView
              },
              entities: self.getConfig().entities || []
            }
          }
        });
      }
    });
    
    app.mount(container);
  }
}
```

**坐标系支持：**
- **WGS84**：标准 GPS 坐标（CesiumJS 使用）
- **GCJ-02**：中国坐标系（火星坐标）
- **BD-09**：百度坐标系

**坐标转换：**
```typescript
// 使用 coordtransform 包进行坐标转换
import * as coordtransform from 'coordtransform';

// 将 GCJ-02 转换为 WGS84
const [wgs84Lng, wgs84Lat] = coordtransform.gcj02towgs84(longitude, latitude);

// 将 BD-09 转换为 WGS84
const [wgs84Lng, wgs84Lat] = coordtransform.bd09towgs84(longitude, latitude);
```

**3D 模型支持：**
- **Cesium 原生**：glTF、GLB 格式
- **Three.js 集成**：OBJ、STL、FBX、COLLADA、PLY、3DS、AWD、BVH、G-Code、MD2、MMD、PDB、PRWM、SEA3D、VRML、X3D、IFC

### 8. TypeScript 最佳实践

**类型安全：**
```typescript
// 使用适当的类型定义
interface MyPluginConfig {
  title: string;
  data: any[];
  styles?: {
    backgroundColor?: string;
    color?: string;
  };
}

// 对动态属性使用类型断言
const color = (Cesium.Color as any)[colorName] || Cesium.Color.RED;

// 正确转换 DOM 元素
(viewer.value.cesiumWidget.creditContainer as HTMLElement).style.display = 'none';

// 对复杂的第三方库使用 any 类型
const options: any = {
  // 不匹配 TypeScript 定义的 Cesium 选项
};
```

**常见 TypeScript 问题：**
- **动态属性访问**：对动态属性访问使用 `(Object as any)[property]`
- **第三方库类型**：对复杂库对象使用 `as any`
- **DOM 元素转换**：对样式属性转换为 `HTMLElement`
- **可选链**：使用 `?.` 进行安全属性访问
- **类型守卫**：在使用属性前检查类型

### 9. 无障碍性

- 支持键盘导航
- 提供 ARIA 标签
- 确保颜色对比度

## 最近更新和修复

### 插件系统改进 (v1.2.0)

**修复的问题：**
- ✅ 插件加载错误（"插件包必须包含清单"）
- ✅ 表格插件宽度验证（现在支持数字和百分比值）
- ✅ GIS 插件 Vue 组件中的上下文绑定问题
- ✅ Vue 模板编译问题
- ✅ 插件元数据验证错误
- ✅ CesiumMap.vue 中的 TypeScript 编译错误
- ✅ GIS 插件中的相机定位问题
- ✅ 与 coordtransform 包的坐标转换集成

**新功能：**
- ✅ 增强的表格样式，完全支持仪表板主题
- ✅ 改进的错误处理和调试
- ✅ 更好的 TypeScript 类型安全
- ✅ 结构化插件组织（components/、utils/、types/、schemas/）
- ✅ 带 CesiumJS 集成和 3D 模型支持的 GIS 插件
- ✅ 坐标系转换（WGS84、GCJ-02、BD-09）
- ✅ 混合 3D 模型加载（CesiumJS + Three.js）
- ✅ 增强的相机定位和实体管理

**破坏性更改：**
- 插件元数据现在需要 `category` 和 `platformVersion` 字段
- 配置验证现在更严格
- 插件结构遵循新的组织模式
- GIS 插件需要适当的坐标系规范

## 故障排除

### 常见问题

**插件未加载：**
- 检查是否实现了所有必需方法
- 验证插件继承了正确的基类
- 确保适当的错误处理
- 验证元数据包含 `category` 和 `platformVersion` 字段

**类型错误：**
- 导入所有必需类型
- 使用适当的 TypeScript 语法
- 检查类型定义
- 确保对动态属性进行适当的类型断言
- 对动态属性访问使用 `(Object as any)[property]`
- 对样式属性将 DOM 元素转换为 `HTMLElement`

**运行时错误：**
- 添加适当的错误处理
- 检查 null/undefined 值
- 验证输入参数
- 在 Vue 组件中使用适当的上下文绑定
- 处理坐标转换错误
- 验证相机定位参数

**配置验证错误：**
- 确保提供了所有必需字段
- 检查数据类型是否匹配 schema 定义
- 使用适当的验证函数
- 验证坐标系规范
- 检查相机位置坐标是否为有效数字

### 调试

启用调试日志：

```typescript
console.log(`[${this.metadata.id}] 调试消息`);
```

使用浏览器开发工具检查：
- DOM 元素
- 网络请求
- 控制台错误

### 获取帮助

- 查看平台文档
- 查看现有插件示例
- 联系平台团队获取支持

## 示例

### 简单图表插件

```typescript
export default class SimpleChartPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-chart',
    name: '简单图表',
    version: '1.0.0',
    type: 'chart' as PluginType,
    description: '一个简单的图表插件',
    author: '开发者',
    capabilities: ['render', 'update', 'resize'],
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: '图表' },
        data: { type: 'array' }
      },
      required: ['data']
    }
  };

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    container.innerHTML = `
      <div class="chart-container">
        <h3>${this.getConfig().title}</h3>
        <div class="chart-content">
          ${JSON.stringify(data)}
        </div>
      </div>
    `;
  }

  // ... 实现其他必需方法
}
```

### API 数据源插件

```typescript
export default class ApiDataSourcePlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'api-data-source',
    name: 'API 数据源',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: '从 REST API 获取数据',
    author: '开发者',
    capabilities: ['fetch-data', 'transform-data'],
    configSchema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        headers: { type: 'object' }
      },
      required: ['url']
    }
  };

  async fetchData(query?: any): Promise<UnifiedDataResponse> {
    try {
      const response = await fetch(this.getConfig().url, {
        headers: this.getConfig().headers
      });
      const data = await response.json();
      
      return {
        data,
        metadata: {
          source: this.getConfig().url,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      return {
        data: [],
        metadata: {
          source: this.getConfig().url,
          timestamp: Date.now()
        },
        errors: [error.message]
      };
    }
  }

  // ... 实现其他必需方法
}
```

## 结论

本指南提供了创建数据可视化平台插件所需的一切。从模板开始，遵循最佳实践，需要帮助时不要犹豫。

祝插件开发愉快！
