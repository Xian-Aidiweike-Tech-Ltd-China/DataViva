# Table 插件测试结果

## 测试概述
本文档记录了 `table-plugin`（`src/plugins/presentation/table-plugin`）的 Jest 单元测试结果与覆盖范围说明。

## 测试环境
- **测试框架**: Jest
- **测试环境**: JSDOM
- **测试日期**: 2025-12-19

## 测试入口
- **测试文件**: `src/plugins/presentation/table-plugin/tests/index.test.ts`

## 如何运行
```bash
# 运行 table-plugin 单测
npx jest src/plugins/presentation/table-plugin/tests/index.test.ts

# 或运行全量测试
npx jest
```

## 覆盖范围（已实现）

### 核心行为
- `TablePlugin` 元数据与初始化
- 配置校验（`validateConfig`）
- 列自动推断（根据数据生成基础列定义）
- 数据处理（`processData`）
  - 单条对象数据归一化为数组
  - 未提供新数据时保持既有数据内容（允许引用变化，断言内容一致）

### utils（核心纯函数逻辑，避免依赖 Naive UI 渲染）
- `sortData`
  - 数值/字符串排序
  - 升序/降序
- `filterData`
  - 字符串 contains
  - 非字符串 equals
- `paginateData`
  - 页码与 pageSize
- `mergeColumnConfigs`
  - 将用户列配置与推断列合并
- `extractStyleValue` / `extractStyleObject`
  - 样式字段提取与合并逻辑

### 导出能力（DOM API Mock）
- `exportToCSV`
  - 通过 JSDOM 的真实 `HTMLAnchorElement` + `URL.createObjectURL`/`revokeObjectURL` 验证下载流程
- `exportToJSON`
  - 同上，验证 JSON 下载流程

## 测试结果
- **单元测试**: 通过（见下方“测试报告”）

> 说明：本文档不包含实时 CI 输出；如需确认当前分支状态，请以“如何运行”中的命令在本地或 CI 中执行为准。

## 已知问题 / 风险点
- `processData` 可能为响应式/状态管理需要而重建数组引用，因此断言应以内容一致为主（测试已按此处理）。
- 导出测试依赖 JSDOM 对 `appendChild`/`click` 等 DOM 行为的兼容性；已避免返回非 Node 的 createElement mock。

## 后续可增强（建议）
- 覆盖更多 TablePlugin 的交互/配置组合（选择列、复杂样式、行合并等）
- 若引入 E2E（Playwright/Cypress），可补充与实际渲染 UI 的联动验证

## 测试报告
```
npx jest src/plugins/presentation/table-plugin/tests/index.test.ts

PASS src/plugins/presentation/table-plugin/tests/index.test.ts
  TablePlugin
    ✓ should initialize with correct metadata
    ✓ should validate configuration correctly
    ✓ should infer columns from data
    ✓ should handle table rendering
    ✓ should handle data updates
    ✓ processData should normalize a single object row into an array
    ✓ processData should preserve existing data when no new data is provided
    ✓ utils: sortData should sort ascending/descending
    ✓ utils: filterData should do contains for strings and equals for non-strings
    ✓ utils: paginateData should return correct slice and totals
    ✓ utils: mergeColumnConfigs should apply defaults and preserve overrides
    ✓ utils: extractStyleValue/extractStyleObject should read from top-level and nested styles
    ✓ utils: exportToCSV should create a downloadable CSV via DOM APIs
    ✓ utils: exportToJSON should create a downloadable JSON via DOM APIs
    ✓ should handle termination correctly

Test Suites: 1 passed, 1 total
Tests:       15 passed, 15 total
Snapshots:   0 total
```

## 备注
1. Jest 输出包含 `baseline-browser-mapping` 版本过旧的提示，不影响本次测试通过。
