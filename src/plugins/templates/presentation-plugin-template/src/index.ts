import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';

/**
 * Template for creating a new visualization plugin
 * 
 * 🎯 AS A NEW DEVELOPER: You only need to focus on YOUR PLUGIN LOGIC!
 * 
 * Everything else is handled automatically:
 * - Container setup and styling → this.setupContainer()
 * - Config merging with data sources → this.mergeConfig()
 * - Data format conversion → this.extractData()
 * - Style preservation → this.shouldPreserveConfig()
 * - Lifecycle tracking → this.markRendered(), this.markLoading()
 * - Error handling → this.handleError()
 * - Container cleanup → super.destroy()
 * 
 * Instructions:
 * 1. Replace 'MyPresentationPlugin' with your plugin class name
 * 2. Update metadata in src/metadata.ts (single source of truth)
 * 3. Add YOUR LOGIC in render() and update() methods
 * 4. That's it! Everything else is automatic.
 */

export default class MyPresentationPlugin extends BasePresentationPlugin {
  /** Plugin metadata - imported from metadata.ts (single source of truth) */
  readonly metadata = PLUGIN_METADATA;

  // Plugin state - add your private properties here
  // protected container?: HTMLElement;
  // private _config: any = {};
  // private isInitialized: boolean = false;

  constructor() {
    super();
  }

  /**
   * Initialize the plugin with configuration
   * Called once when the plugin is first loaded
   */
  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    // this.isInitialized = true;
    
