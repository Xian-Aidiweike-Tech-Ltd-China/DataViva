# 联动功能测试文档

## 测试状态

已创建联动功能的单元测试文件：`src/core/interaction/__tests__/PluginInteractionHandler.test.ts`

## 测试覆盖

### ✅ 已测试的功能

1. **插件注册和注销**
   - 注册插件交互配置
   - 注销插件交互配置

2. **Filter动作**
   - 执行filter动作
   - 解析模板参数
   - 处理插件无filter方法的情况

3. **Highlight动作**
   - 执行highlight动作
   - 处理插件无highlight方法的情况

4. **Navigate动作**
   - 发出页面切换事件
   - 支持target和targetPage参数

5. **Modal动作**
   - 打开模态框插件
   - 解析模板参数

6. **Data Refresh动作**
   - 发出数据刷新事件

7. **参数解析**
   - 解析简单模板字符串：`${clickedData.category}`
   - 解析嵌套模板字符串：`${data.item.id}`
   - 处理非模板值

8. **交互类型映射**
   - click → onClick
   - hover → onHover
   - button-click → onClick

9. **错误处理**
   - 处理缺失target
   - 处理缺失插件
   - 处理动作执行错误

## 测试运行

```bash
npm run test -- src/core/interaction/__tests__/PluginInteractionHandler.test.ts
```

## 测试示例

### Filter动作测试

```typescript
it('should execute filter action when plugin has filter method', async () => {
  const interactions: PluginInteractions = {
    onClick: {
      type: 'filter',
      target: 'target-plugin',
      parameters: {
        field: 'category',
        value: 'electronics'
      }
    }
  };

  handler.registerPluginInteractions('source-plugin', interactions);

  const event: PluginInteractionEvent = {
    type: 'plugin:interaction',
    pluginId: 'source-plugin',
    interactionType: 'click',
    timestamp: Date.now(),
    source: 'test',
    data: { category: 'electronics' }
  };

  await eventHandler(event);

  expect(mockPlugin.filter).toHaveBeenCalledWith({
    field: 'category',
    value: 'electronics'
  });
});
```

### 模板参数解析测试

```typescript
it('should resolve template parameters in filter action', async () => {
  const interactions: PluginInteractions = {
    onClick: {
      type: 'filter',
      target: 'target-plugin',
      parameters: {
        field: 'category',
        value: '${clickedData.category}'
      }
    }
  };

  handler.registerPluginInteractions('source-plugin', interactions);

  const event: PluginInteractionEvent = {
    type: 'plugin:interaction',
    pluginId: 'source-plugin',
    interactionType: 'click',
    timestamp: Date.now(),
    source: 'test',
    data: {
      clickedData: {
        category: 'electronics'
      }
    }
  };

  await eventHandler(event);

  expect(mockPlugin.filter).toHaveBeenCalledWith({
    field: 'category',
    value: 'electronics'  // 模板已解析
  });
});
```

## 集成测试建议

### 1. 图表-表格联动测试

```typescript
describe('Chart-Table Linkage Integration', () => {
  it('should filter table when chart is clicked', async () => {
    // 1. 设置图表插件
    // 2. 设置表格插件
    // 3. 配置联动：图表点击 → 过滤表格
    // 4. 模拟图表点击事件
    // 5. 验证表格数据被过滤
  });
});
```

### 2. 按钮-图表联动测试

```typescript
describe('Button-Chart Linkage Integration', () => {
  it('should refresh chart when button is clicked', async () => {
    // 1. 设置按钮插件
    // 2. 设置图表插件
    // 3. 配置联动：按钮点击 → 刷新图表
    // 4. 模拟按钮点击事件
    // 5. 验证图表数据被刷新
  });
});
```

## 下一步

1. ✅ 单元测试已创建
2. ⏳ 修复测试中的问题（单例模式相关）
3. ⏳ 创建集成测试
4. ⏳ 创建E2E测试

## 注意事项

- PluginInteractionHandler是单例模式，测试时需要注意状态重置
- 某些测试需要mock renderEngine和eventBus
- 异步动作需要使用await等待完成
