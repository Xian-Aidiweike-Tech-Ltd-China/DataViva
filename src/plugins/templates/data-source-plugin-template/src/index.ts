import { BasePlugin } from '../../../base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import type { UnifiedDataResponse, DataSchema, FieldSchema } from '@/types/data-protocol';

/**
 * Template for creating a new data source plugin
 * 
 * This template provides a complete structure for third-party developers
 * to create data source plugins that conform to the platform standards.
 * 
 * Instructions:
 * 1. Replace 'MyDataSourcePlugin' with your plugin class name
 * 2. Update the metadata object with your plugin information
 * 3. Implement the required methods: initialize, render, update, destroy
 * 4. Add your custom data fetching logic
 * 5. Update package.json with your plugin information
 */

export default class MyDataSourcePlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-data-source-plugin',
    name: 'My Data Source Plugin',
    version: '1.0.0',
    type: 'control' as PluginType, // Data source plugins typically use 'control' type
    description: 'A template data source plugin for the data visualization platform',
    author: 'Your Name',
    capabilities: ['fetch-data', 'transform-data', 'cache-data'], // Add your plugin's capabilities
    category: 'data-source', // Plugin category
    configSchema: {
      type: 'object',
      properties: {
        // Define your plugin's configuration schema
        source: {
          type: 'string',
          description: 'Data source identifier',
          default: 'my-source'
        },
        connection: {
          type: 'object',
          description: 'Connection configuration',
          properties: {
            host: { type: 'string' },
            port: { type: 'number' },
            credentials: { type: 'object' }
          }
        },
        options: {
          type: 'object',
          description: 'Data fetching options'
        }
      },
      required: ['source'] // Specify required configuration properties
    }
  };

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
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    // this.isInitialized = true;
    
    // Add your initialization logic here
    // e.g., establish connections, validate configuration, etc.
    
    console.log(`[${this.metadata.id}] Data source plugin initialized successfully`);
  }

  /**
   * Render the plugin (data source plugins typically don't render UI)
   * Called when the plugin needs to be displayed
   */
  async render(_container: HTMLElement, _data: any, _config?: any): Promise<void> {
    // Data source plugins typically don't render UI
    console.log(`[${this.metadata.id}] Data source plugin - no UI rendering needed`);
  }

  /**
   * Update the plugin with new configuration
   * Called when configuration changes
   */
  async update(_data: any, config?: any): Promise<void> {
    this.setConfig({ ...this.getConfig(), ...config });
    
    console.log(`[${this.metadata.id}] Data source plugin updated`);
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
      
      console.log(`[${this.metadata.id}] Data source plugin destroyed`);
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
        for (const transformation of transformations) {
          // Apply transformation logic here
          console.log(`[${this.metadata.id}] Applying transformation:`, transformation);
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
