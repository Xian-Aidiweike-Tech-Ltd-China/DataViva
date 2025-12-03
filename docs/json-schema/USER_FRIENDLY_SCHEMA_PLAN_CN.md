# 计划：让 JSON Schema 对用户友好且简单

## 🎯 执行摘要

本计划概述了使 JSON Schema 配置（包括分离模式和单文件模式）更加易用、直观和用户友好的综合策略。目标是降低复杂性，提供更好的工具，并创建从简单到高级配置的渐进式学习路径。

## 📊 现状分析

### 已识别的痛点

1. **高复杂性**
   - 冗长的嵌套结构（例如：`dataSchema.properties.field.items.name`）
   - 冗余字段（例如：`name` 字段在多个层级出现）
   - 许多可选字段，默认值不明确
   - 复杂的数据映射概念

2. **陡峭的学习曲线**
   - 用户需要理解类似 TypeScript 的接口
   - 数据映射概念（xField、yField、coordinateFields）
   - 验证规则和约束
   - 分离模式与单文件模式的差异

3. **工具有限**
   - 没有可视化 Schema 构建器
   - 没有常见模式的引导向导
   - 编辑器中的自动完成功能有限
   - 无法从示例数据推断 Schema

4. **文档缺口**
   - 技术文档全面但令人望而生畏
   - 缺少初学者友好的快速入门指南
   - 没有可视化示例或模板
   - 故障排除指南有限

5. **重复性**
   - 相似模式在多个数据源中重复
   - 没有常见数据结构的模板系统
   - 需要手动复制粘贴相似配置

## 🚀 解决方案策略

### 阶段 1：Schema 简化（高优先级）

#### 1.1 移除冗余字段
**目标**：消除不必要的冗长

**行动**：
- 移除冗余的 `name` 字段（字段名已经是键）
- 尽可能简化嵌套结构
- 为常见字段使用更短的属性名

**之前**：
```json
{
  "dataSchema": {
    "type": "object",
    "properties": {
      "time": {
        "name": "time",
        "type": "array",
        "description": "时间标签",
        "required": true,
        "items": {
          "name": "timeItem",
          "type": "string"
        }
      }
    }
  }
}
```

**之后**：
```json
{
  "dataSchema": {
    "type": "object",
    "fields": {
      "time": {
        "type": "array",
        "description": "时间标签",
        "required": true,
        "itemType": "string"
      }
    }
  }
}
```

**影响**：Schema 冗长度减少约 30%

#### 1.2 智能默认值系统
**目标**：最小化必需配置

**行动**：
- 实现全面的默认值
- 自动检测常见模式
- 根据数据类型提供合理的默认值

**示例**：
```json
// 最小配置
{
  "dataSource": {
    "id": "my-source",
    "endpoint": "https://api.example.com/data"
    // type 默认为 "http"
    // refreshInterval 默认为 10000
    // cache.enabled 默认为 false
  }
}
```

**影响**：必需字段减少约 40%

#### 1.3 简化的字段定义
**目标**：使字段定义更直观

**行动**：
- 用 `fields` 替换 `properties`（更直观）
- 简化数组项定义
- 为常见模式使用类型快捷方式

**之前**：
```json
{
  "items": {
    "name": "item",
    "type": "object",
    "properties": {
      "name": { "type": "string" },
      "value": { "type": "number" }
    }
  }
}
```

**之后**：
```json
{
  "itemType": "object",
  "itemFields": {
    "name": "string",
    "value": "number"
  }
}
```

**影响**：更易于阅读和编写

### 阶段 2：模板系统（高优先级）

#### 2.1 Schema 模板库
**目标**：为常见模式提供即用模板

**要创建的模板**：
1. **时间序列图表**
   ```json
   {
     "template": "time-series",
     "xField": "time",
     "yField": "value"
   }
   ```

2. **多系列图表**
   ```json
   {
     "template": "multi-series",
     "xField": "dates",
     "seriesField": "materials"
   }
   ```

