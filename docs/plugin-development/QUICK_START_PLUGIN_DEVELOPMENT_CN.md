# 快速开始：插件开发

## 🚀 最简单的创建插件方式

### 方式一：交互式创建器（推荐新手使用）

只需运行此命令并按照提示操作：

```bash
yarn create-plugin-interactive
```

交互式创建器将：
- ✅ 逐步引导您完成每个步骤
- ✅ 询问您关于插件的问题
- ✅ 自动创建所有必要的文件
- ✅ 自动注册您的插件
- ✅ 设置项目结构

**就这样！** 您的插件已准备就绪。

### 方式二：命令行创建器（适合高级用户）

```bash
yarn create-plugin --name my-chart --type visualization --plugin-type chart --vue-component --utils --types --schema
```

## 📝 创建后需要做什么

1. **打开您的插件文件：**
   ```
   src/plugins/presentation/my-chart-plugin/src/index.ts
   ```

2. **在 `render()` 方法中添加您的逻辑：**
   ```typescript
   async render(container: HTMLElement, data: any, config?: any): Promise<void> {
     // 这之前的所有内容都是自动的 - 不要修改！
     this.setupContainer(container);
     const mergedConfig = this.mergeConfig(config);
     const extractedData = this.extractData(data);
     
     // 🎯 在这里添加您的插件逻辑
     // 示例：创建一个简单的图表
     const chartElement = document.createElement('div');
     chartElement.textContent = '我的图表';
     container.appendChild(chartElement);
     
     this.markRendered();
   }
   ```

3. **添加更新逻辑（如果需要）：**
   ```typescript
   async update(data: any, config?: any): Promise<void> {
     // 🎯 在这里添加您的更新逻辑
     // 大多数插件只需要重新渲染
     if (this.getContainer()) {
       await this.render(this.getContainer()!, data, config);
     }
   }
   ```

4. **测试您的插件：**
   ```bash
   yarn dev
   ```

## 🎯 完成！

您的插件已经：
- ✅ 创建完成
- ✅ 已注册
- ✅ 可以在仪表板中使用

## 📚 需要更多帮助？

- 📖 [插件结构指南](../plugin-management/PLUGIN_STRUCTURE_GUIDE_CN.md) - 插件结构可视化指南
- 📋 [插件元数据系统](./PLUGIN_METADATA_CN.md) - 了解元数据架构
- 📘 [PLUGIN_DEVELOPMENT.md](./PLUGIN_DEVELOPMENT.md) - 详细文档
- 🔍 查看 `src/plugins/presentation/` 中的现有插件作为示例
- 💬 阅读模板文件中的注释获取详细说明

## 💡 提示

1. **从简单开始**：先创建一个基本插件，然后添加功能
2. **使用模板**：模板包含常见模式的示例
3. **查看示例**：查看现有插件如 `card-plugin` 或 `table-plugin`
4. **提问**：代码中有有用的注释解释每个部分

---

**祝您插件开发愉快！** 🎉

