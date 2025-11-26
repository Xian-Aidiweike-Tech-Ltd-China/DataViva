# 插件文档

## 目录

1. [概述](#概述)
2. [可视化插件](#可视化插件)
   - [ECharts 插件](#echarts-插件)
   - [表格插件](#表格插件)
   - [GIS 插件](#gis-插件)
   - [面板插件](#面板插件)
   - [卡片插件](#卡片插件)
   - [按钮组插件](#按钮组插件)
   - [模态框插件](#模态框插件)
3. [数据源插件](#数据源插件)
   - [HTTP API 插件](#http-api-插件)
   - [静态数据插件](#静态数据插件)
4. [插件架构](#插件架构)
5. [插件主题贡献](#插件主题贡献)
6. [通用模式](#通用模式)
7. [最佳实践](#最佳实践)

---

## 概述

平台提供了一套全面的内置插件，分为两个主要类别：

- **可视化插件**：将数据渲染为图表、表格、地图和 UI 组件
- **数据源插件**：从各种源获取和提供数据

所有插件遵循相同的架构，可以由第三方开发者扩展或替换。

---

## 可视化插件

### ECharts 插件

**插件 ID**：`echarts`  
**类型**：`chart`  
**类别**：`visualization`  
**版本**：`0.1.0`

#### 描述

基于 Apache ECharts 的强大图表可视化插件，支持所有图表类型，包括折线图、柱状图、饼图、散点图、雷达图、仪表盘等。

#### 功能特性

- ✅ **所有图表类型**：折线图、柱状图、饼图、散点图、雷达图、仪表盘、热力图等
- ✅ **交互式图表**：缩放、平移、刷选、数据缩放、图例交互
- ✅ **实时更新**：高效的数据更新，无需完全重新渲染
- ✅ **响应式**：自动处理调整大小和容器适配
- ✅ **主题**：支持自定义 ECharts 主题
- ✅ **数据绑定**：从数据源自动映射数据
- ✅ **导出**：将图表导出为图片（PNG/JPG）
- ✅ **加载动画**：内置加载状态

#### 能力

- `render` - 渲染图表
- `update` - 更新图表数据/配置
- `resize` - 处理容器调整大小
- `interactive` - 用户交互（点击、缩放等）
- `export` - 将图表导出为图片

#### 配置架构

```typescript
{
  options: object;          // ECharts 配置选项（必需）
  theme?: string;          // 图表主题名称（默认：'default'）
  renderer?: 'canvas' | 'svg';  // 渲染器类型（默认：'canvas'）
  responsive?: boolean;    // 启用响应式图表（默认：true）
}
```

#### 使用示例

**基本折线图**：
```json
{
  "id": "line-chart",
  "pluginId": "echarts",
  "type": "chart",
  "config": {
    "options": {
      "title": { "text": "温度趋势" },
      "tooltip": { "trigger": "axis" },
      "xAxis": {
        "type": "category",
        "data": ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
      },
      "yAxis": { "type": "value" },
      "series": [{
        "name": "温度",
        "type": "line",
        "data": [20, 22, 21, 25, 23, 24, 22]
      }]
    }
  }
}
```

**柱状图**：
```json
{
  "id": "bar-chart",
  "pluginId": "echarts",
  "config": {
    "options": {
      "xAxis": {
        "type": "category",
        "data": ["产品A", "产品B", "产品C"]
      },
      "yAxis": { "type": "value" },
      "series": [{
        "type": "bar",
        "data": [120, 200, 150]
      }]
    }
  }
}
```

**饼图**：
```json
{
  "id": "pie-chart",
  "pluginId": "echarts",
  "config": {
    "options": {
      "tooltip": { "trigger": "item" },
      "series": [{
        "type": "pie",
        "radius": "50%",
        "data": [
          { "value": 1048, "name": "搜索引擎" },
          { "value": 735, "name": "直接访问" },
          { "value": 580, "name": "邮件营销" }
        ]
      }]
    }
  }
}
```ts

#### 支持的图表类型

- **折线图**：基础、平滑、阶梯、面积
- **柱状图**：水平、垂直、堆叠、瀑布
- **饼图**：环形、玫瑰、多饼
- **散点图**：气泡、多系列
- **雷达图**：多维度雷达
- **仪表盘**：速度表、温度计
- **热力图**：2D 热力图、日历热力图
- **树图**：树、矩形树图
- **关系图**：网络图
- **箱线图**：统计箱线图
- **K线图**：OHLC 图表
- **平行坐标**：平行坐标图
- **桑基图**：流程图
- **漏斗图**：漏斗图
- **3D 图表**：3D 散点、3D 曲面

#### API 方法

- `initialize(config)`: 使用配置初始化插件
- `render(container, data, config)`: 渲染图表
- `update(data, config)`: 使用新数据/配置更新图表
- `resize()`: 处理容器调整大小
- `destroy()`: 清理并销毁插件
- `setTheme(theme)`: 应用 ECharts 主题

---

### 表格插件

**插件 ID**：`table`  
**类型**：`table`  
**类别**：`visualization`  
**版本**：`0.1.0`

#### 描述

使用 Naive UI 构建的强大数据表格可视化插件，具有排序、过滤、分页和完全自定义功能。

#### 功能特性

- ✅ **数据排序**：单列和多列排序
- ✅ **过滤**：基于列的过滤，支持多个操作符
- ✅ **分页**：可配置的分页，带大小选择器
- ✅ **行选择**：单选或多选行
- ✅ **导出**：导出为 CSV 或 JSON
- ✅ **可自定义样式**：完全控制表头、行和单元格
- ✅ **数据绑定**：从数据源自动生成列
- ✅ **响应式**：自动适应容器大小

#### 能力

- `render` - 渲染表格
- `update` - 更新表格数据/配置
- `resize` - 处理容器调整大小
- `sort` - 按列排序数据
- `filter` - 过滤数据
- `pagination` - 数据分页
- `export` - 导出为 CSV/JSON

#### 配置架构

```typescript
{
  columns?: array;          // 表格列定义
  data?: array;            // 表格数据
  pagination?: {
    enabled?: boolean;      // 启用分页（默认：true）
    pageSize?: number;     // 每页项目数
    pageSizes?: array;     // 可用页面大小
    showSizePicker?: boolean;
    showTotal?: boolean;
  };
  sorting?: {
    enabled?: boolean;      // 启用排序（默认：true）
    multiple?: boolean;    // 多列排序
  };
  filtering?: {
    enabled?: boolean;      // 启用过滤（默认：true）
    multiple?: boolean;   // 多过滤器支持
  };
  headerStyle?: object;    // 表头样式
  cardStyle?: object;      // 卡片样式
  contentStyle?: object;   // 内容样式
}
```

#### 使用示例

**基本表格**：
```json
{
  "id": "simple-table",
  "pluginId": "table",
  "type": "table",
  "config": {
    "columns": [
      { "key": "id", "title": "ID", "sortable": true },
      { "key": "name", "title": "名称", "sortable": true },
      { "key": "value", "title": "值" }
    ],
    "data": [
      { "id": 1, "name": "项目1", "value": 100 },
      { "id": 2, "name": "项目2", "value": 200 }
    ]
  }
}
```

**带分页的高级表格**：
```json
{
  "id": "advanced-table",
  "pluginId": "table",
  "config": {
    "columns": [
      { "key": "id", "title": "ID", "sortable": true, "width": 100 },
      { "key": "name", "title": "名称", "sortable": true },
      { "key": "status", "title": "状态", "sortable": true }
    ],
    "pagination": {
      "enabled": true,
      "pageSize": 10,
      "pageSizes": [10, 25, 50, 100],
      "showSizePicker": true,
      "showTotal": true
    },
    "sorting": {
      "enabled": true,
      "multiple": false
    },
    "filtering": {
      "enabled": true,
      "multiple": true
    }
  }
}
```ts

#### API 方法

- `initialize(config)`: 初始化插件
- `render(container, data, config)`: 渲染表格
- `update(data, config)`: 更新表格数据
- `resize()`: 处理容器调整大小
- `destroy()`: 清理插件
- `sort(columnKey, order)`: 程序化排序
- `filter(columnKey, value)`: 程序化过滤
- `exportToCSV()`: 导出为 CSV
- `exportToJSON()`: 导出为 JSON

---

### GIS 插件

**插件 ID**：`gis-plugin`  
**类型**：`map`  
**类别**：`visualization`  
**版本**：`0.1.0`

#### 描述

强大的 GIS 可视化插件，结合 CesiumJS 和 Three.js 支持多种 3D 模型格式，用于地理空间可视化。

#### 功能特性

- ✅ **混合模型加载**：结合 CesiumJS 原生支持和 Three.js 加载器
- ✅ **20+ 3D 模型格式**：支持行业标准和专业格式
- ✅ **自动格式检测**：智能路由模型到适当的加载器
- ✅ **回退处理**：模型加载失败时优雅降级
- ✅ **性能优化**：支持的格式使用 Cesium，其他使用 Three.js
- ✅ **地理空间集成**：正确的坐标系处理和定位
- ✅ **坐标系支持**：WGS84、GCJ-02 和 BD-09 转换
- ✅ **自动坐标检测**：智能检测输入坐标系
- ✅ **高精度转换**：准确的坐标转换和验证

#### 能力

- `render` - 渲染 3D 地图
- `update` - 更新地图实体
- `resize` - 处理容器调整大小
- `interactive` - 地图交互（缩放、平移、点击）
- `3d` - 3D 渲染支持

#### 配置架构

```typescript
{
  accessToken?: string;     // Cesium Ion 访问令牌
  initialView?: {
    longitude?: number;
    latitude?: number;
    height?: number;
  };
  terrain?: {
    provider?: string;      // 地形提供者（默认：'cesium-world-terrain'）
  };
  entities?: array;         // 要显示的 3D 实体
  controls?: object;       // 地图控制配置
  modelLoader?: {
    useHybrid?: boolean;   // 使用混合加载
    preferCesium?: boolean; // 优先使用 Cesium 格式
  };
  coordinateSystem?: {
    input?: 'WGS84' | 'GCJ02' | 'BD09';
    output?: 'WGS84' | 'GCJ02' | 'BD09';
    autoDetect?: boolean;
  };
}
```

#### 支持的 3D 模型格式

**CesiumJS 原生**：
- glTF (.gltf)
- GLB (.glb)

**Three.js 支持**：
- OBJ (.obj)
- STL (.stl)
- FBX (.fbx)
- COLLADA (.dae)
- PLY (.ply)
- 3DS (.3ds)
- 以及 15+ 种其他格式

#### 支持的坐标系

- **WGS84**：全球 GPS 标准
- **GCJ-02**：中国火星坐标系
- **BD-09**：百度坐标系

#### 使用示例

**基本地图**：
```json
{
  "id": "gis-map",
  "pluginId": "gis-plugin",
  "type": "map",
  "config": {
    "accessToken": "your-cesium-token",
    "initialView": {
      "longitude": 118.7679,
      "latitude": 32.0420,
      "height": 10000
    }
  }
}
```

**带 3D 模型的地图**：
```json
{
  "id": "gis-with-models",
  "pluginId": "gis-plugin",
  "config": {
    "entities": [
      {
        "id": "building-1",
        "type": "model",
        "position": {
          "longitude": 118.7679,
          "latitude": 32.0420,
          "height": 0
        },
        "modelUrl": "/models/building.glb",
        "scale": 1.0
      }
    ],
    "modelLoader": {
      "useHybrid": true,
      "preferCesium": true
    }
  }
}
```ts

#### API 方法

- `initialize(config)`: 初始化插件
- `render(container, data, config)`: 渲染地图
- `update(data, config)`: 更新地图实体
- `resize()`: 处理容器调整大小
- `destroy()`: 清理插件
- `transformCoordinates(coords, from, to)`: 转换坐标
- `detectCoordinateSystem(coords, context)`: 检测坐标系

---

### 面板插件

**插件 ID**：`panel`  
**类型**：`container`  
**类别**：`visualization`  
**版本**：`0.1.0`

#### 描述

用于分组其他插件和组织仪表板布局的容器面板。

#### 功能特性

- ✅ **容器布局**：将多个插件组合在一起
- ✅ **灵活布局**：Flex、Grid 或绝对定位
- ✅ **样式**：完全控制面板外观
- ✅ **标题支持**：可选的标题和表头样式
- ✅ **响应式**：适应容器大小

#### 能力

- `render` - 渲染面板容器
- `update` - 更新面板配置
- `resize` - 处理容器调整大小
- `layout` - 布局管理

#### 配置架构

```typescript
{
  title?: string;          // 面板标题
  layout?: 'flex' | 'grid' | 'absolute';  // 布局类型（默认：'flex'）
  background?: string;      // 背景颜色
  padding?: string;        // 内边距（默认：'16px'）
  headerStyle?: object;    // 表头样式
  cardStyle?: object;      // 卡片样式
  contentStyle?: object;   // 内容样式
}
```

#### 使用示例

**基本面板**：
```json
{
  "id": "panel-container",
  "pluginId": "panel",
  "type": "container",
  "config": {
    "title": "统计面板",
    "layout": "flex",
    "padding": "16px"
  }
}
```

---

### 卡片插件

**插件 ID**：`card`  
**类型**：`control`  
**类别**：`visualization`  
**版本**：`0.1.0`

#### 描述

高度可自定义的卡片可视化插件，具有图标、文本、值和灵活的对齐选项，用于显示 KPI 和指标。

#### 功能特性

- ✅ **KPI 显示**：完美适用于关键绩效指标
- ✅ **灵活布局**：垂直、水平、居中或自定义
- ✅ **图标支持**：表情符号或字符图标
- ✅ **可自定义样式**：完全控制所有卡片元素
- ✅ **交互式**：可点击的卡片，带悬停效果
- ✅ **数据绑定**：从数据源绑定数据

#### 能力

- `render` - 渲染卡片
- `update` - 更新卡片数据/配置
- `resize` - 处理容器调整大小
- `interactive` - 点击和悬停交互
- `customizable` - 完全样式自定义

#### 配置架构

```typescript
{
  title?: string;          // 卡片标题
  subtitle?: string;       // 卡片副标题
  value?: string | number;  // 卡片值
  description?: string;    // 卡片描述
  icon?: string;           // 图标表情符号或字符
  layout?: 'vertical' | 'horizontal' | 'centered' | 'custom';
  alignment?: {
    horizontal?: 'left' | 'center' | 'right';
    vertical?: 'top' | 'center' | 'bottom';
  };
  cardStyle?: object;      // 卡片样式
  titleStyle?: object;     // 标题样式
  valueStyle?: object;     // 值样式
  iconStyle?: object;      // 图标样式
  clickable?: boolean;     // 使卡片可点击
  hoverEffect?: boolean;   // 启用悬停效果
  onClick?: string;        // 点击时的操作
  dataBinding?: {
    titleField?: string;
    valueField?: string;
    descriptionField?: string;
  };
}
```

#### 使用示例

**KPI 卡片**：
```json
{
  "id": "kpi-card",
  "pluginId": "card",
  "type": "control",
  "config": {
    "title": "总销售额",
    "value": "¥1,234,567",
    "subtitle": "本月",
    "icon": "💰",
    "layout": "vertical",
    "alignment": {
      "horizontal": "center",
      "vertical": "center"
    }
  }
}
```

---

### 按钮组插件

**插件 ID**：`button-group`  
**类型**：`control`  
**类别**：`visualization`  
**版本**：`0.1.0`

#### 描述

具有事件处理和完全样式自定义的可自定义按钮组插件，用于仪表板交互。

#### 功能特性

- ✅ **多个按钮**：在组中定义多个按钮
- ✅ **事件发射**：按钮点击时发射事件
- ✅ **导航**：支持导航操作
- ✅ **自定义操作**：自定义回调处理器
- ✅ **灵活布局**：水平或垂直排列
- ✅ **活动状态**：跟踪活动按钮状态
- ✅ **完整样式**：完全控制按钮外观

#### 能力

- `render` - 渲染按钮组
- `update` - 更新按钮配置
- `resize` - 处理容器调整大小
- `interactive` - 按钮交互
- `event-emission` - 发射事件

#### 配置架构

```typescript
{
  buttons: array;          // 按钮配置（必需）
  layout?: {
    type?: 'horizontal' | 'vertical';
    gap?: string | number;
    wrap?: boolean;
  };
  alignment?: {
    horizontal?: string;
    vertical?: string;
  };
  containerStyle?: object;
  enableActiveState?: boolean;
  activeButtonId?: string;
}
```

**按钮配置**：
```typescript
{
  id: string;             // 按钮 ID（必需）
  label: string;          // 按钮标签（必需）
  icon?: string;          // 按钮图标
  action: 'event' | 'navigate' | 'custom' | 'callback';  // 操作类型
  eventName?: string;     // 'event' 操作的事件名称
  target?: string;        // 'navigate' 操作的目标
  disabled?: boolean;      // 禁用按钮
  tooltip?: string;        // 工具提示文本
  visible?: boolean;      // 显示/隐藏按钮
  buttonStyle?: object;    // 按钮样式
}
```

#### 使用示例

**事件按钮**：
```json
{
  "id": "action-buttons",
  "pluginId": "button-group",
  "type": "control",
  "config": {
    "buttons": [
      {
        "id": "refresh",
        "label": "刷新",
        "icon": "🔄",
        "action": "event",
        "eventName": "data-refresh"
      },
      {
        "id": "export",
        "label": "导出",
        "icon": "📥",
        "action": "event",
        "eventName": "data-export"
      }
    ],
    "layout": {
      "type": "horizontal",
      "gap": "8px"
    }
  }
}
```

---

### 模态框插件

**插件 ID**：`modal`  
**类型**：`control`  
**类别**：`visualization`  
**版本**：`0.1.0`

#### 描述

具有固定和可拖拽模式的高度可自定义模态框，用于在覆盖层中显示内容。

#### 功能特性

- ✅ **模态显示**：在模态覆盖层中显示内容
- ✅ **可拖拽**：支持可拖拽模态框
- ✅ **固定模式**：固定位置模态框
- ✅ **子插件**：在模态框内包含其他插件
- ✅ **事件控制**：通过事件打开/关闭
- ✅ **完全自定义**：完全样式控制

#### 能力

- `render` - 渲染模态框
- `update` - 更新模态框配置
- `resize` - 处理容器调整大小
- `interactive` - 模态框交互

#### 配置架构

```typescript
{
  modalId: string;         // 模态框 ID（必需）
  open?: boolean;          // 模态框打开状态
  title?: string;          // 模态框标题
  showHeader?: boolean;    // 显示标题
  showCloseButton?: boolean;  // 显示关闭按钮
  size?: object;           // 模态框大小
  mode?: 'fixed' | 'draggable';  // 模态框模式
  position?: object;       // 模态框位置
  backdrop?: object;       // 背景配置
  closeOnEsc?: boolean;    // 按 ESC 键关闭
  closable?: boolean;      // 允许关闭
  children?: array;        // 子插件配置
  openEventName?: string;  // 打开模态框的事件
  closeEventName?: string; // 关闭模态框的事件
}
```

#### 使用示例

**基本模态框**：
```json
{
  "id": "info-modal",
  "pluginId": "modal",
  "type": "control",
  "config": {
    "modalId": "info-modal-1",
    "title": "信息",
    "showHeader": true,
    "showCloseButton": true,
    "mode": "fixed",
    "size": {
      "width": "600px",
      "height": "400px"
    }
  }
}
```

---

## 数据源插件

### HTTP API 插件

**插件 ID**：`http-api-plugin`  
**类型**：`data-source`  
**类别**：`data-source`  
**版本**：`0.1.0`

#### 描述

从 HTTP/HTTPS API 获取数据，支持轮询、缓存和转换。

#### 功能特性

- ✅ **HTTP 方法**：支持 GET、POST、PUT、DELETE
- ✅ **轮询**：按间隔自动数据轮询
- ✅ **缓存**：响应缓存以提高性能
- ✅ **请求头**：自定义 HTTP 请求头
- ✅ **请求体**：支持 POST/PUT 请求
- ✅ **错误处理**：优雅的错误处理
- ✅ **数据转换**：自动数据转换

#### 能力

- `fetch` - 从 API 获取数据
- `poll` - 按间隔轮询 API
- `transform` - 转换响应数据
- `cache` - 缓存响应

#### 配置架构

```typescript
{
  url: string;             // API 端点 URL（必需）
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';  // HTTP 方法（默认：'GET'）
  headers?: object;        // HTTP 请求头
  body?: any;              // 请求体（用于 POST/PUT）
  pollingInterval?: number;  // 轮询间隔（毫秒）
}
```

#### 使用示例

**基本 GET 请求**：
```json
{
  "id": "api-data",
  "pluginId": "http-api-plugin",
  "type": "data-source",
  "config": {
    "url": "https://api.example.com/data",
    "method": "GET"
  }
}
```

**带轮询的 POST 请求**：
```json
{
  "id": "polling-api",
  "pluginId": "http-api-plugin",
  "config": {
    "url": "https://api.example.com/status",
    "method": "POST",
    "body": {
      "filter": "active"
    },
    "pollingInterval": 5000,
    "headers": {
      "Authorization": "Bearer token"
    }
  }
}
```

---

### 静态数据插件

**插件 ID**：`static-data-plugin`  
**类型**：`data-source`  
**类别**：`data-source`  
**版本**：`0.1.0`

#### 描述

提供静态或内联数据，用于测试、演示或固定数据源。

#### 功能特性

- ✅ **静态数据**：提供内联数据
- ✅ **数据转换**：转换静态数据
- ✅ **简单**：易于用于测试

#### 能力

- `provide` - 提供静态数据
- `transform` - 转换数据格式

#### 配置架构

```typescript
{
  data: any;               // 要提供的静态数据（必需）
}
```

#### 使用示例

**静态数据**：
```json
{
  "id": "static-data",
  "pluginId": "static-data-plugin",
  "type": "data-source",
  "config": {
    "data": [
      { "name": "项目1", "value": 100 },
      { "name": "项目2", "value": 200 },
      { "name": "项目3", "value": 300 }
    ]
  }
}
```

---

## 插件架构

### 通用结构

所有插件遵循一致的结构：

```
plugin-name/
├── src/
│   ├── index.ts              # 主插件类
│   ├── components/           # Vue 组件（可选）
│   ├── utils/               # 工具函数（可选）
│   ├── types/               # TypeScript 类型（可选）
│   └── schemas/             # 配置架构（可选）
├── plugin-list.ts           # 插件注册
├── package.json             # 插件元数据
└── README.md                # 文档
```

### 注册

所有插件通过 `plugin-list.ts` 注册：

```typescript
export const pluginList: PluginListConfig = {
  id: 'plugin-id',
  name: '插件名称',
  category: 'visualization' | 'data-source',
  type: 'chart' | 'table' | 'map' | 'control' | 'data-source',
  // ... 配置
};

export const pluginClass = PluginClass;
```

### 基类

- **BasePlugin**：所有插件的基础类
- **BaseVisualizationPlugin**：可视化插件的基础类

---

## 通用模式

### 数据绑定

插件可以绑定到数据源：

```json
{
  "id": "chart-1",
  "pluginId": "echarts",
  "dataSource": {
    "pluginId": "http-api-plugin",
    "config": {
      "url": "/api/data"
    }
  }
}
```

### 事件通信

插件可以通过事件通信：

```json
{
  "id": "button-1",
  "pluginId": "button-group",
  "config": {
    "buttons": [{
      "id": "refresh",
      "action": "event",
      "eventName": "data-refresh"
    }]
  }
}
```

### 插件组合

插件可以组合在一起：

```json
{
  "id": "panel-1",
  "pluginId": "panel",
  "config": {
    "title": "统计",
    "children": [
      { "pluginId": "card", "config": { "title": "KPI 1" } },
      { "pluginId": "card", "config": { "title": "KPI 2" } }
    ]
  }
}
```

---

## 插件主题贡献

插件可以贡献默认样式，这些样式会自动与内置主题合并。这允许插件提供合理的默认值，同时仍允许主题和仪表板作者覆盖它们。

**优先级**：内置主题 < 插件贡献 < 仪表板 JSON

### 工作原理

当主题应用于仪表板时：
1. 平台加载基础主题（内置或自定义）
2. 平台发现所有插件的主题贡献
3. 插件贡献合并到基础主题中
4. 仪表板 JSON 仍可以覆盖所有内容

### 创建主题贡献

插件可以通过两种方式贡献主题：

**方法 1：使用 `theme-contribution.ts`**（推荐）：
```typescript
// src/plugins/presentation/my-plugin/theme-contribution.ts
import type { ThemeConfig } from '@/types/dashboard';

const myPluginThemeContribution: Partial<ThemeConfig> = {
  commonStyles: {
    myPlugin: {
      cardStyle: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: '12px'
      }
    }
  }
};

export default myPluginThemeContribution;
```

**方法 2：使用 `theme/` 目录**：
```
my-plugin/
  ├── theme/
  │   ├── theme-tokens.json
  │   ├── theme-common-styles.json
  │   └── theme-backgrounds.json
  └── ...
```

### 优势

- ✅ **自动发现** - 无需手动注册
- ✅ **自包含** - 插件样式与插件代码在一起
- ✅ **灵活** - 主题可以覆盖插件默认值
- ✅ **完全控制** - 仪表板 JSON 可以覆盖所有内容

详细信息请参阅 [插件主题贡献指南](./PLUGIN_THEME_CONTRIBUTIONS.zh-CN.md)。

---

## 最佳实践

1. **使用数据源**：始终使用数据源插件进行数据获取
2. **事件通信**：使用事件进行插件通信
3. **配置**：在配置架构中提供合理的默认值
4. **主题贡献**：通过主题贡献提供默认样式
5. **错误处理**：实现适当的错误处理
5. **文档**：记录所有配置选项
6. **测试**：使用各种数据格式测试插件
7. **性能**：优化大数据集的渲染
8. **可访问性**：确保插件可访问

---

## 结论

本文档涵盖了平台中所有内置插件。每个插件提供特定功能，同时遵循相同的架构和模式。有关开发自定义插件的更多信息，请参阅[插件开发手册](./PLUGIN_DEVELOPMENT_MANUAL_CN.md)。

