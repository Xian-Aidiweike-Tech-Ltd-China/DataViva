import { BasePlugin } from '@/plugins/base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

/**
 * Template for creating a new utility plugin
 * 
 * 🎯 AS A NEW DEVELOPER: You only need to focus on YOUR PLUGIN LOGIC!
 * 
 * Utility plugins provide services and functionality that don't render UI.
 * They typically:
 * - Process data or input
 * - Provide services to other plugins
 * - Handle background tasks
 * - Emit events
 * 
 * Everything else is handled automatically:
 * - Event handling → this.emit(), this.broadcastToPlugins()
 * - Configuration management → this.setConfig(), this.getConfig()
 * - Lifecycle tracking → this.markRendered(), this.markLoading()
 * - Error handling → this.handleError()
 * 
 * Instructions:
 * 1. Replace 'MyUtilityPlugin' with your plugin class name
 * 2. Update the metadata object with your plugin information
 * 3. Add YOUR LOGIC in initialize(), render() (if needed), and update() methods
 * 4. That's it! Everything else is automatic.
 */

export default class MyUtilityPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-utility-plugin',
    name: 'My Utility Plugin',
    version: '1.0.0',
    type: 'control' as PluginType, // Change to appropriate type
    description: 'A template utility plugin for the data visualization platform',
    author: 'Your Name',
    capabilities: ['process', 'emit-events'], // Add your plugin's capabilities
    category: 'utility', // Must be 'utility' for utility plugins
    configSchema: {
      type: 'object',
      properties: {
        // Define your plugin's configuration schema
        enabled: {
          type: 'boolean',
          description: 'Enable the plugin',
          default: true
        },
        options: {
          type: 'object',
          description: 'Plugin options'
        }
      }
    }
  };

  // Plugin state - add your private properties here
  // private isInitialized: boolean = false;
  // private serviceInstance: any = null;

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
    // e.g., set up services, initialize APIs, start background tasks, etc.
    
  }

  /**
   * Render the plugin (optional for utility plugins)
   * 
   * 🎯 OPTIONAL: Only implement if you need a UI
   * 
   * Most utility plugins don't need rendering - they run in the background.
   * Only add this if you need a visible UI (e.g., status indicator, control button).
   */
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ AUTOMATIC: Config merging
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // ✅ AUTOMATIC: Data extraction
    if (data) {
      const extractedData = this.extractData(data);
      if (extractedData) {
        this.setData(extractedData);
      }
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 YOUR UI LOGIC (if needed)
      // ============================================
      // Most utility plugins don't need UI - they run in the background
      // Only add UI if you need a status indicator, control button, etc.
      
      // Example: Simple status indicator
      const statusDiv = document.createElement('div');
      statusDiv.className = 'utility-plugin-status';
      statusDiv.textContent = 'Utility Plugin Active';
      container.appendChild(statusDiv);
      
      // ============================================
      // 🎯 YOUR UI LOGIC ENDS HERE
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
   */
  async update(data: any, config?: any): Promise<void> {
    // ✅ AUTOMATIC: Config preservation
    if (config) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    
    // ✅ AUTOMATIC: Data extraction
    if (data) {
      const extractedData = this.extractData(data);
      if (extractedData) {
        this.setData(extractedData);
      }
    }

    try {
      // ============================================
      // 🎯 YOUR UPDATE LOGIC STARTS HERE
      // ============================================
      // Update your service, restart background tasks, etc.
      
      // Example: Restart service with new config
      // if (this.serviceInstance) {
      //   this.serviceInstance.update(this.getConfig());
      // }
      
      // ============================================
      // 🎯 YOUR UPDATE LOGIC ENDS HERE
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Destroy the plugin and clean up resources
   * 
   * 🎯 IMPORTANT: Clean up all resources here
   * 
   * Utility plugins often have background tasks, event listeners, or services
   * that need to be cleaned up.
   */
  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR CLEANUP LOGIC (if needed)
      // ============================================
      // Example: Stop background tasks
      // if (this.backgroundTask) {
      //   clearInterval(this.backgroundTask);
      //   this.backgroundTask = null;
      // }
      
      // Example: Remove event listeners
      // if (this.eventListener) {
      //   window.removeEventListener('event', this.eventListener);
      // }
      
      // Example: Stop services
      // if (this.serviceInstance) {
      //   this.serviceInstance.stop();
      //   this.serviceInstance = null;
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
      enabled: true,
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

  /**
   * Example: Emit events to other plugins
   * 
   * Utility plugins often emit events that other plugins can listen to.
   */
  private emitEvent(eventName: string, data: any): void {
    // Emit typed event (platform-wide)
    this.handleInteraction(eventName, null, data);
    
    // Or broadcast to specific plugins
    // this.broadcastToPlugins(eventName, data, { scope: 'dashboard' });
  }
}

