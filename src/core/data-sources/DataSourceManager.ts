/**
 * Data Source Manager
 * 
 * This module manages data source plugins and maps data source types to their corresponding plugins.
 * It follows the principle of centralized service management and loose coupling.
 */

import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { DataTransformer } from '@/core/data/transformer';
import type { DataSourceConfig } from '@/types/dashboard';
import type { IDataSourcePlugin } from '@/core/plugin-system/interfaces';
import type { UnifiedDataSet } from '@/types/data-protocol';

/**
 * Mapping between data source types and their plugin IDs
 */
export interface DataSourceTypeMapping {
  [type: string]: string; // type -> pluginId mapping
}

/**
 * Manages data source plugins and provides unified access to data
 * 
 * @class DataSourceManager
 * @example
 * ```typescript
 * const dataSourceManager = DataSourceManager.getInstance();
 * const data = await dataSourceManager.fetchData({
 *   id: 'energy-source',
 *   type: 'http',
 *   endpoint: 'http://api.example.com/data'
 * });
 * ```
 */
export class DataSourceManager {
  private static instance: DataSourceManager;
  private dataSourceInstances: Map<string, IDataSourcePlugin> = new Map();
  private instanceCreationPromises: Map<string, Promise<IDataSourcePlugin>> = new Map();
  private fetchDataPromises: Map<string, Promise<UnifiedDataSet>> = new Map();
  private typeMappings: DataSourceTypeMapping = {
    'http': 'http-api-plugin',
    'static': 'static-data-plugin',
    'websocket': 'websocket-plugin', // Future implementation
    'database': 'database-plugin', // Future implementation
    'kafka': 'kafka-plugin', // Future implementation
  };

  private constructor() {}

  /**
   * Get singleton instance of DataSourceManager
   * 
   * @returns Singleton instance
   * @static
   */
  static getInstance(): DataSourceManager {
    if (!DataSourceManager.instance) {
      DataSourceManager.instance = new DataSourceManager();
    }
    return DataSourceManager.instance;
  }

  /**
   * Register a data source type mapping
   * 
   * @param type - Data source type (e.g., 'http', 'websocket')
   * @param pluginId - Plugin ID for this data source type
   */
  registerTypeMapping(type: string, pluginId: string): void {
    this.typeMappings[type] = pluginId;
  }

  /**
   * Get or create a data source plugin instance
   * 
   * Prevents duplicate instance creation when multiple components request the same
   * data source simultaneously by tracking in-flight creation promises.
   * 
   * @param config - Data source configuration
   * @returns Promise resolving to the data source plugin instance
   * @throws Error if no plugin is registered for the data source type
   */
  async getDataSourceInstance(config: DataSourceConfig): Promise<IDataSourcePlugin> {
    const instanceKey = `${config.type}-${config.id}`;
    
    // Return cached instance if available
    if (this.dataSourceInstances.has(instanceKey)) {
      return this.dataSourceInstances.get(instanceKey)!;
    }

    // Check if instance creation is already in progress
    const existingPromise = this.instanceCreationPromises.get(instanceKey);
    if (existingPromise) {
      // Wait for the existing creation to complete
      return await existingPromise;
    }

    // Get plugin ID for the data source type
    const pluginId = this.typeMappings[config.type];
    if (!pluginId) {
      throw new Error(`No plugin registered for data source type: ${config.type}`);
    }

    // Create a promise for instance creation to prevent duplicates
    const creationPromise = (async () => {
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
        
        // Remove from creation promises
        this.instanceCreationPromises.delete(instanceKey);
      
      return pluginInstance;
    } catch (error) {
        // Remove from creation promises on error
        this.instanceCreationPromises.delete(instanceKey);
      console.error(`[DataSourceManager] Failed to create data source instance for ${config.type}:`, error);
      throw error;
    }
    })();

    // Store the creation promise
    this.instanceCreationPromises.set(instanceKey, creationPromise);
    
