# DataViva MVP/v0.1.0 实施计划 (修订版)

## 10小时实施 - GIS插件最后实施

---

## 修订时间分配

| 组件 | 时间 | 优先级 | 顺序 |
|------|------|--------|------|
| 核心平台 (最小化) + 布局系统 | 3h | 关键 | 第1 |
| ECharts插件 (基础) | 1.5h | 高 | 第2 |
| 表格插件 (基础) | 1h | 高 | 第3 |
| HTTP数据源插件 | 0.5h | 高 | 第4 |
| 仪表板查看器 (简单) | 1h | 关键 | 第5 |
| GIS插件 (增强) + ILS场景 | 4h | 关键 | 第6 (最后) |
| **总计** | **10h** | | |

---

## 实施顺序

### Phase 1: 核心基础 + 布局系统 (3小时) - 第一优先级

**目标：** 建立最小可用的核心平台，包含布局管理功能

**任务：**

1. **事件总线 (30分钟)**
   - 基础事件发射器
   - emit(), on(), off() 方法
   - MVP阶段跳过类型化事件

2. **插件注册表 (30分钟)**
   - 简单插件注册
   - 插件ID查找
   - 跳过依赖管理

3. **数据转换器 (30分钟)**
   - JSON → UnifiedDataSet 转换
   - 支持: { data: [...] } → UnifiedDataSet
   - 基础字段检测

4. **基础插件类 (30分钟)**
   - 验证 BasePlugin 存在
   - 验证 BasePresentationPlugin 存在
   - 验证 BaseDataSourcePlugin 存在

5. **布局系统 (1小时)** - 核心功能
   - 网格布局管理器
   - 弹性布局管理器
   - 绝对定位管理器
   - 布局配置接口
   - 响应式布局处理
   - 布局工具和辅助函数

**布局系统结构：**
```
src/core/layout/
├── index.ts                    # 主布局管理器导出
├── LayoutManager.ts            # 核心布局管理类
├── managers/
│   ├── GridLayoutManager.ts    # 网格布局实现
│   ├── FlexLayoutManager.ts    # 弹性布局实现
│   └── AbsoluteLayoutManager.ts # 绝对定位实现
├── utils/
│   ├── layout-calculator.ts   # 布局计算
│   ├── responsive-handler.ts  # 响应式断点
│   └── position-converter.ts  # 位置格式转换
└── types/
    └── layout-types.ts         # 布局配置类型
```

**布局管理器接口：**
```typescript
// src/core/layout/LayoutManager.ts
export class LayoutManager {
  /**
   * 对容器应用网格布局
   */
  applyGridLayout(
    container: HTMLElement,
    config: GridLayoutConfig
  ): void;

  /**
   * 对容器应用弹性布局
   */
  applyFlexLayout(
    container: HTMLElement,
    config: FlexLayoutConfig
  ): void;

  /**
   * 对容器应用绝对定位
   */
  applyAbsoluteLayout(
    container: HTMLElement,
    config: AbsoluteLayoutConfig
  ): void;

  /**
   * 计算响应式布局调整
   */
  calculateResponsiveLayout(
    container: HTMLElement,
    breakpoint: string
  ): LayoutAdjustment;

  /**
   * 处理容器调整大小
   */
  handleResize(
    container: HTMLElement,
    dimensions: { width: number; height: number }
  ): void;
}
```

**布局配置类型：**
```typescript
// src/core/layout/types/layout-types.ts
export interface GridLayoutConfig {
  type: 'grid';
  columns: number;
  rows?: number;
  gap: number;
  autoFlow?: 'row' | 'column';
}

export interface FlexLayoutConfig {
  type: 'flex';
  direction: 'row' | 'column';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  alignItems?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  gap: number;
  wrap?: 'nowrap' | 'wrap';
}

export interface AbsoluteLayoutConfig {
  type: 'absolute';
  position: 'relative' | 'absolute' | 'fixed';
}
```

**交付物：** 
- ✅ 核心平台可以初始化并注册插件
- ✅ 布局系统提供网格、弹性和绝对定位管理
- ✅ 所有插件可使用布局工具

---

### Phase 2: ECharts插件 (1.5小时) - 第二优先级

**目标：** 基础图表可视化

**功能：**
- 柱状图
- 折线图
- 饼图
- 从 UnifiedDataSet 自动检测 x/y 字段
- 基础响应式调整大小

