/**
 * Data Source Manager
 * 
 * This module manages data source plugins and maps data source types to their corresponding plugins.
 * It follows the principle of centralized service management and loose coupling.
 */

import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { DataTransformer } from '@/core/data/transformer';
import { eventBus } from '@/core/event-bus';
import type { DataSourceConfig } from '@/types/dashboard';
import type { IDataSourcePlugin } from '@/core/plugin-system/interfaces';
import type { UnifiedDataSet } from '@/types/data-protocol';

// Generate correlation ID for tracking data flow
const generateCorrelationId = (): string => {
  return `ds-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export interface DataSourceTypeMapping {
  [type: string]: string; // type -> pluginId mapping
}

export class DataSourceManager {
  private static instance: DataSourceManager;
  private dataSourceInstances: Map<string, IDataSourcePlugin> = new Map();
  private typeMappings: DataSourceTypeMapping = {
    'http': 'http-api-plugin',
    'static': 'static-data-plugin',
    'websocket': 'websocket-plugin', // Future implementation
    'database': 'database-plugin', // Future implementation
    'kafka': 'kafka-plugin', // Future implementation
  };

  private constructor() {}

  static getInstance(): DataSourceManager {
    if (!DataSourceManager.instance) {
      DataSourceManager.instance = new DataSourceManager();
    }
    return DataSourceManager.instance;
  }

  /**
   * Register a data source type mapping
   */
  registerTypeMapping(type: string, pluginId: string): void {
    this.typeMappings[type] = pluginId;
  }

  /**
   * Get data source instance for a given configuration
   */
  async getDataSourceInstance(config: DataSourceConfig): Promise<IDataSourcePlugin> {
    console.log(`[DataSourceManager] Getting data source instance for:`, config);
    const instanceKey = `${config.type}-${config.id}`;
    
    // Return cached instance if available
    if (this.dataSourceInstances.has(instanceKey)) {
      console.log(`[DataSourceManager] Returning cached instance for ${instanceKey}`);
      return this.dataSourceInstances.get(instanceKey)!;
    }

    // Get plugin ID for the data source type
    const pluginId = this.typeMappings[config.type];
    console.log(`[DataSourceManager] Plugin ID for type ${config.type}:`, pluginId);
    if (!pluginId) {
      throw new Error(`No plugin registered for data source type: ${config.type}`);
    }

    try {
      // Load the plugin class
      const PluginClass = await pluginLoader.loadPlugin(pluginId);
      
      // Create plugin instance
      const pluginInstance = new PluginClass();
      
      // Convert dashboard DataSourceConfig to plugin config format
      const pluginConfig = this.convertToPluginConfig(config);
      
      // Initialize the plugin with the configuration
      await pluginInstance.initialize(null, pluginConfig);
      
      // Cache the instance
      this.dataSourceInstances.set(instanceKey, pluginInstance);
      
      return pluginInstance;
    } catch (error) {
      console.error(`[DataSourceManager] Failed to create data source instance for ${config.type}:`, error);
      throw error;
    }
  }

  /**
   * Convert dashboard DataSourceConfig to plugin config format
   */
  private convertToPluginConfig(config: DataSourceConfig): any {
    const pluginConfig: any = {};
    
    // Map dashboard config to plugin config
    if (config.endpoint) {
      pluginConfig.endpoints = {
        default: config.endpoint
      };
    }
    
    // Always enable polling if refreshInterval is set
    if (config.refreshInterval) {
      pluginConfig.polling = {
        enabled: true,
        interval: config.refreshInterval
      };
      pluginConfig.pollingInterval = config.refreshInterval; // Also set the direct property the plugin expects
    } else {
      // Enable polling with default interval if no refreshInterval specified
      pluginConfig.polling = {
        enabled: true,
        interval: 30000 // 30 seconds default
      };
      pluginConfig.pollingInterval = 30000; // Also set the direct property the plugin expects
    }
    
    if (config.authentication) {
      pluginConfig.authentication = config.authentication;
    }
    
    if (config.cache) {
      pluginConfig.cache = config.cache;
      if (config.cache.enabled !== false) {
        pluginConfig.cacheTTL = config.cache.maxAge || 300000;
      } else {
        pluginConfig.cacheTTL = 0; // Disable caching
      }
    }
    
    
    return pluginConfig;
  }

  /**
   * Fetch data from a data source and transform to unified format
   */
  async fetchData(config: DataSourceConfig, query?: any): Promise<UnifiedDataSet> {
    console.log(`[DataSourceManager] fetchData called for:`, config);
    const instance = await this.getDataSourceInstance(config);
    console.log(`[DataSourceManager] Got data source instance, calling fetchData`);
    const rawData = await instance.fetchData(query);
    console.log(`[DataSourceManager] Raw data received:`, rawData);
    
    // Transform to unified format
    const unifiedData = DataTransformer.toUnifiedFormat(rawData, config.type, {
      dataId: config.id,
      dataName: config.id,
      source: config.endpoint || 'unknown',
      version: '1.0.0'
    });
    
    // Validate data quality
    const validation = DataTransformer.validateData(unifiedData);
    if (!validation.isValid) {
      console.warn(`[DataSourceManager] Data validation warnings for ${config.id}:`, validation.warnings);
    }
    
    // Emit typed event for data update
    const correlationId = generateCorrelationId();
    console.log(`[DataSourceManager] Emitting data:updated event for ${config.id} with correlation ID: ${correlationId}`);
    eventBus.emitTyped({
      type: 'data:updated',
      timestamp: Date.now(),
      source: 'data-source-manager',
      pluginId: config.id,
      data: unifiedData,
      correlationId: correlationId
    });
    
    return unifiedData;
  }

  /**
   * Test connection for a data source
   */
  async testConnection(config: DataSourceConfig): Promise<boolean> {
    try {
      const instance = await this.getDataSourceInstance(config);
      return await instance.testConnection();
    } catch (error) {
      console.error(`[DataSourceManager] Connection test failed for ${config.type}:`, error);
      return false;
    }
  }

  /**
   * Get schema for a data source
   */
  async getSchema(config: DataSourceConfig): Promise<any> {
    const instance = await this.getDataSourceInstance(config);
    return await instance.getSchema();
  }

  /**
   * Set up data update callback for a data source
   */
  async setupDataUpdateCallback(config: DataSourceConfig, callback: (data: UnifiedDataSet) => void): Promise<void> {
    const instance = await this.getDataSourceInstance(config);
    
    // Set up callback that transforms data to unified format
    instance.onDataUpdate(async (rawData: any) => {
      try {
        const unifiedData = DataTransformer.toUnifiedFormat(rawData, config.type, {
          dataId: config.id,
          dataName: config.id,
          source: config.endpoint || 'unknown',
          version: '1.0.0'
        });
        
        // Validate data quality
        const validation = DataTransformer.validateData(unifiedData);
        if (!validation.isValid) {
          console.warn(`[DataSourceManager] Data validation warnings for ${config.id}:`, validation.warnings);
        }
        
        // Call the callback with unified data
        callback(unifiedData);
        
        // Emit typed event for data update
        const correlationId = generateCorrelationId();
        console.log(`[DataSourceManager] Emitting data:updated event for ${config.id} (callback) with correlation ID: ${correlationId}`);
        eventBus.emitTyped({
          type: 'data:updated',
          timestamp: Date.now(),
          source: 'data-source-manager',
          pluginId: config.id,
          data: unifiedData,
          correlationId: correlationId
        });
      } catch (error) {
        console.error(`[DataSourceManager] Error transforming data for ${config.id}:`, error);
      }
    });
  }

  /**
   * Remove data update callback for a data source
   */
  async removeDataUpdateCallback(config: DataSourceConfig, callback: (data: any) => void): Promise<void> {
    const instance = await this.getDataSourceInstance(config);
    instance.offDataUpdate(callback);
  }

  /**
   * Clean up data source instance
   */
  async cleanup(config: DataSourceConfig): Promise<void> {
    const instanceKey = `${config.type}-${config.id}`;
    const instance = this.dataSourceInstances.get(instanceKey);
    
    if (instance) {
      try {
        await instance.terminate();
        this.dataSourceInstances.delete(instanceKey);
      } catch (error) {
        console.error(`[DataSourceManager] Error cleaning up data source instance ${instanceKey}:`, error);
      }
    }
  }

  /**
   * Get all registered type mappings
   */
  getTypeMappings(): DataSourceTypeMapping {
    return { ...this.typeMappings };
  }

  /**
   * Get all active data source instances
   */
  getActiveInstances(): string[] {
    return Array.from(this.dataSourceInstances.keys());
  }
}

// Export singleton instance
export const dataSourceManager = DataSourceManager.getInstance();
