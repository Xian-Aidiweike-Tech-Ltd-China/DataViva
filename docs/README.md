# 文档目录结构

本文档目录已按功能分类组织，方便查找和维护。

## 📁 目录结构

### 1. core-mechanisms/ - 核心机制
**说明：** 配置合并、数据更新、配置更新、数据遗传和配置遗传的核心实现文档

**包含文档：**
- `CONFIG_MANAGER.md` - 配置管理器（数据源默认值合并、样式合并）
- `BASE_PRESENTATION_PLUGIN.md` - 基础展示插件（配置合并、更新机制）
- `BASE_DATA_SOURCE_PLUGIN.md` - 基础数据源插件（Schema 默认值合并）
- `STYLING_SYSTEM.md` - 样式系统架构（三层样式系统：默认值、主题、Dashboard JSON）
- `STYLING_SYSTEM_CN.md` - 样式系统架构（中文版）
- `STANDARD_RENDER_STRATEGY.md` - 标准渲染策略（分离更新、变化检测）
- `PLUGIN_RENDERER.md` - 插件渲染器组件（数据更新、配置监听）
- `PLUGIN_DATA_TRANSFORMER.md` - 数据转换器（数据格式转换）
- `PANEL_PLUGIN.md` - 面板插件（合并、更新、遗传完整实现）
- `CONFIG_DATA_UPDATE_INHERITANCE_INDEX.md` - 索引文档

---

### 2. plugin-development/ - 插件开发
**说明：** 插件开发指南、快速入门、Vue3 开发等

**包含文档：**
- `README.md` - **插件开发文档主入口**（新）
- `5_MINUTE_QUICK_START.md` - **5分钟快速开始**（新）
- `5_MINUTE_QUICK_START_CN.md` - **5分钟快速开始（中文）**（新）
- `ARCHITECTURE_DECISIONS.md` - **架构决策指南**（新）
- `PERFORMANCE_OPTIMIZATION.md` - **性能优化指南**（新）
- `PLUGIN_DEVELOPMENT.md` - 插件开发基础
- `PLUGIN_DEVELOPMENT_MANUAL.md` - 插件开发手册（英文）
- `PLUGIN_DEVELOPMENT_MANUAL_CN.md` - 插件开发手册（中文）
- `PLUGIN_METADATA.md` - 插件元数据系统（英文）
- `PLUGIN_METADATA_CN.md` - 插件元数据系统（中文）
- `PLUGIN_SCRIPT_UPDATES.md` - 插件脚本更新说明（英文）
- `PLUGIN_SCRIPT_UPDATES_CN.md` - 插件脚本更新说明（中文）
- `PLUGIN_DEVELOPMENT_BUILD_INSTALL.md` - 插件构建和安装
- `QUICK_START_PLUGIN_DEVELOPMENT.md` - 快速入门（英文）
- `QUICK_START_PLUGIN_DEVELOPMENT_CN.md` - 快速入门（中文）
- `VUE3_PLUGIN_DEVELOPMENT.md` - Vue3 插件开发
- `VUE3_SFC_PLUGIN_DEVELOPMENT.md` - Vue3 单文件组件插件开发

---

### 3. plugin-management/ - 插件管理
**说明：** 插件管理指南、插件结构、插件文档等

**包含文档：**
- `PLUGIN_MANAGEMENT_GUIDE.md` - 插件管理指南（英文）
- `PLUGIN_MANAGEMENT_GUIDE_CN.md` - 插件管理指南（中文）
- `PLUGIN_MANAGEMENT_DOCS_INDEX.md` - 插件管理文档索引（英文）
- `PLUGIN_MANAGEMENT_DOCS_INDEX_CN.md` - 插件管理文档索引（中文）
- `PLUGINS_DOCUMENTATION.md` - 插件文档（英文）
- `PLUGINS_DOCUMENTATION_CN.md` - 插件文档（中文）
- `PLUGIN_STRUCTURE_GUIDE.md` - 插件结构指南（英文）
- `PLUGIN_STRUCTURE_GUIDE_CN.md` - 插件结构指南（中文）
- `PLUGIN_STRUCTURE_ASSESSMENT.md` - 插件结构评估
- `PLUGIN_CONFORMANCE_REPORT.md` - 插件一致性报告
- `PLUGIN_CATEGORY_COVERAGE_ANALYSIS.md` - 插件类别覆盖分析（英文）
- `PLUGIN_CATEGORY_COVERAGE_ANALYSIS_CN.md` - 插件类别覆盖分析（中文）
- `PLUGIN_THEME_CONTRIBUTIONS.md` - 插件主题贡献（英文）
- `PLUGIN_THEME_CONTRIBUTIONS.zh-CN.md` - 插件主题贡献（中文）

---

### 4. architecture/ - 架构设计
**说明：** 平台架构、数据流架构、模式分析等