    return await creationPromise;
  }

  /**
   * Convert dashboard DataSourceConfig to plugin config format
   */
  private convertToPluginConfig(config: DataSourceConfig): any {
    const pluginConfig: any = {};
    
    // Store the data source ID so the plugin can emit events with it
    pluginConfig.id = config.id;
    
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
   * 
   * **Direct Data Flow**: This method returns data directly for synchronous operations.
   * For polling/async updates, events are emitted by the data source plugin itself
   * (see HttpApiPlugin polling mechanism).
   * 
   * Prevents duplicate requests when multiple components fetch the same data source
   * simultaneously by tracking in-flight fetch promises at the manager level.
   * 
   * @param config - Data source configuration
   * @param query - Optional query parameters
   * @returns Promise resolving to unified data set
   * @see docs/DATA_EVENT_SEPARATION.md for data flow vs event flow separation
   */
  async fetchData(config: DataSourceConfig, query?: any): Promise<UnifiedDataSet> {
    // Normalize query to ensure consistent key generation
    // For empty/undefined queries, use empty object to ensure all calls deduplicate correctly
    // Sort keys to ensure deterministic JSON.stringify output
    const normalizedQuery = query && Object.keys(query).length > 0 
      ? Object.keys(query).sort().reduce((acc, key) => {
          acc[key] = query[key];
          return acc;
        }, {} as any) 
      : {};
    
    // Create a unique key for this fetch request (data source + normalized query)
    // Use 'default' suffix for empty queries to ensure all calls with no query use the same key
    const querySuffix = Object.keys(normalizedQuery).length === 0 
      ? 'default' 
      : JSON.stringify(normalizedQuery);
    const fetchKey = `${config.type}-${config.id}-${querySuffix}`;
    
    // Check if there's already a fetch in progress for this exact request
    const existingFetch = this.fetchDataPromises.get(fetchKey);
    if (existingFetch) {
      // Return the existing promise to avoid duplicate requests
      console.log(`[DataSourceManager] ✅ Deduplicating fetch request for ${config.id} (key: ${fetchKey})`);
      return await existingFetch;
    }
    
    console.log(`[DataSourceManager] 🚀 Starting new fetch request for ${config.id} (key: ${fetchKey})`);
    
    // Create the fetch promise - but don't execute it yet
    // We need to store it in the map FIRST to prevent race conditions
    let fetchPromise: Promise<UnifiedDataSet>;
    let resolvePromise: (value: UnifiedDataSet) => void;
    let rejectPromise: (reason?: any) => void;
    
    fetchPromise = new Promise<UnifiedDataSet>((resolve, reject) => {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
    
    // Store the promise IMMEDIATELY to prevent race conditions
    // This ensures that concurrent calls will see the promise and deduplicate
    this.fetchDataPromises.set(fetchKey, fetchPromise);
    
    // Now execute the actual fetch asynchronously
    (async () => {
      try {
        const instance = await this.getDataSourceInstance(config);
        const rawData = await instance.fetchData(query);
        
        // Extract actual data from UnifiedDataResponse if it's wrapped
        // HttpApiPlugin returns { data: any, metadata: {...}, errors?: [...] }
        // We need to extract the actual data before transformation
        let actualData: any;
        if (rawData && typeof rawData === 'object' && 'data' in rawData) {
          // Check for errors in the response
          if (rawData.errors && Array.isArray(rawData.errors) && rawData.errors.length > 0) {
            console.warn(`[DataSourceManager] Data source ${config.id} returned errors:`, rawData.errors);
          }
          actualData = rawData.data;
        } else {
          actualData = rawData;
        }
        
        // Transform to unified format
        const unifiedData = DataTransformer.toUnifiedFormat(actualData, config.type, {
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
        
        // Emit event for event-driven architecture
        // This allows plugins to listen for data updates instead of awaiting fetchData
        const { eventBus } = await import('@/core/event-bus');
        eventBus.emitTyped({
          type: 'data:updated',
          timestamp: Date.now(),
          source: 'DataSourceManager',
          pluginId: config.id,
          data: unifiedData,
          correlationId: `fetch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        });
        
        // Return data directly (for backwards compatibility with direct calls)
        resolvePromise!(unifiedData);
      } catch (error) {
        rejectPromise!(error);
      } finally {
        // Remove from in-flight fetches when done
        this.fetchDataPromises.delete(fetchKey);
      }
    })();
    
    return await fetchPromise;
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
   * 
   * **Direct Data Flow**: This sets up callbacks for direct data delivery when data source
   * plugins notify subscribers (e.g., during polling). This is for direct callback-based
   * updates, not event-based.
   * 
   * Note: Events are emitted separately by data source plugins (e.g., HttpApiPlugin) during
   * polling operations. This callback is for direct parent-child communication (e.g., Panel → Child).
   * 
   * @param config - Data source configuration
   * @param callback - Callback function to receive unified data
   * @see docs/DATA_EVENT_SEPARATION.md for data flow vs event flow separation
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
        
        // Call the callback with unified data (direct data flow)
        // Note: Events are emitted by the data source plugin itself (see HttpApiPlugin)
        callback(unifiedData);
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
