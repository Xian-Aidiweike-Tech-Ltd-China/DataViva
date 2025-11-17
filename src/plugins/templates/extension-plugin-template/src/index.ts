import { BasePlugin } from '@/plugins/base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

/**
 * Template for creating a new extension plugin
 * 
 * 🎯 AS A NEW DEVELOPER: You only need to focus on YOUR EXTENSION LOGIC!
 * 
 * Extension plugins extend platform functionality at a deeper level:
 * - Middleware/interceptors
 * - Authentication providers
 * - Export/import handlers
 * - Custom renderers
 * - Platform hooks
 * - Core functionality extensions
 * 
 * Everything else is handled automatically:
 * - Event handling → this.emit(), this.broadcastToPlugins()
 * - Configuration management → this.setConfig(), this.getConfig()
 * - Lifecycle tracking → this.markRendered(), this.markLoading()
 * - Error handling → this.handleError()
 * 
 * Instructions:
 * 1. Replace 'MyExtensionPlugin' with your plugin class name
 * 2. Update the metadata object with your plugin information
 * 3. Add YOUR LOGIC in initialize() and extension methods
 * 4. That's it! Everything else is automatic.
 */

export default class MyExtensionPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-extension-plugin',
    name: 'My Extension Plugin',
    version: '1.0.0',
    type: 'control' as PluginType, // Extension plugins typically use 'control' type
    description: 'A template extension plugin for the data visualization platform',
    author: 'Your Name',
    capabilities: ['extend', 'intercept', 'hook'], // Add your plugin's capabilities
    category: 'extension', // Must be 'extension' for extension plugins
    configSchema: {
      type: 'object',
      properties: {
        // Define your extension configuration schema
        enabled: {
          type: 'boolean',
          description: 'Enable the extension',
          default: true
        },
        options: {
          type: 'object',
          description: 'Extension options'
        }
      }
    }
  };

  // Extension state
  private hooks: Map<string, Function[]> = new Map();
  private interceptors: Function[] = [];

  constructor() {
    super();
  }

  /**
   * Initialize the extension plugin with configuration
   * Called once when the extension is first loaded
   */
  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    
    // ============================================
    // 🎯 YOUR EXTENSION INITIALIZATION LOGIC
    // ============================================
    // Set up hooks, interceptors, middleware, etc.
    
    // Example: Register platform hooks
    // this.registerHook('before-render', this.beforeRender.bind(this));
    // this.registerHook('after-render', this.afterRender.bind(this));
    
    // Example: Register interceptors
    // this.registerInterceptor(this.requestInterceptor.bind(this));
    
    // ============================================
  }

  /**
   * Render the extension plugin (optional)
   * 
   * 🎯 OPTIONAL: Only implement if you need a UI
   * 
   * Most extension plugins don't need rendering - they extend functionality.
   * Only add this if you need a control panel or status UI.
   */
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ AUTOMATIC: Config merging
    if (config) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 YOUR UI LOGIC (if needed)
      // ============================================
      // Example: Extension status indicator
      const statusDiv = document.createElement('div');
      statusDiv.className = 'extension-status';
      statusDiv.textContent = 'Extension Active';
      container.appendChild(statusDiv);
      
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Update the extension plugin
   */
  async update(data: any, config?: any): Promise<void> {
    if (config) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
      
      // Re-initialize if config changed significantly
      // await this.initialize(this.getConfig());
    }
  }

  /**
   * Register a platform hook
   * 
   * 🎯 EXTENSION METHOD: Register hooks to extend platform behavior
   */
  registerHook(hookName: string, callback: Function): void {
    if (!this.hooks.has(hookName)) {
      this.hooks.set(hookName, []);
    }
    this.hooks.get(hookName)!.push(callback);
    
    // Emit hook registered event
    this.emit('extension:hook-registered', { hookName, extensionId: this.metadata.id });
  }

  /**
   * Unregister a platform hook
   */
  unregisterHook(hookName: string, callback: Function): void {
    const callbacks = this.hooks.get(hookName);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  /**
   * Execute hooks for a given hook name
   */
  async executeHook(hookName: string, data?: any): Promise<any> {
    const callbacks = this.hooks.get(hookName);
    if (!callbacks || callbacks.length === 0) {
      return data;
    }
    
    let result = data;
    for (const callback of callbacks) {
      result = await callback(result);
    }
    return result;
  }

  /**
   * Register an interceptor
   * 
   * 🎯 EXTENSION METHOD: Register interceptors to intercept platform operations
   */
  registerInterceptor(interceptor: Function): void {
    this.interceptors.push(interceptor);
    this.emit('extension:interceptor-registered', { extensionId: this.metadata.id });
  }

  /**
   * Execute interceptors
   */
  async executeInterceptors(data: any, context?: any): Promise<any> {
    let result = data;
    for (const interceptor of this.interceptors) {
      result = await interceptor(result, context);
    }
    return result;
  }

  /**
   * Destroy the extension plugin and clean up resources
   */
  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR CLEANUP LOGIC
      // ============================================
      // Remove all hooks
      this.hooks.clear();
      
      // Remove all interceptors
      this.interceptors = [];
      
      // Emit extension removed event
      this.emit('extension:removed', { extensionId: this.metadata.id });
      
      // ✅ AUTOMATIC: Container and lifecycle cleanup
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Get the plugin's default configuration
   */
  getDefaultConfig(): any {
    return {
      enabled: true,
      options: {}
    };
  }
}

