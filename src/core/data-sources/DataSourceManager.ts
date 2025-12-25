/**
 * Data Source Manager
 * 
 * This module manages data source plugins and maps data source types to their corresponding plugins.
 * It follows the principle of centralized service management and loose coupling.
 */

import { pluginLoader } from '@/core/plugin-system/plugin-loader';
import { DataTransformer } from '@/core/data/transformer';
import type { DataSourceConfig } from '@/types/dashboard';
import type { DataSourcePlugin } from '@/core/plugin-system/interfaces';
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
  private dataSourceInstances: Map<string, DataSourcePlugin> = new Map();
  private instanceCreationPromises: Map<string, Promise<DataSourcePlugin>> = new Map();
  private fetchDataPromises: Map<string, Promise<UnifiedDataSet>> = new Map();
  private typeMappings: DataSourceTypeMapping = {
    'http': 'http-api',
    'static': 'static-data',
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
   * Automatically discover and register data source type mappings from plugin lists
   * 
   * This method scans all data-source plugins and registers their type mappings
   * based on the `dataSourceType` field in their plugin-list.ts configuration.
   * 
   * This allows new data source plugins to be registered without modifying
   * DataSourceManager.ts - they just need to declare their dataSourceType in plugin-list.ts
   * 
   * **Works in production builds**: Because import.meta.glob with eager:true processes
   * all plugin-list.ts files at build time, pluginLists is already populated with
   * all discovered plugins when this method is called at runtime.
   * 
   * @param pluginLists - Array of plugin list configurations from auto-discovery
   * @returns Number of type mappings registered
   */
  autoRegisterTypeMappings(pluginLists: Array<{ id: string; category?: string; dataSourceType?: string }>): number {
    if (!pluginLists || !Array.isArray(pluginLists)) {
      console.warn('[DataSourceManager] Invalid pluginLists provided to autoRegisterTypeMappings');
      return 0;
    }

    // Filter for data-source plugins that have a dataSourceType declared
    const dataSourcePlugins = pluginLists.filter(
      plugin => plugin.category === 'data-source' && plugin.dataSourceType
    );

    let registeredCount = 0;

    // Register each plugin's type mapping
    for (const plugin of dataSourcePlugins) {
      if (plugin.dataSourceType && plugin.id) {
        const existingMapping = this.typeMappings[plugin.dataSourceType];
        this.registerTypeMapping(plugin.dataSourceType, plugin.id);
        
        if (existingMapping && existingMapping !== plugin.id) {
          console.log(`[DataSourceManager] Auto-registered (overwrote): ${plugin.dataSourceType} -> ${plugin.id} (was: ${existingMapping})`);
        } else {
          console.log(`[DataSourceManager] Auto-registered: ${plugin.dataSourceType} -> ${plugin.id}`);
        }
        registeredCount++;
      }
    }

    return registeredCount;
  }

  /**
   * Get or create a data source plugin instance
   * 
   * Prevents duplicate instance creation when multiple components request the same
   * data source simultaneously by tracking in-flight creation promises.
   * 
   * @param config - Data source configuration
   * @param forceNew - If true, create a new instance even if one exists (for hot reload)
   * @returns Promise resolving to the data source plugin instance
   * @throws Error if no plugin is registered for the data source type
   */
  async getDataSourceInstance(config: DataSourceConfig, forceNew: boolean = false): Promise<DataSourcePlugin> {
    const instanceKey = `${config.type}-${config.id}`;
    
    // If forceNew is true (e.g., during hot reload), clean up old instance first
    if (forceNew && this.dataSourceInstances.has(instanceKey)) {
      const oldInstance = this.dataSourceInstances.get(instanceKey)!;
      try {
        await oldInstance.terminate();
      } catch (error) {
        console.warn(`[DataSourceManager] Error terminating old instance ${instanceKey}:`, error);
      }
      this.dataSourceInstances.delete(instanceKey);
    }
    
    // Return cached instance if available (and not forcing new)
    // But first check if the config has changed (e.g., refreshInterval)
    if (!forceNew && this.dataSourceInstances.has(instanceKey)) {
      const cachedInstance = this.dataSourceInstances.get(instanceKey)!;
      
      // Check if polling config has changed - if so, update the instance config
      const pluginConfig = this.convertToPluginConfig(config);
      const currentConfig = cachedInstance.getConfig();
      
      // Compare polling interval + enabled state.
      // Only propagate config when it actually changes, so we don't unnecessarily restart timers.
      const newInterval = pluginConfig.polling?.interval ?? pluginConfig.pollingInterval;
      const currentInterval = currentConfig.polling?.interval ?? currentConfig.pollingInterval;
      const newEnabled = pluginConfig.polling?.enabled !== false && (newInterval ?? 0) > 0;
      const currentEnabled = currentConfig.polling?.enabled !== false && (currentInterval ?? 0) > 0;

      const intervalChanged = newInterval !== currentInterval;
      const enabledChanged = newEnabled !== currentEnabled;

      if (intervalChanged || enabledChanged) {
        // HttpApiPlugin.setConfig() handles stopAllPolling() and startPolling() as needed.
        const instanceWithUpdate = cachedInstance as any;
        if (typeof instanceWithUpdate.update === 'function') {
          await instanceWithUpdate.update(pluginConfig);
        } else if (typeof instanceWithUpdate.setConfig === 'function') {
          await instanceWithUpdate.setConfig(pluginConfig);
        }
      }
      
      return cachedInstance;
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
      // Note: Polling is started automatically in initialize() if enabled
      // Old timers are already cleared by the cleanup process before new instances are created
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
    
    // Apply defaults from schema
    // scope defaults to "global" if not specified
    const scope = config.scope || 'global';
    pluginConfig.scope = scope;
    
    // Map dashboard config to plugin config
    const endpointsConfig = this.normalizeEndpointsConfig(config);
    if (endpointsConfig) {
      pluginConfig.endpoints = endpointsConfig;
    }
    
    // Check if refresh is enabled (defaults to false)
    const refreshIntervalValue = config.refreshInterval;
    const enableRefresh =
      config.enableRefresh === true ||
      (refreshIntervalValue !== undefined && refreshIntervalValue !== null && refreshIntervalValue > 0);
    
    if (enableRefresh) {
      // Refresh is enabled - apply refresh interval
      // If refreshInterval is not explicitly set, use default of 5000ms
      const refreshInterval = (refreshIntervalValue !== undefined && refreshIntervalValue !== null)
        ? refreshIntervalValue
        : 5000; // Default to 5000ms (5 seconds) when enableRefresh is true but refreshInterval is not set
    
    // Only enable polling if refreshInterval is > 0
    if (refreshInterval > 0) {
      pluginConfig.polling = {
        enabled: true,
        interval: refreshInterval
      };
        pluginConfig.pollingInterval = refreshInterval; // Also set the direct property the plugin expects
      } else {
        // refreshInterval is explicitly set to 0, disable polling
        pluginConfig.polling = {
          enabled: false,
          interval: 0
        };
        pluginConfig.pollingInterval = 0;
      }
    } else {
      // Refresh is disabled (default) - no polling
      pluginConfig.polling = {
        enabled: false,
        interval: 0
      };
      pluginConfig.pollingInterval = 0;
    }
    
    if (config.authentication) {
      pluginConfig.authentication = config.authentication;
    }

    if (Array.isArray((config as any).dataPreparations)) {
      pluginConfig.dataPreparations = (config as any).dataPreparations;
    }
    
    // Apply cache defaults from schema
    // cache.enabled defaults to false if not specified
    const cacheConfig = config.cache || { enabled: false };
    const cacheEnabled = cacheConfig.enabled !== undefined ? cacheConfig.enabled : false;
    
    pluginConfig.cache = {
      ...cacheConfig,
      enabled: cacheEnabled
    };
    
    if (cacheEnabled) {
      pluginConfig.cacheTTL = cacheConfig.maxAge || 300000;
      } else {
        pluginConfig.cacheTTL = 0; // Disable caching
    }
    
    
    return pluginConfig;
  }

  private normalizeDataPreparations(
    dataPreparations: any
  ): Array<{ pluginId: string; config?: any; enabled?: boolean }> {
    const steps = Array.isArray(dataPreparations) ? dataPreparations : [];
    return steps
      .filter(Boolean)
      .map((s: any) => ({
        pluginId: String(s.pluginId ?? s.plugin ?? ''),
        config: s.config,
        enabled: s.enabled
      }))
      .filter(s => typeof s.pluginId === 'string' && s.pluginId.length > 0);
  }

  /**
   * Normalize dashboard endpoint config into the plugin-friendly map shape.
   *
   * @param config - Dashboard data source configuration
   * @returns Normalized endpoints map or undefined when no endpoint configured
   */
  private normalizeEndpointsConfig(config: DataSourceConfig): Record<string, string> | undefined {
    if (config.endpoints && Object.keys(config.endpoints).length > 0) {
      return { ...config.endpoints };
    }

    if (typeof (config as any).endpoint === 'string' && (config as any).endpoint.trim().length > 0) {
      return { default: (config as any).endpoint };
    }

    return undefined;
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
  async fetchData(config: DataSourceConfig & { dataField?: string }, query?: any): Promise<UnifiedDataSet> {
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
      return await existingFetch;
    }
    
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
        
        // Extract actual data from UnifiedDataResponse if it's wrapped.
        // Important: some APIs legitimately return objects with a `data` field (e.g. { indicators, data }).
        // We only unwrap when it looks like an envelope: { data, metadata?, errors? }.
        let actualData: any;
        if (
          rawData &&
          typeof rawData === 'object' &&
          !Array.isArray(rawData) &&
          'data' in rawData &&
          (('metadata' in rawData) || ('errors' in rawData))
        ) {
          // Check for errors in the response
          if ((rawData as any).errors && Array.isArray((rawData as any).errors) && (rawData as any).errors.length > 0) {
            console.warn(`[DataSourceManager] Data source ${config.id} returned errors:`, (rawData as any).errors);
          }
          actualData = (rawData as any).data;
        } else {
          actualData = rawData;
        }
        
        // Transform to unified format
        const unifiedData = DataTransformer.toUnifiedFormat(actualData, config.type, {
          dataId: config.id,
          dataName: config.id,
          source: config.endpoint || 'unknown',
          version: '0.1.0',
          dataField: config.dataField
        });
        
        // Validate data quality
        const initialValidation = DataTransformer.validateData(unifiedData);
        if (!initialValidation.isValid) {
          console.warn(`[DataSourceManager] Data validation warnings for ${config.id}:`, initialValidation.warnings);
        }
        
        // Apply data preparation if enabled
        let preparedData = unifiedData;
        try {
          const { dataPreparationManager } = await import('../data-preparation/DataPreparationManager');
          const steps = this.normalizeDataPreparations((config as any).dataPreparations);
          preparedData = steps.length > 0
            ? await dataPreparationManager.prepareDataWithSteps(unifiedData, steps)
            : await dataPreparationManager.prepareData(unifiedData);
        } catch (error) {
          // If data preparation fails, use original data
          console.warn(`[DataSourceManager] Data preparation failed for ${config.id}, using original data:`, error);
        }
        
        // Validate prepared data quality
        const dataValidation = DataTransformer.validateData(preparedData);
        if (!dataValidation.isValid) {
          console.warn(`[DataSourceManager] Data validation warnings for ${config.id}:`, dataValidation.warnings);
        }
        
        // Return data directly - no event emission here
        // Events are only emitted during polling/async operations (see HttpApiPlugin)
        resolvePromise!(preparedData);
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
        // Apply the same envelope unwrapping rules as fetchData().
        let actualData: any;
        if (
          rawData &&
          typeof rawData === 'object' &&
          !Array.isArray(rawData) &&
          'data' in rawData &&
          (('metadata' in rawData) || ('errors' in rawData))
        ) {
          actualData = (rawData as any).data;
        } else {
          actualData = rawData;
        }

        const unifiedData = DataTransformer.toUnifiedFormat(actualData, config.type, {
          dataId: config.id,
          dataName: config.id,
          source: config.endpoint || 'unknown',
          version: '0.1.0',
          dataField: (config as any).dataField
        });
        
        // Validate data quality
        const validation = DataTransformer.validateData(unifiedData);
        if (!validation.isValid) {
          console.warn(`[DataSourceManager] Data validation warnings for ${config.id}:`, validation.warnings);
        }

        // Apply data preparation (per-dataSource steps if configured)
        let preparedData = unifiedData;
        try {
          const { dataPreparationManager } = await import('../data-preparation/DataPreparationManager');
          const steps = this.normalizeDataPreparations((config as any).dataPreparations);
          preparedData = steps.length > 0
            ? await dataPreparationManager.prepareDataWithSteps(unifiedData, steps)
            : await dataPreparationManager.prepareData(unifiedData);
        } catch (error) {
          console.warn(`[DataSourceManager] Data preparation failed for ${config.id}, using original data:`, error);
        }

        // Call the callback with prepared data (direct data flow)
        // Note: Events are emitted by the data source plugin itself (see HttpApiPlugin)
        callback(preparedData);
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