    // Add your initialization logic here
    // e.g., load external libraries, set up event listeners, etc.
    
  }

  /**
   * Render the plugin in the provided container
   * 
   * 🎯 THIS IS WHERE YOUR PLUGIN LOGIC GOES!
   * 
   * Everything above the "YOUR LOGIC" comment is automatic - you don't need to change it.
   * Just add your rendering code in the try block.
   */
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ AUTOMATIC: Container setup (handles all styling)
    this.setupContainer(container);
    
    // ✅ AUTOMATIC: Config merging (merges with data source defaults)
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // ✅ AUTOMATIC: Data extraction (handles UnifiedDataSet format)
    const extractedData = this.extractData(data);
    if (extractedData) {
      this.setData(extractedData);
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 YOUR PLUGIN LOGIC STARTS HERE
      // ============================================
      // Replace this example with your actual visualization logic
      
      // Example 1: Simple HTML rendering
      const title = this.getConfig().title || 'My Visualization';
      const contentDiv = document.createElement('div');
      contentDiv.className = 'my-visualization-content';
      contentDiv.style.cssText = `
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #f5f5f5;
        border-radius: 4px;
      `;
      contentDiv.textContent = title;
      container.appendChild(contentDiv);
      
      // Example 2: Using a chart library (uncomment and modify)
      // const chartLib = await import('your-chart-library');
      // this.chart = chartLib.createChart(container, {
      //   data: extractedData,
      //   config: this.getConfig()
      // });
      
      // Example 3: Using Vue 3 Single File Component (SFC) - RECOMMENDED for complex UI
      // Step 1: Create your Vue SFC in src/components/MyComponent.vue:
      //   <template>
      //     <div class="my-plugin">
      //       <h3>{{ config.title }}</h3>
      //       <div>{{ JSON.stringify(data) }}</div>
      //     </div>
      //   </template>
      //   <script setup lang="ts">
      //   import { computed } from 'vue';
      //   const props = defineProps<{ config: any; data: any }>();
      //   </script>
      //   <style scoped>
      //   .my-plugin { padding: 20px; }
      //   </style>
      // 
      // Step 2: Import and use it here:
      // import { createApp, reactive } from 'vue';
      // import MyComponent from './components/MyComponent.vue';
      // 
      // // Create reactive state for Vue reactivity
      // this.reactiveState = reactive({
      //   config: this.getConfig(),
      //   data: extractedData
      // });
      // 
      // // Create and mount Vue app with your SFC
      // this.vueApp = createApp(MyComponent, {
      //   config: this.reactiveState.config,
      //   data: this.reactiveState.data
      // });
      // this.vueApp.mount(container);
      // 
      // Note: In update(), just update this.reactiveState - Vue SFC handles rendering automatically!
      
      // ============================================
      // 🎯 YOUR PLUGIN LOGIC ENDS HERE
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Update the plugin with new data or configuration
   * 
   * 🎯 THIS IS WHERE YOUR UPDATE LOGIC GOES!
   * 
   * Everything above the "YOUR LOGIC" comment is automatic - you don't need to change it.
   * Just add your update code in the try block.
   */
  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // ✅ AUTOMATIC: Config preservation (preserves styles during data-only updates)
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    
    // ✅ AUTOMATIC: Data extraction
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
    }

    try {
      // ============================================
      // 🎯 YOUR UPDATE LOGIC STARTS HERE
      // ============================================
      // Replace this example with your actual update logic
      
      // Example 1: Update HTML content
      const title = this.getConfig().title || 'My Visualization';
      const container = this.getContainer()!;
      const contentDiv = container.querySelector('.my-visualization-content');
      if (contentDiv) {
        contentDiv.textContent = title;
      }
      
      // Example 2: Update chart (if using chart library)
      // if (this.chart) {
      //   this.chart.update({
      //     data: this.getData(),
      //     config: this.getConfig()
      //   });
      // }
      
      // Example 3: Vue components update automatically via reactivity
      // No code needed - Vue handles it automatically!
      
      // ============================================
      // 🎯 YOUR UPDATE LOGIC ENDS HERE
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Handle plugin resize
   * 
   * 🎯 OPTIONAL: Only override if you need custom resize handling
   * 
   * Most plugins don't need this - container resize is handled automatically.
   * Only add code here if your visualization needs special resize behavior.
   */
  resize(): void {
    const container = this.getContainer();
    if (!container) return;

    try {
      // ============================================
      // 🎯 YOUR RESIZE LOGIC (if needed)
      // ============================================
      // Example: Resize chart
      // if (this.chart) {
      //   this.chart.resize();
      // }
      
      // Most plugins don't need anything here!
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Set the plugin theme
   * 
   * 🎯 OPTIONAL: Only override if you support themes
   * 
   * Most plugins don't need this - themes are applied via config.
   * Only add code here if you need custom theme handling.
   */
  setTheme(_theme: string | object): void {
    try {
      // ============================================
      // 🎯 YOUR THEME LOGIC (if needed)
      // ============================================
      // Example: Apply theme colors
      // if (typeof theme === 'object' && theme.colors) {
      //   this.applyThemeColors(theme.colors);
      // }
      
      // Most plugins don't need anything here!
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to set theme:`, error);
    }
  }

  /**
   * Destroy the plugin and clean up resources
   * 
   * 🎯 OPTIONAL: Only override if you need custom cleanup
   * 
   * Most plugins only need to dispose of chart/library instances.
   * Container and lifecycle cleanup is handled automatically by super.destroy().
   */
  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR CLEANUP LOGIC (if needed)
      // ============================================
      // Example: Dispose chart
      // if (this.chart) {
      //   this.chart.dispose();
      //   this.chart = null;
      // }
      
      // Example: Remove event listeners
      // if (this.eventListener) {
      //   window.removeEventListener('resize', this.eventListener);
      // }
      
      // ✅ AUTOMATIC: Container and lifecycle cleanup
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Get the plugin's default configuration
   * Override this method to provide default values
   */
  getDefaultConfig(): any {
    return {
      title: 'My Visualization',
      data: [],
      options: {}
    };
  }

  /**
   * Validate the plugin configuration
   * Override this method to add custom validation
   */
  validateConfig(config: any): boolean {
    // Basic validation - add your custom validation logic here
    return typeof config === 'object' && config !== null;
  }
}

/**
 * ============================================
 * 💡 COMMON QUESTIONS & TROUBLESHOOTING
 * ============================================
 * 
 * Q: Why isn't my plugin showing up?
 * A: Check that:
 *    - plugin-list.ts exists and exports both pluginList and pluginClass
 *    - Your plugin is in the correct directory (src/plugins/presentation/ or src/plugins/data-source/)
 *    - The plugin ID in metadata.ts matches the plugin-list.ts
 * 
 * Q: How do I add configuration options?
 * A: 
 *    1. Add the property to configSchema in metadata.ts:
 *       properties: {
 *         myOption: { type: 'string', default: 'defaultValue' }
 *       }
 *    2. Access it in your code: this.getConfig().myOption
 * 
 * Q: How do I add interactive features?
 * A: 
 *    In render(), after creating DOM elements:
 *    const button = document.createElement('button');
 *    button.addEventListener('click', () => {
 *      // Your interaction logic
 *    });
 * 
 * Q: How do I update the plugin when data changes?
 * A: 
 *    Implement update() method:
 *    async update(data: any, config?: any): Promise<void> {
 *      if (this.getContainer()) {
 *        await this.render(this.getContainer()!, data, config);
 *      }
 *    }
 * 
 * Q: How do I use Vue components?
 * A: 
 *    See the commented example in render() method (lines 105-139)
 *    Or check: src/plugins/examples/chart-vue-plugin/
 * 
 * Q: How do I handle errors?
 * A: 
 *    Use this.handleError(error) - it's already set up!
 *    Wrap your code in try-catch blocks
 * 
 * Q: What's the difference between render() and update()?
 * A: 
 *    - render(): Called when plugin is first created or container changes
 *    - update(): Called when data or config changes (more frequent)
 *    - For simple plugins, update() can just call render()
 * 
 * Q: How do I access data from data sources?
 * A: 
 *    The data parameter in render()/update() is already extracted!
 *    Use this.extractData(data) if you need to re-extract
 *    Or access this.getData() to get the current data
 * 
 * Q: How do I preserve styles during data-only updates?
 * A: 
 *    Use this.shouldPreserveConfig(config) in update():
 *    if (!this.shouldPreserveConfig(config)) {
 *      // Only merge config if it's not a data-only update
 *      const mergedConfig = this.mergeConfig(config);
 *    }
 * 
 * Q: Where can I find more examples?
 * A: 
 *    - Simple: src/plugins/examples/simple-counter-plugin/
 *    - Medium: src/plugins/examples/chart-vue-plugin/
 *    - Complex: src/plugins/presentation/gis-plugin/
 * 
 * Q: How do I test my plugin?
 * A: 
 *    1. Start dev server: yarn dev
 *    2. Add plugin to dashboard JSON with pluginId: 'your-plugin-id'
 *    3. Check browser console for errors
 *    4. Use browser dev tools to inspect DOM
 * 
 * ============================================
 * 📚 More Help
 * ============================================
 * 
 * - Quick Start: docs/plugin-development/5_MINUTE_QUICK_START.md
 * - Full Guide: docs/plugin-development/PLUGIN_DEVELOPMENT.md
 * - Architecture: docs/plugin-development/ARCHITECTURE_DECISIONS.md
 * - Performance: docs/plugin-development/PERFORMANCE_OPTIMIZATION.md
 * 
 */