**实现：**
```typescript
// src/plugins/presentation/echarts-plugin/src/index.ts
export default class EChartsPlugin extends BasePresentationPlugin {
  async render(container, data, config) {
    // 初始化 ECharts (20分钟)
    // 转换 UnifiedDataSet → ECharts 格式 (30分钟)
    // 根据 config.chartType 渲染 (30分钟)
    // 处理调整大小 (10分钟)
  }
}
```

**交付物：** 可以渲染3种基础图表类型

---

### Phase 3: 表格插件 (1小时) - 第三优先级

**目标：** 基础数据表格显示

**功能：**
- 将 UnifiedDataSet 显示为 HTML 表格
- 客户端分页 (最多100行)
- 列排序
- 基础样式

**实现：**
```typescript
// src/plugins/presentation/table-plugin/src/index.ts
export default class TablePlugin extends BasePresentationPlugin {
  async render(container, data, config) {
    // 创建表格结构 (20分钟)
    // 渲染数据行 (20分钟)
    // 添加分页 (10分钟)
    // 添加排序 (10分钟)
  }
}
```

**交付物：** 可以显示带分页和排序的数据表格

---

### Phase 4: HTTP数据源插件 (0.5小时) - 第四优先级

**目标：** 从HTTP端点获取数据

**功能：**
- HTTP GET 请求
- JSON 响应处理
- 转换为 UnifiedDataSet
- 基础错误处理

**实现：**
```typescript
// src/plugins/data-source/http-api-plugin/src/index.ts
export default class HttpApiPlugin extends BaseDataSourcePlugin {
  async fetch(config) {
    // 发起 HTTP 请求 (10分钟)
    // 转换为 UnifiedDataSet (15分钟)
    // 错误处理 (5分钟)
  }
}
```

**交付物：** 可以从 HTTP API 获取数据并转换为 UnifiedDataSet

---

### Phase 5: 仪表板查看器 (1小时) - 第五优先级

**目标：** 简单的仪表板渲染器 (无编辑器)

**功能：**
- 从文件加载仪表板 JSON
- 在布局容器中渲染插件
- 将数据源连接到插件
- 基础插件生命周期管理
- 支持布局插件作为根容器

**实现：**
```vue
// src/components/DashboardViewer.vue
<template>
  <div class="dashboard">
    <plugin-renderer
      v-for="plugin in plugins"
      :key="plugin.id"
      :plugin-id="plugin.pluginId"
      :config="plugin.config"
      :data-binding="plugin.dataBinding"
    />
  </div>
</template>

<script setup>
// 加载仪表板 JSON (15分钟)
// 初始化插件 (20分钟)
// 连接数据源 (15分钟)
// 渲染插件 (10分钟)
</script>
```

**仪表板 JSON 格式：**
```json
{
  "version": "0.1.0",
  "layout": {
    "type": "grid",
    "columns": 12,
    "rows": 8,
    "gap": 8
  },
  "plugins": [
    {
      "id": "chart-1",
      "pluginId": "echarts",
      "position": {
        "gridColumn": { "start": 1, "end": 6 },
        "gridRow": { "start": 1, "end": 4 }
      },
      "config": { "chartType": "bar" },
      "dataSource": {
        "pluginId": "http-api-plugin",
        "config": { "url": "/api/data" }
      }
    },
    {
      "id": "table-1",
      "pluginId": "table",
      "position": {
        "gridColumn": { "start": 7, "end": 12 },
        "gridRow": { "start": 1, "end": 4 }
      },
      "dataSource": {
        "pluginId": "http-api-plugin",
        "config": { "url": "/api/table-data" }
      }
    }
  ]
}
```

**交付物：** 可以加载并渲染使用核心布局系统的完整仪表板

---

### Phase 6: GIS插件 + ILS天线场景 (4小时) - 最后实施

**目标：** 3D GIS 与 ILS 天线设备可视化

#### Part A: 核心GIS功能 (2.5小时)

1. **Cesium查看器设置 (30分钟)**
   - 初始化 Cesium 查看器
   - 基础相机控制 (轨道、缩放、平移)
   - 设置初始视图 (可配置)

2. **实体管理 (1小时)**
   - 点实体 (标记)
   - 折线实体 (路径)
   - 多边形实体 (区域)
   - 标签和广告牌
   - 实体 CRUD 操作

