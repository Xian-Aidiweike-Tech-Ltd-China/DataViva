# MVP 计划：16 小时 JSON Schema 简化

## ⏱️ 时间分配（总计 16 小时）

### 第 1-2 小时：Schema 简化（核心更改）
**优先级：关键**

#### 任务 1.1：移除冗余 `name` 字段（30 分钟）
- 从 FieldSchema 中移除 `name` 字段（字段键就是名称）
- 更新 schema 验证器以处理新旧格式
- **要修改的文件**：
  - `src/core/schemas/DataSourceSchema.ts`
  - `src/core/data/DataSourceSchemaValidator.ts`

#### 任务 1.2：简化数组项定义（30 分钟）
- 用 `itemType` 快捷方式替换冗长的 `items` 对象
- 支持两种格式以保持向后兼容
- **要修改的文件**：
  - `src/core/schemas/DataSourceSchema.ts`

#### 任务 1.3：添加智能默认值（1 小时）
- 为常见字段实现默认值：
  - 数据源的 `type: "http"`
  - `refreshInterval: 10000`
  - `cache.enabled: false`
- **要修改的文件**：
  - `src/core/platform/CorePlatform.ts`
  - `src/plugins/data-source/http-api-plugin/src/index.ts`

### 第 3-5 小时：模板系统（高影响）
**优先级：高**

#### 任务 2.1：创建模板定义（1 小时）
- 创建 5 个基本模板：
  1. `time-series.json` - 简单时间序列图表
  2. `multi-series.json` - 多系列图表
  3. `status-metrics.json` - 状态/指标数据
  4. `table-data.json` - 表格/列表数据
  5. `coordinates.json` - GIS 坐标数据
- **要创建的文件**：
  - `docs/json-schema/templates/time-series.json`
  - `docs/json-schema/templates/multi-series.json`
  - `docs/json-schema/templates/status-metrics.json`
  - `docs/json-schema/templates/table-data.json`
  - `docs/json-schema/templates/coordinates.json`

#### 任务 2.2：模板扩展工具（2 小时）
- 将模板扩展为完整 schema 的 CLI 工具
- **要创建的文件**：
  - `tools/schema-template.ts`
- **用法**：
  ```bash
  yarn schema-template time-series --xField time --yField value --output schema.json
  ```

### 第 6-8 小时：Schema 推断工具（高影响）
**优先级：高**

#### 任务 3.1：基本类型推断（2 小时）
- 分析 JSON 数据并推断类型
- 检测数组、对象、原始类型
- **要创建的文件**：
  - `tools/schema-infer.ts`
- **用法**：
  ```bash
  yarn schema-infer sample-data.json --output schema.json
  ```

#### 任务 3.2：数据映射建议（1 小时）
- 根据字段名建议数据映射
- 检测常见模式（xField、yField 等）
- **要修改的文件**：
  - `tools/schema-infer.ts`

### 第 9-11 小时：增强的验证和错误消息
**优先级：中**

#### 任务 4.1：用户友好的错误格式化器（1.5 小时）
- 将技术错误转换为可读消息
- 添加建议和示例
- **要创建的文件**：
  - `tools/schema-error-formatter.ts`

#### 任务 4.2：增强的验证器（1.5 小时）
- 将错误格式化器集成到验证器
- 添加 `--fix` 标志以自动修复常见问题
- **要修改的文件**：
  - `tools/dashboard-validator.ts`

### 第 12-14 小时：快速入门文档
**优先级：高**

#### 任务 5.1：快速入门指南（1 小时）
- 创建最小工作示例
- 5 分钟快速入门教程
- **要创建的文件**：
  - `docs/json-schema/QUICK_START.md`
  - `docs/json-schema/QUICK_START_CN.md`

#### 任务 5.2：速查表（1 小时）
- 常见模式的一页参考
- 可视化示例
- **要创建的文件**：
  - `docs/json-schema/CHEAT_SHEET.md`
  - `docs/json-schema/CHEAT_SHEET_CN.md`

#### 任务 5.3：模板文档（1 小时）
- 用示例记录所有模板
- **要创建的文件**：
  - `docs/json-schema/TEMPLATES.md`
  - `docs/json-schema/TEMPLATES_CN.md`

### 第 15-16 小时：测试和完善
**优先级：关键**

#### 任务 6.1：测试所有工具（1 小时）
- 测试模板生成器
- 测试 schema 推断
- 测试验证改进
- 验证向后兼容性

#### 任务 6.2：更新主文档（1 小时）
- 在主文档中添加新工具链接
- 用简化示例更新架构文档
- 创建迁移指南

## 📋 详细实施清单

### 阶段 1：核心简化（2 小时）
- [ ] 从 schema 中移除冗余 `name` 字段
- [ ] 为旧格式添加向后兼容性
- [ ] 简化数组项定义
- [ ] 实现智能默认值
- [ ] 使用现有仪表板测试

### 阶段 2：模板（3 小时）
- [ ] 创建 5 个模板 JSON 文件
- [ ] 构建模板扩展器 CLI 工具
- [ ] 添加模板验证
- [ ] 测试模板扩展
- [ ] 记录模板用法

