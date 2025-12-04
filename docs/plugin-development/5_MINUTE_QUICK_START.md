# 5分钟创建你的第一个插件

这是创建插件的**最简单、最快**的方法。只需3个步骤，5分钟内完成！

## 🎯 目标

创建一个简单的计数器插件，展示如何：
- 使用模板快速创建插件
- 实现核心渲染逻辑
- 自动注册和使用插件

## 📋 步骤 1: 复制模板（30秒）

```bash
cd /home/yuanshi/Work/products/dataviva/code
cp -r src/plugins/templates/presentation-plugin-template src/plugins/presentation/my-first-plugin
```

## 📝 步骤 2: 修改元数据（1分钟）

编辑 `src/plugins/presentation/my-first-plugin/src/metadata.ts`:

```typescript
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export const PLUGIN_METADATA: PluginMetadata = {
  id: 'my-first-plugin',           // 改为你的插件ID
  name: 'My First Plugin',          // 改为你的插件名称
  version: '0.1.0',
  type: 'control' as PluginType,    // 改为你的插件类型
  description: '我的第一个插件',
  author: 'Your Name',
  capabilities: ['render', 'update', 'resize'],
  category: 'presentation',
  platformVersion: '0.1.0',
  configSchema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        default: 'Hello World'
      }
    }
  }
};
```

## 🎨 步骤 3: 添加你的逻辑（3分钟）

编辑 `src/plugins/presentation/my-first-plugin/src/index.ts`，找到 `render()` 方法中的 `// 🎯 YOUR PLUGIN LOGIC STARTS HERE` 部分：

```typescript
async render(container: HTMLElement, data: any, config?: any): Promise<void> {
  // ✅ 这些是自动的 - 不要修改！
  this.setupContainer(container);
  const mergedConfig = this.mergeConfig(config);
  const extractedData = this.extractData(data);
  
  this.markLoading();
  container.innerHTML = '';

  try {
    // ============================================
    // 🎯 你的插件逻辑从这里开始
    // ============================================
    
    const title = this.getConfig().title || 'Hello World';
    
    // 创建简单的HTML内容
    const contentDiv = document.createElement('div');
    contentDiv.style.cssText = `
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      color: #333;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 8px;
    `;
    contentDiv.textContent = title;
    container.appendChild(contentDiv);
    
    // ============================================
    // 🎯 你的插件逻辑到这里结束
    // ============================================
    
    this.markRendered();
  } catch (error) {
    this.handleError(error as Error);
    throw error;
  }
}
```

## ✅ 完成！

你的插件已经：
- ✅ **自动注册** - 无需手动注册，系统自动发现
- ✅ **可以使用** - 在仪表板JSON中使用 `pluginId: 'my-first-plugin'`
- ✅ **自动处理** - 容器设置、配置合并、数据提取都已自动处理

## 🧪 测试你的插件

1. 启动开发服务器：
   ```bash
   yarn dev
   ```

2. 在仪表板JSON中使用：
   ```json
   {
     "id": "test-plugin",
     "type": "control",
     "pluginId": "my-first-plugin",
     "config": {
       "title": "我的第一个插件！"
     }
   }
   ```

3. 查看结果 - 你应该看到一个漂亮的渐变背景卡片，显示你的标题！

## 🎓 你学到了什么？

1. **自动发现系统** - 插件通过 `plugin-list.ts` 自动注册
2. **基础类辅助方法** - `setupContainer()`, `mergeConfig()`, `extractData()` 处理所有样板代码
3. **最小代码** - 你只需要关注核心逻辑，其他都是自动的

## 📚 下一步

- 📖 [查看简单示例](../../src/plugins/examples/simple-counter-plugin/) - 学习更复杂的交互
- 📋 [完整开发指南](./PLUGIN_DEVELOPMENT.md) - 深入了解插件开发
- 🔍 [查看其他插件](../../src/plugins/presentation/) - 学习最佳实践

## 💡 常见问题

**Q: 为什么我的插件没有显示？**  
A: 检查 `plugin-list.ts` 文件是否存在，并且导出了 `pluginList` 和 `pluginClass`。

**Q: 如何添加配置选项？**  
A: 在 `metadata.ts` 的 `configSchema` 中添加属性，然后在代码中使用 `this.getConfig().yourProperty` 访问。

**Q: 如何添加交互功能？**  
A: 在 `render()` 方法中创建DOM元素后，添加事件监听器：
```typescript
const button = document.createElement('button');
button.addEventListener('click', () => {
  // 你的交互逻辑
});
```

**Q: 如何更新插件？**  
A: 实现 `update()` 方法，或者简单地重新调用 `render()`：
```typescript
async update(data: any, config?: any): Promise<void> {
  if (this.getContainer()) {
    await this.render(this.getContainer()!, data, config);
  }
}
```

---

**恭喜！你已经创建了第一个插件！** 🎉

现在你可以：
- 添加更多功能
- 使用Vue组件（查看模板中的示例）
- 添加样式和主题支持
- 实现数据可视化

继续探索，享受插件开发的乐趣！