3. **数据集成 (45分钟)**
   - 从 UnifiedDataSet 加载实体
   - 支持 GeoJSON 格式
   - 坐标转换 (WGS84)
   - 从坐标定位实体

4. **基础样式 (15分钟)**
   - 实体颜色
   - 点大小
   - 线宽
   - 基础材质

#### Part B: ILS天线场景 (1.5小时)

**ILS (仪表着陆系统) 天线要求：**
- 盲降设备天线 (ILS Antenna Equipment)
- 通常包括：
  - 航向台天线阵列
  - 下滑台天线阵列
  - 指点标
  - 跑道对齐

**场景实现：**

1. **ILS天线模型/实体 (45分钟)**
   ```typescript
   // 创建 ILS 天线可视化
   - 航向台天线 (定向阵列)
   - 下滑台天线 (仰角阵列)
   - 指点标 (进近路径上的点)
   - 跑道表示
   - 进近路径可视化
   ```

2. **ILS配置 (30分钟)**
   ```typescript
   // ILS 特定配置
   - 天线位置 (纬度/经度/高度)
   - 跑道航向
   - 进近路径角度
   - 覆盖区域可视化
   ```

3. **ILS场景设置 (15分钟)**
   ```typescript
   // 完整场景设置
   - ILS 视图的相机定位
   - 实体放置
   - 标签和注释
   - 基础交互
   ```

**ILS场景 JSON 示例：**
```json
{
  "id": "ils-scene",
  "pluginId": "gis-plugin",
  "config": {
    "initialView": {
      "longitude": 116.4074,
      "latitude": 39.9042,
      "height": 5000
    },
    "entities": [
      {
        "type": "localizer-antenna",
        "position": { "lon": 116.4074, "lat": 39.9042, "alt": 50 },
        "heading": 90,
        "label": "航向台天线"
      },
      {
        "type": "glideslope-antenna",
        "position": { "lon": 116.4080, "lat": 39.9045, "alt": 30 },
        "label": "下滑台天线"
      },
      {
        "type": "runway",
        "positions": [
          { "lon": 116.4070, "lat": 39.9040 },
          { "lon": 116.4100, "lat": 39.9045 }
        ],
        "width": 45
      },
      {
        "type": "approach-path",
        "start": { "lon": 116.4074, "lat": 39.9042, "alt": 50 },
        "end": { "lon": 116.4070, "lat": 39.9040, "alt": 0 },
        "angle": 3.0
      }
    ]
  },
  "dataSource": {
    "pluginId": "http-api-plugin",
    "config": {
      "url": "/api/ils-equipment"
    }
  }
}
```

**GIS插件结构：**
```
src/plugins/presentation/gis-plugin/
├── src/
│   ├── index.ts                    # 主插件类
│   ├── components/
│   │   └── CesiumMap.vue          # Vue 组件
│   ├── composables/
│   │   └── useCesiumMap.ts        # Cesium 管理
│   ├── utils/
│   │   ├── entity-manager.ts      # 实体 CRUD
│   │   ├── coordinate-utils.ts   # 坐标转换
│   │   └── ils-scene-builder.ts  # ILS 场景构建器 (新增)
│   └── types/
│       └── ils-types.ts           # ILS 特定类型 (新增)
```

**ILS场景构建器：**
```typescript
// src/plugins/presentation/gis-plugin/src/utils/ils-scene-builder.ts
export class ILSSceneBuilder {
  /**
   * 构建 ILS 天线设备场景
   * @param viewer - Cesium 查看器实例
   * @param config - ILS 配置
   */
  static buildILSScene(viewer: Viewer, config: ILSConfig): void {
    // 1. 创建航向台天线阵列
    // 2. 创建下滑台天线
    // 3. 创建指点标
    // 4. 创建跑道表示
    // 5. 创建进近路径可视化
    // 6. 添加标签和注释
  }
}
```

**交付物：** 
- ✅ 功能完整的 3D GIS (Cesium)
- ✅ ILS 天线设备场景可视化
- ✅ 实体管理
- ✅ GeoJSON 数据支持
- ✅ ILS 特定场景配置

---

## 修订实施清单

### 第1-3小时: 核心平台 + 布局系统 (第一)
- [ ] 事件总线 (基础)
- [ ] 插件注册表 (基础)
- [ ] 数据转换器 (JSON → UnifiedDataSet)
- [ ] 基础插件类验证
- [ ] 布局管理器 (核心)
- [ ] 网格布局管理器
- [ ] 弹性布局管理器
- [ ] 绝对布局管理器
- [ ] 布局工具

