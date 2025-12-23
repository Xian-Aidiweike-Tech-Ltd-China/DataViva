# ECharts 插件测试结果

## 测试概述
本文档记录了 ECharts 插件的测试结果，包括单元测试和集成测试的覆盖范围、通过率以及测试用例详情。

## 测试环境
- **测试框架**: Jest
- **测试环境**: JSDOM
- **测试日期**: 2025-12-19

## 测试入口
- **测试文件**: `src/plugins/presentation/echarts-plugin/tests/index.test.ts`

## 如何运行
```bash
npx jest src/plugins/presentation/echarts-plugin/tests/index.test.ts
```

## 测试覆盖率

### 文件覆盖率
| 文件 | 行覆盖率 | 分支覆盖率 |
|------|---------|-----------|
| `src/plugins/presentation/echarts-plugin/` | 待补充 | 待补充 |

### 功能覆盖
- [x] 基础图表渲染
- [x] 数据更新
- [ ] 配置更新
- [ ] 事件处理
- [x] 响应式布局

## 测试结果

### 单元测试
| 测试用例 | 状态 | 备注 |
|---------|------|------|
| 元数据 | 通过 | `id/name/category/metadata` |
| 图表渲染 | 通过 | `render(container, data, config)`，验证 `echarts.init` 与 `setOption` 调用 |
| 数据更新 | 通过 | `update(data)` 不抛错，并保持 `setOption` 至少被调用 |
| 响应式布局 | 通过 | 触发 `resize`，配合 fake timers 验证 `chart.resize` |
| 生命周期 | 通过 | `destroy()` 调用后释放 chart（验证 `dispose`） |
| 异常处理 | 通过 | `setOption` 抛错时 `render` reject |
| 配置校验 | 通过 | `validateConfig` 对合法 options 返回 true，非法返回 boolean |

### 集成测试
| 测试场景 | 状态 | 备注 |
|---------|------|------|
| 与数据源集成 | 待测试 | |
| 与布局系统集成 | 待测试 | |
| 多实例共存 | 待测试 | |

## 已知问题
1. 待补充

## 待办事项
- [ ] 实现基础测试用例
- [ ] 添加 E2E 测试
- [ ] 提升测试覆盖率

## 测试报告
```
npx jest src/plugins/presentation/echarts-plugin/tests/index.test.ts

PASS src/plugins/presentation/echarts-plugin/tests/index.test.ts
  EchartsPlugin
    ✓ should have correct metadata
    ✓ should render chart with data
    ✓ should update chart data when data changes
    ✓ should handle window resize events
    ✓ should clean up resources on destroy
    ✓ should handle errors during rendering
    ✓ should validate ECharts options structure

Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
Snapshots:   0 total
```

## 备注
1. 运行时会输出插件内部的 `console.log`/`console.debug`（来自 `echarts-plugin/src/index.ts`），不影响断言结果，但会让测试输出偏“吵”。
2. Jest 输出包含 `baseline-browser-mapping` 版本过旧的提示，不影响本次测试通过。