**包含文档：**
- `PLATFORM_ARCHITECTURE.md` - 平台架构
- `COMPREHENSIVE_ARCHITECTURE.md` - 综合架构（英文）
- `COMPREHENSIVE_ARCHITECTURE_CN.md` - 综合架构（中文）
- `DATA_FLOW_ARCHITECTURE.md` - 数据流架构
- `SINGLE_VS_DUAL_PATTERN_ANALYSIS.md` - 单模式 vs 双模式分析

---

### 5. themes/ - 主题系统
**说明：** 主题扩展、内置主题、主题拆分等

**包含文档：**
- `THEME_EXTENSION.md` - 主题扩展（英文）
- `THEME_EXTENSION.zh-CN.md` - 主题扩展（中文）
- `BUILT_IN_THEMES.md` - 内置主题（英文）
- `BUILT_IN_THEMES.zh-CN.md` - 内置主题（中文）
- `THEME_SPLITTING_RECOMMENDATION.md` - 主题拆分建议（英文）
- `THEME_SPLITTING_RECOMMENDATION.zh-CN.md` - 主题拆分建议（中文）
- `THEME_SPLITTING_IMPLEMENTATION.md` - 主题拆分实现（英文）
- `THEME_SPLITTING_IMPLEMENTATION.zh-CN.md` - 主题拆分实现（中文）

---

### 6. gis-plugin/ - GIS 插件
**说明：** GIS 插件相关的架构、代码和问题文档

**包含文档：**
- `GIS_PLUGIN_ARCHITECTURE.md` - GIS 插件架构（英文）
- `GIS_PLUGIN_ARCHITECTURE_CN.md` - GIS 插件架构（中文）
- `GIS_PLUGIN_CODE.md` - GIS 插件代码文档
- `GIS_PLUGIN_RENDERING_ISSUE.md` - GIS 插件渲染问题
- `GIS_ENTITY_VISIBILITY_CONTROL.md` - GIS 实体可见性控制

---

### 7. data/ - 数据相关
**说明：** 数据映射、数据事件分离、数据源等

**包含文档：**
- `DATA_MAPPING_INDEPENDENCE.md` - 数据映射独立性
- `DATA_EVENT_SEPARATION.md` - 数据事件分离
- `DATA_SOURCE_UNDEFINED_ERROR_FIX.md` - 数据源未定义错误修复
- `UNIVERSAL_DATA_MAPPING.md` - 通用数据映射
- `CHART_MAPPING_SYSTEM.md` - 图表映射系统
- `HTTP_API_PLUGIN.md` - HTTP API Plugin 技术文档
- `HTTP_API_PLUGIN_CN.md` - HTTP API Plugin 技术文档（中文）
- `ECHARTS_DATA_FLOW_AND_TRANSFORMATION.md` - ECharts 数据流和转换（英文）
- `ECHARTS_DATA_FLOW_AND_TRANSFORMATION_CN.md` - ECharts 数据流和转换（中文）
- `DATA_SOURCE_CONFIGURATION_GUIDE.md` - 数据源配置指南
- `DATA_UPDATE_TROUBLESHOOTING.md` - 数据更新问题排查指南
- `DATA_REFRESH_DEBUGGING_GUIDE.md` - 数据刷新调试指南
- `DATA_REFRESH_EVENT_VERIFICATION.md` - 数据刷新事件验证
- `DATA_FLOW_DIAGNOSTIC_REPORT.md` - 数据流诊断报告

---

### 8. dashboard/ - Dashboard 相关
**说明：** Dashboard 配置、加载、热重载等

**包含文档：**
- `DASHBOARD_CONFIGURATION.md` - Dashboard 配置
- `DASHBOARD_JSON_CUSTOMIZATION.md` - Dashboard JSON 定制
- `DASHBOARD_LOADING.md` - Dashboard 加载
- `DASHBOARD_LOADING_MODES.md` - Dashboard 加载模式
- `DASHBOARD_HOT_RELOAD.md` - Dashboard 热重载

---

### 9. json-schema/ - JSON Schema
**说明：** JSON Schema 架构、优化、参数、配置等

**包含文档：**
- `JSON_SCHEMA_ARCHITECTURE.md` - JSON Schema 架构
- `JSON_SCHEMA_OPTIMIZATION.md` - JSON Schema 优化
- `JSON_SCHEMA_PARAMETERS.md` - JSON Schema 参数
- `SCHEMA_CONFIGURATION.md` - Schema 配置
- `SCHEMA_DEFAULTS_ANALYSIS.md` - Schema 默认值分析
- `SCHEMA_DEFAULTS_UPDATE.md` - Schema 默认值更新
- `MULTIPLE_FILE_SCHEMA.md` - 多文件 Schema

---

### 10. table-plugin/ - Table 插件
**说明：** Table 插件配置重设计、样式属性等

