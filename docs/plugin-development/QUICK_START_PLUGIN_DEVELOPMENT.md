# Quick Start: Plugin Development

## 🚀 The Easiest Way to Create a Plugin

### Option 1: Interactive Creator (Recommended for Beginners)

Just run this command and follow the prompts:

```bash
yarn create-plugin-interactive
```ts

The interactive creator will:
- ✅ Guide you through each step
- ✅ Ask you questions about your plugin
- ✅ Create all necessary files automatically
- ✅ Auto-register your plugin
- ✅ Set up the project structure

**That's it!** Your plugin is ready to use.

### Option 2: Command-Line Creator (For Advanced Users)

```bash
yarn create-plugin --name my-chart --type visualization --plugin-type chart --vue-component --utils --types --schema
```ts

## 📝 What You Need to Do After Creation

1. **Open your plugin file:**
   ```
   src/plugins/presentation/my-chart-plugin/src/index.ts
   ```

2. **Add your logic in the `render()` method:**
   ```typescript
   async render(container: HTMLElement, data: any, config?: any): Promise<void> {
     // Everything above this is automatic - don't change it!
     this.setupContainer(container);
     const mergedConfig = this.mergeConfig(config);
     const extractedData = this.extractData(data);
     
     // 🎯 ADD YOUR PLUGIN LOGIC HERE
     // Example: Create a simple chart
     const chartElement = document.createElement('div');
     chartElement.textContent = 'My Chart';
     container.appendChild(chartElement);
     
     this.markRendered();
   }
   ```ts

3. **Add update logic (if needed):**
   ```typescript
   async update(data: any, config?: any): Promise<void> {
     // 🎯 ADD YOUR UPDATE LOGIC HERE
     // Most plugins just need to re-render
     if (this.getContainer()) {
       await this.render(this.getContainer()!, data, config);
     }
   }
   ```ts

4. **Test your plugin:**
   ```bash
   yarn dev
   ```

## 🎯 That's It!

Your plugin is:
- ✅ Created
- ✅ Registered
- ✅ Ready to use in dashboards

## 📚 Need More Help?

- 📖 [Plugin Structure Guide](../plugin-management/PLUGIN_STRUCTURE_GUIDE.md) - Visual guide to plugin structure
- 📋 [Plugin Metadata System](./PLUGIN_METADATA.md) - Understanding the metadata architecture
- 📘 [PLUGIN_DEVELOPMENT.md](./PLUGIN_DEVELOPMENT.md) - Detailed documentation
- 🔍 Check existing plugins in `src/plugins/presentation/` for examples
- 💬 Read the template file comments for detailed explanations

## 💡 Tips

1. **Start Simple**: Create a basic plugin first, then add features
2. **Use Templates**: The template includes examples for common patterns
3. **Check Examples**: Look at existing plugins like `card-plugin` or `table-plugin`
4. **Ask Questions**: The code has helpful comments explaining each part

---

**Happy Plugin Development!** 🎉