3. **状态/指标数据**
   ```json
   {
     "template": "status-metrics",
     "nameField": "status",
     "valueField": "count"
   }
   ```

4. **表格/列表数据**
   ```json
   {
     "template": "table-data",
     "fields": ["level", "event", "status", "time"]
   }
   ```

5. **坐标数据（GIS）**
   ```json
   {
     "template": "coordinates",
     "coordinateFields": ["x", "y"]
   }
   ```

**实现**：
- 创建 `templates/` 目录，包含模板定义
- 模板扩展工具，将模板转换为完整 Schema
- 模板验证和预览

**影响**：常见模式的配置减少 80%

#### 2.2 模板生成器工具
**目标**：从模板生成 Schema 的 CLI 工具

**用法**：
```bash
# 从模板生成
yarn schema-template time-series --xField time --yField value

# 列出可用模板
yarn schema-template list

# 预览模板
yarn schema-template preview time-series
```

**影响**：常见模式的即时 Schema 生成

### 阶段 3：可视化工具和向导（中优先级）

#### 3.1 交互式 Schema 构建器
**目标**：基于 Web 的可视化 Schema 构建器

**功能**：
- 拖放字段创建
- 可视化数据结构表示
- 实时 Schema 预览
- 导出为 JSON

**实现**：
- 基于 Vue.js 的 Web 应用程序
- 与现有仪表板查看器集成
- 保存/加载 Schema 配置

**影响**：非技术用户的零代码 Schema 创建

#### 3.2 引导式向导
**目标**：分步 Schema 创建向导

**向导步骤**：
1. **数据源类型**：HTTP、静态、WebSocket 等
2. **数据结构**：对象、数组、嵌套
3. **字段定义**：添加字段并选择类型
4. **数据映射**：图表/GIS 的可视化映射
5. **验证规则**：可选约束
6. **审查和导出**：预览并下载 JSON

**实现**：
- CLI 交互式向导（使用 inquirer.js）
- 基于 Web 的向导组件
- 基于模板的快速启动选项

**影响**：首次用户的引导体验

#### 3.3 Schema 推断工具
**目标**：从示例数据自动生成 Schema

**功能**：
- 接受示例 JSON 数据
- 分析结构并推断类型
- 生成包含验证的完整 Schema
- 建议数据映射

**用法**：
```bash
# 从示例数据推断
yarn schema-infer sample-data.json --output schema.json

# 从 API 端点推断
yarn schema-infer --endpoint https://api.example.com/data --output schema.json
```

**实现**：
- 类型推断算法
- 约束检测（最小/最大值、模式）
- 基于字段名的数据映射建议

**影响**：从现有数据即时生成 Schema

### 阶段 4：文档改进（高优先级）

#### 4.1 快速入门指南
**目标**：5 分钟快速入门指南

**内容**：
- 最小工作示例
- 常见模式速查表
- 快速参考卡
- 视频教程

**结构**：
```
docs/json-schema/QUICK_START.md
docs/json-schema/QUICK_START_CN.md
docs/json-schema/CHEAT_SHEET.md
docs/json-schema/CHEAT_SHEET_CN.md
```

**影响**：新用户更快的入门速度

#### 4.2 可视化示例库
**目标**：每个 Schema 模式的可视化示例

**内容**：
- 数据结构截图
- 示例 JSON 数据
- 对应的 Schema
- 生成的可视化

**结构**：
```
docs/json-schema/examples/
  ├── time-series/
  │   ├── README.md
  │   ├── data.json
  │   ├── schema.json
  │   └── screenshot.png
  ├── multi-series/
  └── ...
```

**影响**：不同模式的可视化学习

#### 4.3 模板文档
**目标**：全面的模板参考

**内容**：
- 带描述的模板目录
- 每个模板的使用示例
- 自定义选项
- 从手动 Schema 迁移

**影响**：易于发现和使用模板

