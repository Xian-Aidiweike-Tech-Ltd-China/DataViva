/**
 * Chart Vue Plugin - Medium Complexity Example
 * 
 * This example demonstrates:
 * - Using Vue 3 Single File Components (SFC)
 * - Data visualization with charts
 * - Reactive state management with Vue
 * - Component lifecycle handling
 * - Responsive chart rendering
 * 
 * Complexity Level: Medium
 * - Simple Counter: ~150 lines (Level 1)
 * - This Plugin: ~300 lines (Level 2)
 * - GIS Plugin: ~2000+ lines (Level 3)
 */

import { createApp, reactive, h } from 'vue';
import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';
import SimpleChart from './components/SimpleChart.vue';

export default class ChartVuePlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  // Vue app instance
  private vueApp: any = null;
  
  // Reactive state for Vue component
  private reactiveState: {
    config: any;
    data: any;
  } | null = null;

  /**
   * Get plugin-specific default values
   */
  protected getPluginDefaults(): any {
    return {
      title: 'My Chart',
      chartType: 'bar',
      colors: ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399'],
      showLegend: true
    };
  }

  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
  }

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
      
      // Create reactive state for Vue reactivity
      this.reactiveState = reactive({
        config: this.getConfig(),
        data: extractedData || []
      });
      
      // Create and mount Vue app with your SFC
      const self = this;
      this.vueApp = createApp({
        render() {
          return h(SimpleChart, {
            config: self.reactiveState!.config,
            data: self.reactiveState!.data
          });
        }
      });
      
      this.vueApp.mount(container);
      
      // ============================================
      // 🎯 YOUR PLUGIN LOGIC ENDS HERE
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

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
      
      // Update reactive state - Vue SFC handles rendering automatically!
      if (this.reactiveState) {
        if (config) {
          this.reactiveState.config = { ...this.reactiveState.config, ...this.getConfig() };
        }
        if (data) {
          this.reactiveState.data = this.getData();
        }
      }
      
      // ============================================
      // 🎯 YOUR UPDATE LOGIC ENDS HERE
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  resize(): void {
    // Vue component handles resize automatically via window resize listener
    // No additional code needed!
  }

  setTheme(_theme: string | object): void {
    // Themes are applied via config merging
    // No custom theme handling needed
  }

  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR CLEANUP LOGIC (if needed)
      // ============================================
      
      // Unmount Vue app
      if (this.vueApp) {
        this.vueApp.unmount();
        this.vueApp = null;
      }
      
      this.reactiveState = null;
      
      // ✅ AUTOMATIC: Container and lifecycle cleanup
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }
}

