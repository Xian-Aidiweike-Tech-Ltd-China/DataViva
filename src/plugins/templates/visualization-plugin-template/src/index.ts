import { BaseVisualizationPlugin } from '../../../visualization/BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

/**
 * Template for creating a new visualization plugin
 * 
 * This template provides a complete structure for third-party developers
 * to create visualization plugins that conform to the platform standards.
 * 
 * Instructions:
 * 1. Replace 'MyVisualizationPlugin' with your plugin class name
 * 2. Update the metadata object with your plugin information
 * 3. Implement the required methods: initialize, render, update, destroy, resize, setTheme
 * 4. Add your custom logic and dependencies
 * 5. Update package.json with your plugin information
 */

export default class MyVisualizationPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-visualization-plugin',
    name: 'My Visualization Plugin',
    version: '1.0.0',
    type: 'chart' as PluginType, // Change to appropriate type: 'chart' | 'map' | 'table' | 'kpi' | 'ai-insight' | 'vr-scene' | 'control' | 'navigation'
    description: 'A template visualization plugin for the data visualization platform',
    author: 'Your Name',
    capabilities: ['render', 'update', 'resize', 'interactive'], // Add your plugin's capabilities
    category: 'visualization', // Plugin category
    configSchema: {
      type: 'object',
      properties: {
        // Define your plugin's configuration schema
        title: {
          type: 'string',
          description: 'Plugin title',
          default: 'My Visualization'
        },
        data: {
          type: 'array',
          description: 'Data to visualize'
        },
        options: {
          type: 'object',
          description: 'Visualization options'
        }
      },
      required: ['data'] // Specify required configuration properties
    }
  };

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
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    // this.isInitialized = true;
    
    // Add your initialization logic here
    // e.g., load external libraries, set up event listeners, etc.
    
    console.log(`[${this.metadata.id}] Plugin initialized successfully`);
  }

  /**
   * Render the plugin in the provided container
   * Called when the plugin needs to be displayed
   */
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }

    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    
    if (data) {
      this.setData(data);
    }

    // Clear container
    container.innerHTML = '';

    try {
      // Add your rendering logic here
      // e.g., create DOM elements, initialize charts, etc.
      
      // Example: Create a simple div with content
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
      
      const title = this.getConfig().title || 'My Visualization';
      contentDiv.textContent = title;
      
      container.appendChild(contentDiv);
      
      console.log(`[${this.metadata.id}] Plugin rendered successfully`);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to render plugin:`, error);
      throw error;
    }
  }

  /**
   * Update the plugin with new data or configuration
   * Called when data or configuration changes
   */
  async update(data: any, config?: any): Promise<void> {
    if (!this.container) return;

    this.setConfig({ ...this.getConfig(), ...config });
    
    if (data) {
      this.setData(data);
    }

    try {
      // Add your update logic here
      // e.g., update charts, refresh data, etc.
      
      console.log(`[${this.metadata.id}] Plugin updated successfully`);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to update plugin:`, error);
      throw error;
    }
  }

  /**
   * Handle plugin resize
   * Called when the container size changes
   */
  resize(): void {
    if (!this.container) return;

    try {
      // Add your resize logic here
      // e.g., resize charts, adjust layouts, etc.
      
      console.log(`[${this.metadata.id}] Plugin resized`);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to resize plugin:`, error);
    }
  }

  /**
   * Set the plugin theme
   * Called when the theme changes
   */
  setTheme(theme: string | object): void {
    try {
      // Add your theme logic here
      // e.g., update colors, apply theme styles, etc.
      
      console.log(`[${this.metadata.id}] Theme set:`, theme);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to set theme:`, error);
    }
  }

  /**
   * Destroy the plugin and clean up resources
   * Called when the plugin is removed
   */
  async destroy(): Promise<void> {
    try {
      // Add your cleanup logic here
      // e.g., remove event listeners, dispose of charts, etc.
      
      if (this.container) {
        this.container.innerHTML = '';
      }
      
      // this.isInitialized = false;
      
      console.log(`[${this.metadata.id}] Plugin destroyed`);
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to destroy plugin:`, error);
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
