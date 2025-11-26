import { BasePlugin } from '@/plugins/base/BasePlugin';
import type { UnifiedDataResponse, DataSchema, FieldSchema } from '@/types/data-protocol';
import { PLUGIN_METADATA } from './metadata';

/**
 * Template for creating a new data source plugin
 * 
 * This template provides a complete structure for third-party developers
 * to create data source plugins that conform to the platform standards.
 * 
 * Instructions:
 * 1. Replace 'MyDataSourcePlugin' with your plugin class name
 * 2. Update metadata in src/metadata.ts (single source of truth)
 * 3. Implement the required methods: initialize, render, update, destroy
 * 4. Add your custom data fetching logic
 * 5. Update package.json with your plugin information
 */

export default class MyDataSourcePlugin extends BasePlugin {
  /** Plugin metadata - imported from metadata.ts (single source of truth) */
  readonly metadata = PLUGIN_METADATA;

  // Plugin state - add your private properties here
  // private _config: any = {};
  // private _isInitialized: boolean = false;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();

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
    // e.g., establish connections, validate configuration, etc.
    
  }

  /**
   * Render the plugin (data source plugins typically don't render UI)
   * Called when the plugin needs to be displayed
   */
  async render(_container: HTMLElement, _data: any, _config?: any): Promise<void> {
    // Data source plugins typically don't render UI
  }

  /**
   * Update the plugin with new configuration
   * Called when configuration changes
   */
  async update(_data: any, config?: any): Promise<void> {
    this.setConfig({ ...this.getConfig(), ...config });
    
  }

  /**
   * Destroy the plugin and clean up resources
   * Called when the plugin is removed
   */
  async destroy(): Promise<void> {
    try {
      // Add your cleanup logic here
      // e.g., close connections, clear cache, etc.
      
      this.cache.clear();
      // this.isInitialized = false;
      
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to destroy plugin:`, error);
    }
  }

  /**
   * Fetch data from the data source
   * This is the main method for data source plugins
   */
  async fetchData(query?: any): Promise<UnifiedDataResponse> {
    try {
      // Add your data fetching logic here
      // e.g., make API calls, query databases, read files, etc.
      
      const source = this.getConfig().source || 'my-source';
      
      // Example: Return mock data
      const mockData = [
        { id: 1, name: 'Item 1', value: 100 },
        { id: 2, name: 'Item 2', value: 200 },
        { id: 3, name: 'Item 3', value: 300 }
      ];

      return {
        data: mockData,
        metadata: {
          source: source,
          timestamp: Date.now(),
          query: query
        }
      };
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to fetch data:`, error);
      
      return {
        data: [],
        metadata: {
          source: this.getConfig().source || 'my-source',
          timestamp: Date.now()
        },
        errors: [error instanceof Error ? error.message : 'Unknown error occurred']
      };
    }
  }

  /**
   * Test the connection to the data source
   * Optional method for validating connectivity
   */
  async testConnection(): Promise<boolean> {
    try {
      // Add your connection test logic here
      // e.g., ping server, validate credentials, etc.
      
      return true; // Return true if connection is successful
    } catch (error) {
      console.error(`[${this.metadata.id}] Connection test failed:`, error);
      return false;
    }
  }

  /**
   * Get the data schema from the data source
   * Optional method for providing schema information
   */
  async getSchema(): Promise<DataSchema> {
    try {
      // Add your schema inference logic here
      // e.g., analyze sample data, query metadata, etc.
      
      const fields: FieldSchema[] = [
        { name: 'id', type: 'number', nullable: false, description: 'Unique identifier' },
        { name: 'name', type: 'string', nullable: false, description: 'Item name' },
        { name: 'value', type: 'number', nullable: true, description: 'Item value' }
      ];

      return {
        fields,
        metadata: {
          source: this.getConfig().source || 'my-source',
          inferred: true,
          sampleSize: 3,
          timestamp: Date.now()
        }
      };
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to get schema:`, error);
      
      return {
        fields: [],
        metadata: {
          source: this.getConfig().source || 'my-source',
          inferred: false,
          timestamp: Date.now()
        }
      };
    }
  }

  /**
   * Transform data using the provided transformations
   * Optional method for data transformation
   */
  async transformData(
    rawData: any,
    sourceType: string,
    options?: {
      dataId?: string;
      dataName?: string;
      source?: string;
      version?: string;
    }
  ): Promise<any> {
    return super.transformData(rawData, sourceType, options);
  }

  applyTransformations(data: any, transformations: any[]): any {
    try {
      // Add your data transformation logic here
      // e.g., filter, sort, aggregate, map, etc.
      
      let transformed = data;
      
      if (transformations && Array.isArray(transformations)) {
        for (const _transformation of transformations) {
          // Apply transformation logic here
        }
      }
      
      return transformed;
    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to transform data:`, error);
      return data;
    }
  }

  /**
   * Validate the plugin configuration
   * Override this method to add custom validation
   */
  validateConfig(config: any): boolean {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // Add your custom validation logic here
    if (!config.source) {
      errors.push('Source is required');
    }
    
    if (config.connection && !config.connection.host) {
      warnings.push('Host should be specified for connection');
    }
    
    return errors.length === 0;
  }

  /**
   * Get the plugin's default configuration
   * Override this method to provide default values
   */
  getDefaultConfig(): any {
    return {
      source: 'my-source',
      connection: {
        host: 'localhost',
        port: 8080
      },
      options: {}
    };
  }
}