#### 4.4 故障排除指南
**目标**：常见问题和解决方案

**内容**：
- Schema 验证错误说明
- 数据映射问题
- 性能问题
- 最佳实践

**影响**：自助式问题解决

### 阶段 5：增强的验证和错误消息（中优先级）

#### 5.1 用户友好的错误消息
**目标**：清晰、可操作的错误消息

**当前**：
```
错误：Schema 验证在路径 /dataSchema/properties/time/items/type 失败
```

**改进后**：
```
❌ Schema 错误：字段 "time" 具有无效的项类型
   位置：dataSchema.fields.time
   问题：期望 "string" 或 "number"，找到 "object"
   修复：将 itemType 更改为 "string" 或为对象类型定义 itemFields
   示例：{ "itemType": "string" }
```

**实现**：
- 自定义错误格式化器
- 上下文感知建议
- 错误消息中的代码示例
- 链接到相关文档

**影响**：更快的调试和学习

#### 5.2 Schema 验证向导
**目标**：带修复建议的交互式验证

**功能**：
- 验证 Schema 文件
- 显示错误和建议
- 自动修复常见问题
- 应用前预览修复

**用法**：
```bash
yarn schema-validate schema.json --fix
```

**影响**：自动化的 Schema 纠正

#### 5.3 实时验证
**目标**：用户输入时验证（在编辑器中）

**实现**：
- JSON Schema 语言服务器
- VS Code 扩展
- 内联错误高亮
- 自动完成建议

**影响**：立即捕获错误

### 阶段 6：分离模式与单文件模式简化（中优先级）

#### 6.1 模式选择指南
**目标**：何时使用每种模式的清晰指导

**内容**：
- 决策树图
- 用例示例
- 模式间迁移指南
- 最佳实践

**文档**：
```
docs/json-schema/MODE_SELECTION_GUIDE.md
docs/json-schema/MODE_SELECTION_GUIDE_CN.md
```

**影响**：更好的模式选择决策

#### 6.2 统一配置格式
**目标**：两种模式使用相同的 Schema 结构

**行动**：
- 确保 Schema 定义相同
- 唯一区别是文件组织
- 相同的验证规则
- 相同的模板适用于两者

**影响**：跨模式的一致体验

#### 6.3 模式转换工具
**目标**：在分离模式和单文件模式之间转换

**用法**：
```bash
# 单文件转换为分离模式
yarn schema-convert single.json --to split --output-dir ./split

# 分离模式转换为单文件
yarn schema-convert ./split/manifest.json --to single --output single.json
```

**影响**：轻松切换模式

### 阶段 7：高级功能（低优先级）

#### 7.1 Schema 版本控制
**目标**：管理 Schema 演进

**功能**：
- Schema 版本跟踪
- 迁移脚本
- 向后兼容性检查
- 版本比较工具

**影响**：安全的 Schema 更新

#### 7.2 Schema 共享和市场
**目标**：共享和重用 Schema

**功能**：
- Schema 注册表
- 公共 Schema 库
- Schema 搜索和发现
- 评分和评论

**影响**：社区驱动的 Schema 库

#### 7.3 Schema 测试框架
**目标**：使用示例数据测试 Schema

**功能**：
- Schema 单元测试
- 数据验证测试
- 性能基准
- 回归测试

**影响**：可靠的 Schema 定义

## 📋 实施路线图

### Sprint 1（第 1-2 周）：基础
- [ ] Schema 简化（移除冗余字段）
- [ ] 智能默认值实现
- [ ] 基本模板系统（5 个模板）
- [ ] 快速入门指南

### Sprint 2（第 3-4 周）：模板和文档
- [ ] 完整模板库（10+ 模板）
- [ ] 模板生成器 CLI 工具
- [ ] 可视化示例库
- [ ] 模板文档

### Sprint 3（第 5-6 周）：工具和验证
- [ ] Schema 推断工具
- [ ] 增强的错误消息
- [ ] Schema 验证向导
- [ ] 故障排除指南