### 第3-4.5小时: ECharts插件 (第二)
- [ ] ECharts 初始化
- [ ] 3种图表类型 (柱状、折线、饼图)
- [ ] 数据转换
- [ ] 调整大小处理

### 第4.5-5.5小时: 表格插件 (第三)
- [ ] 表格渲染
- [ ] 分页 (100行)
- [ ] 列排序

### 第5.5-6小时: HTTP数据源 (第四)
- [ ] HTTP GET 请求
- [ ] JSON → UnifiedDataSet
- [ ] 错误处理

### 第6-7小时: 仪表板查看器 (第五)
- [ ] JSON 加载器
- [ ] 插件渲染器
- [ ] 数据源连接
- [ ] 核心布局系统集成

### 第7-11小时: GIS插件 + ILS场景 (最后)
- [ ] Cesium 查看器设置
- [ ] 实体管理
- [ ] GeoJSON 支持
- [ ] ILS 天线场景构建器
- [ ] ILS 设备可视化
- [ ] 场景配置

---

## ILS天线场景详情

### 要可视化的组件：

1. **航向台天线 (Localizer Antenna)**
   - 定向天线阵列
   - 位于跑道末端
   - 显示水平引导

2. **下滑台天线 (Glide Slope Antenna)**
   - 仰角天线阵列
   - 位于跑道旁边
   - 显示垂直引导

3. **指点标 (Marker Beacons)**
   - 外指点标 (Outer Marker)
   - 中指点标 (Middle Marker)
   - 内指点标 (Inner Marker)

4. **跑道 (Runway)**
   - 跑道表示
   - 对齐可视化

5. **进近路径 (Approach Path)**
   - 3D 进近路径
   - 下滑角度可视化

### ILS数据格式：
```json
{
  "id": "ils-equipment",
  "name": "ILS天线设备",
  "data": [
    {
      "type": "localizer",
      "position": { "lon": 116.4074, "lat": 39.9042, "alt": 50 },
      "heading": 90,
      "frequency": "110.5",
      "identifier": "ILS-36"
    },
    {
      "type": "glideslope",
      "position": { "lon": 116.4080, "lat": 39.9045, "alt": 30 },
      "angle": 3.0,
      "frequency": "330.8"
    }
  ]
}
```

---

## 成功标准 (修订版)

MVP成功标准：
- ✅ 核心平台可以初始化并管理插件
- ✅ 布局系统提供网格、弹性和绝对定位管理
- ✅ ECharts插件可以渲染3种图表类型
- ✅ 表格插件可以显示带分页的数据
- ✅ HTTP数据源可以获取并转换数据
- ✅ 仪表板查看器可以使用核心布局系统加载并渲染完整仪表板
- ✅ GIS插件可以显示3D地图 (Cesium)
- ✅ ILS天线设备场景可以正确可视化
- ✅ 所有插件可以在使用核心布局管理的仪表板中协同工作

---

## 此顺序的关键优势

1. **基础优先：** 核心平台与布局系统提供所有组件的基础
2. **布局为核心：** 布局是核心功能，不是插件，所有组件都可使用
3. **早期测试：** 可以在GIS之前测试图表和表格
4. **GIS最后：** 在所有组件就绪后构建ILS场景
5. **数据就绪：** HTTP数据源可用于ILS设备数据
6. **集成：** 仪表板查看器使用核心布局系统进行所有插件定位

此顺序让您先建立基础，将布局作为核心能力，然后在其他所有功能正常工作时最后创建ILS天线场景。

---

## 布局系统集成点

### 作为核心功能
- 布局管理器是核心平台的一部分
- 所有插件和组件都可使用
- 提供统一的布局管理接口

### 与仪表板查看器
- 仪表板使用核心布局管理器进行所有插件定位
- 支持网格、弹性和绝对布局
- 自动处理响应式断点

### 与插件
- 所有插件可以使用核心布局工具
- 布局管理器处理响应式调整大小
- 插件从核心系统接收布局事件

### 布局配置
- 布局配置在仪表板/页面级别定义
- 插件位置配置使用统一定位接口
- 核心布局管理器应用适当的布局类型

---

*最后更新：2024*
*版本：MVP/v0.1.0 (修订版，包含布局插件)*