**包含文档：**
- `TABLE_CONFIG_REDESIGN.md` - Table 配置重设计（英文）
- `TABLE_CONFIG_REDESIGN_CN.md` - Table 配置重设计（中文）
- `TABLE_CONFIG_REDESIGN_PROPOSAL.md` - Table 配置重设计提案
- `NAIVE_UI_TABLE_STYLING_PROPS.md` - Naive UI Table 样式属性（英文）
- `NAIVE_UI_TABLE_STYLING_PROPS.zh-CN.md` - Naive UI Table 样式属性（中文）
- `DEBUG_ALARM_TABLE.md` - 调试告警表格

---

### 11. optimization/ - 优化和性能
**说明：** 性能优化、大数据处理、结构优化等

**包含文档：**
- `OPTIMIZATION_SUMMARY.md` - 优化总结
- `LARGE_DATA_IMPROVEMENTS_IMPLEMENTED.md` - 大数据改进实现（英文）
- `LARGE_DATA_IMPROVEMENTS_IMPLEMENTED_CN.md` - 大数据改进实现（中文）
- `LARGE_DATA_PROCESSING_ANALYSIS.md` - 大数据处理分析（英文）
- `LARGE_DATA_PROCESSING_ANALYSIS_CN.md` - 大数据处理分析（中文）
- `DEMO_DASHBOARD_OPTIMIZATION.md` - Demo Dashboard 优化
- `STRUCTURE_OPTIMIZATION.md` - 结构优化

---

### 12. voice-plugin/ - 语音插件
**说明：** 语音识别插件相关文档

**包含文档：**
- `VOICE_PLUGIN_PLACEMENT.md` - 语音插件放置
- `VOICE_RECOGNITION_PLUGIN_GUIDE.md` - 语音识别插件指南（英文）
- `VOICE_RECOGNITION_PLUGIN_GUIDE_CN.md` - 语音识别插件指南（中文）

---

### 13. other/ - 其他文档
**说明：** 测试、API、功能修复、默认参数等杂项文档

**包含文档：**
- `DOCUMENTATION_INDEX_CN.md` - 文档索引（中文）
- `TEST_COVERAGE.md` - 测试覆盖率
- `MODAL_VIEW_SWITCHING.md` - Modal 视图切换
- `API_GATEWAY.md` - API 网关
- `FUNCTIONAL_ISSUES_FIX.md` - 功能问题修复
- `DEFAULT_PARAMETERS_CHECK.md` - 默认参数检查
- `DEFAULT_PARAMETERS_REPORT.md` - 默认参数报告
- `POTENTIAL_DEFAULTS_REPORT.md` - 潜在默认值报告

---

## 📊 统计信息

| 分类 | 文档数量 |
|------|---------|
| core-mechanisms | 8 |
| plugin-development | 13 |
| plugin-management | 14 |
| architecture | 5 |
| themes | 8 |
| gis-plugin | 5 |
| data | 13 |
| dashboard | 5 |
| json-schema | 7 |
| table-plugin | 6 |
| optimization | 7 |
| voice-plugin | 3 |
| other | 8 |
| **总计** | **103** |

**注意：** 统计包含根目录的 README.md（1个），实际分类文档 97 个

---

## 🔍 快速查找指南

### 我想了解...

- **配置如何合并？** → `core-mechanisms/CONFIG_MANAGER.md`
- **样式系统如何工作？** → `core-mechanisms/STYLING_SYSTEM.md`
- **数据如何更新？** → `core-mechanisms/BASE_PRESENTATION_PLUGIN.md`
- **如何开发插件？** → `plugin-development/PLUGIN_DEVELOPMENT_MANUAL.md`
- **插件元数据如何定义？** → `plugin-development/PLUGIN_METADATA.md`
- **插件如何管理？** → `plugin-management/PLUGIN_MANAGEMENT_GUIDE.md`
- **平台架构是什么？** → `architecture/PLATFORM_ARCHITECTURE.md`
- **主题如何扩展？** → `themes/THEME_EXTENSION.md`
- **数据如何映射？** → `data/UNIVERSAL_DATA_MAPPING.md`
- **Dashboard 如何配置？** → `dashboard/DASHBOARD_CONFIGURATION.md`
- **数据源如何配置？** → `data/DATA_SOURCE_CONFIGURATION_GUIDE.md`
- **HTTP API 插件如何工作？** → `data/HTTP_API_PLUGIN.md`
- **ECharts 数据如何转换？** → `data/ECHARTS_DATA_FLOW_AND_TRANSFORMATION.md`
- **数据更新问题如何排查？** → `data/DATA_UPDATE_TROUBLESHOOTING.md`

---

## 📝 文档维护

### 添加新文档
1. 根据文档内容确定分类
2. 将文档放入对应的分类文件夹
3. 更新本 README.md 的统计信息

### 修改分类
1. 移动文档到新分类文件夹
2. 更新本 README.md 的说明

---

## 🔗 相关链接

- [核心机制索引](./core-mechanisms/CONFIG_DATA_UPDATE_INHERITANCE_INDEX.md)
- [插件开发手册](./plugin-development/PLUGIN_DEVELOPMENT_MANUAL.md)
- [平台架构](./architecture/PLATFORM_ARCHITECTURE.md)