### Sprint 4（第 7-8 周）：可视化工具
- [ ] 交互式 Schema 构建器（MVP）
- [ ] 引导式向导（CLI）
- [ ] 模式转换工具
- [ ] 模式选择指南

### Sprint 5（第 9-10 周）：完善和高级功能
- [ ] 基于 Web 的向导
- [ ] 实时验证（VS Code 扩展）
- [ ] Schema 测试框架
- [ ] 性能优化

## 🎯 成功指标

### 用户体验
- **首次创建 Schema 时间**：< 5 分钟（从 30+ 分钟）
- **Schema 创建时间**：减少 50%
- **错误率**：验证错误减少 60%
- **用户满意度**：> 4.5/5 评分

### 技术指标
- **Schema 冗长度**：文件大小减少 40%
- **必需字段**：减少 50%
- **模板覆盖率**：常见模式的 80%
- **文档覆盖率**：功能的 100%

### 采用指标
- **模板使用率**：70% 的新 Schema 使用模板
- **工具采用率**：60% 的用户使用 Schema 工具
- **文档浏览量**：增加 3 倍
- **支持工单**：减少 50%

## 🛠️ 要构建的工具

### CLI 工具
1. `schema-template` - 模板生成器
2. `schema-infer` - 从数据推断 Schema
3. `schema-validate` - 带修复的增强验证
4. `schema-convert` - 模式转换
5. `schema-wizard` - 交互式向导

### Web 工具
1. 可视化 Schema 构建器（Vue.js 应用）
2. Schema 预览工具
3. 模板库
4. 交互式文档

### 编辑器集成
1. VS Code 扩展
2. JSON Schema 语言服务器
3. 自动完成定义
4. 内联文档

## 📚 文档结构

```
docs/json-schema/
├── QUICK_START.md / QUICK_START_CN.md
├── CHEAT_SHEET.md / CHEAT_SHEET_CN.md
├── MODE_SELECTION_GUIDE.md / MODE_SELECTION_GUIDE_CN.md
├── TEMPLATES.md / TEMPLATES_CN.md
├── TROUBLESHOOTING.md / TROUBLESHOOTING_CN.md
├── examples/
│   ├── time-series/
│   ├── multi-series/
│   ├── status-metrics/
│   ├── table-data/
│   └── coordinates/
└── templates/
    ├── time-series.json
    ├── multi-series.json
    └── ...
```

## 🔄 迁移策略

### 向后兼容性
- 支持新旧 Schema 格式
- 现有 Schema 的自动迁移工具
- 旧格式的逐步弃用
- 清晰的迁移时间表

### 迁移工具
```bash
yarn schema-migrate old-schema.json --output new-schema.json
```

**功能**：
- 将旧格式转换为新格式
- 保留所有配置
- 验证迁移后的 Schema
- 生成迁移报告

## 🎓 培训和支持

### 用户培训
- 每个阶段的视频教程
- 互动研讨会
- 社区论坛
- 办公时间

### 开发者支持
- API 文档
- 插件开发指南
- 贡献指南
- 代码示例

## 🔮 未来增强

1. **AI 驱动的 Schema 生成**：使用 AI 从自然语言描述生成 Schema
2. **Schema 优化**：自动优化 Schema 性能
3. **可视化数据映射**：拖放数据映射界面
4. **Schema 分析**：跟踪 Schema 使用和模式
5. **协作编辑**：实时协作 Schema 编辑

## 📝 结论

本计划提供了使 JSON Schema 配置显著更加用户友好的综合路线图。通过专注于简化、模板、工具和文档，我们可以降低学习曲线，提高生产力，并增加用户满意度。

分阶段方法允许在保持向后兼容性和系统稳定性的同时逐步交付价值。

---

**下一步**：
1. 审查并批准计划
2. 根据用户反馈确定阶段优先级
3. 分配资源和时间表
4. 开始 Sprint 1 实施