### 阶段 3：推断工具（3 小时）
- [ ] 构建类型推断算法
- [ ] 添加数据映射建议
- [ ] 使用各种数据样本测试
- [ ] 添加错误处理
- [ ] 记录用法

### 阶段 4：验证改进（3 小时）
- [ ] 创建错误格式化器
- [ ] 用友好消息增强验证器
- [ ] 添加自动修复功能
- [ ] 测试错误消息
- [ ] 记录改进

### 阶段 5：文档（3 小时）
- [ ] 编写快速入门指南（中/英）
- [ ] 创建速查表（中/英）
- [ ] 记录模板（中/英）
- [ ] 添加示例
- [ ] 审查和完善

### 阶段 6：测试和集成（2 小时）
- [ ] 测试所有新工具
- [ ] 验证向后兼容性
- [ ] 更新主文档
- [ ] 创建摘要文档
- [ ] 最终审查

## 🎯 MVP 成功标准

### 必须拥有（MVP）
1. ✅ **5 个可用模板**用于常见模式
2. ✅ **模板生成器 CLI**工具
3. ✅ **Schema 推断**从示例数据
4. ✅ **改进的错误消息**带建议
5. ✅ **快速入门指南**（中/英）
6. ✅ **速查表**（中/英）

### 最好拥有（如有时间）
- [ ] 可视化 schema 构建器（推迟到 MVP 后）
- [ ] 基于 Web 的向导（推迟到 MVP 后）
- [ ] VS Code 扩展（推迟到 MVP 后）
- [ ] 模式转换工具（推迟到 MVP 后）

## 🚀 快速开始实施顺序

### 第 1-2 小时：基础
1. 从 schema 简化开始（最高影响）
2. 确保向后兼容性
3. 使用现有仪表板测试

### 第 3-5 小时：模板
1. 创建模板文件（快速胜利）
2. 构建简单的扩展器工具
3. 使用真实示例测试

### 第 6-8 小时：推断
1. 构建基本类型推断
2. 添加映射建议
3. 使用各种样本测试

### 第 9-11 小时：验证
1. 改进错误消息
2. 添加自动修复
3. 测试错误场景

### 第 12-14 小时：文档
1. 快速入门指南
2. 速查表
3. 模板文档

### 第 15-16 小时：完善
1. 测试所有内容
2. 更新主文档
3. 最终审查

## 📝 实施说明

### 模板格式
```json
{
  "template": "time-series",
  "description": "时间序列图表数据",
  "parameters": {
    "xField": { "type": "string", "default": "time" },
    "yField": { "type": "string", "default": "value" }
  },
  "schema": {
    "type": "object",
    "fields": {
      "{{xField}}": {
        "type": "array",
        "itemType": "string",
        "description": "X 轴标签"
      },
      "{{yField}}": {
        "type": "array",
        "itemType": "number",
        "description": "Y 轴值"
      }
    }
  },
  "dataMapping": {
    "xField": "{{xField}}",
    "yField": "{{yField}}"
  }
}
```

### Schema 推断算法
1. 分析 JSON 结构
2. 检测根类型（对象/数组）
3. 对于每个字段：
   - 检测类型（字符串/数字/布尔值/数组/对象）
   - 对于数组：检测项类型
   - 对于对象：递归
4. 根据字段名建议数据映射：
   - 包含 "time"、"date"、"x" 的字段 → xField
   - 包含 "value"、"count"、"y" 的字段 → yField
   - 包含 "name"、"label" 的字段 → nameField

### 错误消息格式
```
❌ Schema 错误：[清晰描述]
   位置：[路径]
   问题：[哪里错了]
   修复：[如何修复]
   示例：[代码示例]
```

## 🔧 要创建的工具

### 1. `tools/schema-template.ts`
```typescript
// 从模板生成 schema
yarn schema-template <模板名称> [选项] --output <文件>
```

### 2. `tools/schema-infer.ts`
```typescript
// 从数据推断 schema
yarn schema-infer <数据文件> --output <schema文件>
```

### 3. 增强的 `tools/dashboard-validator.ts`
```typescript
// 用友好错误验证
yarn validate-dashboard <文件> --fix
```

## 📚 要创建的文档文件

1. `docs/json-schema/QUICK_START.md` - 5 分钟指南
2. `docs/json-schema/QUICK_START_CN.md` - 中文版本
3. `docs/json-schema/CHEAT_SHEET.md` - 一页参考
4. `docs/json-schema/CHEAT_SHEET_CN.md` - 中文版本
5. `docs/json-schema/TEMPLATES.md` - 模板文档
6. `docs/json-schema/TEMPLATES_CN.md` - 中文版本

## ✅ MVP 交付物

1. **5 个模板文件**在 `docs/json-schema/templates/`
2. **3 个 CLI 工具**在 `tools/`
3. **6 个文档文件**在 `docs/json-schema/`
4. **Schema 简化**在核心文件中
5. **向后兼容性**保持

## 🎯 MVP 后（未来工作）

- 可视化 schema 构建器
- 基于 Web 的向导
- VS Code 扩展
- 模式转换工具
- Schema 测试框架
- 高级模板

---

**时间预算摘要**：
- 核心简化：2 小时
- 模板：3 小时
- 推断：3 小时
- 验证：3 小时
- 文档：3 小时
- 测试：2 小时
- **总计：16 小时**

