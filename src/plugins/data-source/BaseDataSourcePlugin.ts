import { BasePlugin } from '../base/BasePlugin';
import { ConfigManager } from '../presentation/helpers/ConfigManager';
import { DataTransformer } from '@/core/data/transformer';
import type { UnifiedDataSet } from '@/types/data-protocol';

/**
 * Base class for all data source plugins
 * 
 * Provides config merging abstraction for data source plugins:
 * - Merges default configs from schema defaults
 * - Normalizes config structure (e.g., pollingInterval vs polling.interval)
 * - Deep merges nested config objects
 * 
 * This abstracts away config merging boilerplate from data source plugin developers.
 * 
 * @abstract
 * @class BaseDataSourcePlugin
 * @extends BasePlugin
 */
export abstract class BaseDataSourcePlugin extends BasePlugin {
  /**
   * Merge config with schema defaults and normalize structure
   * 
   * This method:
   * 1. Extracts default values from configSchema
   * 2. Merges instance-specific config with defaults
   * 3. Normalizes config structure (e.g., pollingInterval <-> polling.interval)
   * 4. Deep merges nested config objects
   * 
   * Priority: Schema defaults < Instance config
   * 
   * @param config - Instance-specific configuration
   * @returns Merged and normalized configuration
   * @protected
   */
  protected mergeConfig(config?: any): any {
    if (!config || typeof config !== 'object') {
      config = {};
    }
    
    // Step 1: Extract defaults from configSchema
    const defaults = this.extractSchemaDefaults();
    
    // Step 2: Merge defaults with instance config (instance config takes precedence)
    const merged = {
      ...defaults,
      ...config
    };
    
    // Step 3: Deep merge nested objects (e.g., polling, cache, retry, etc.)
    const nestedKeys = ['polling', 'cache', 'retry', 'authentication', 'headers', 'endpoints'];
    nestedKeys.forEach(key => {
      if (config[key] && typeof config[key] === 'object' && defaults[key] && typeof defaults[key] === 'object') {
        merged[key] = {
          ...defaults[key],
          ...config[key]
        };
      }
    });
    
    // Step 4: Normalize config structure (plugin-specific normalization)
    return this.normalizeConfig(merged);
  }
  
  /**
   * Extract default values from configSchema
   * 
   * Traverses the configSchema to extract default values from properties.
   * 
   * @returns Object containing default values from schema
   * @protected
   */
  protected extractSchemaDefaults(): any {
    const defaults: any = {};
    const schema = this.metadata.configSchema;
    
    if (!schema || typeof schema !== 'object' || !('properties' in schema)) {
      return defaults;
    }
    
    const properties = (schema as any).properties;
    if (!properties || typeof properties !== 'object') {
      return defaults;
    }
    
    // Extract defaults from schema properties
    Object.keys(properties).forEach(key => {
      const prop = properties[key];
      if (prop && typeof prop === 'object' && 'default' in prop) {
        defaults[key] = prop.default;
      }
    });
    
    return defaults;
  }
  
  /**
   * Normalize config structure
   * 
   * This method handles config normalization like:
   * - Syncing pollingInterval with polling.interval
   * - Ensuring consistent structure across different config formats
   * 
   * Plugins can override this method to add plugin-specific normalization.
   * 
   * @param config - Config to normalize
   * @returns Normalized config
   * @protected
   */
  protected normalizeConfig(config: any): any {
    const normalized = { ...config };
    
    // Normalize polling config: sync pollingInterval with polling.interval
    if (normalized.pollingInterval !== undefined && !normalized.polling) {
      // If pollingInterval is provided but polling object is not, create polling object
      normalized.polling = {
        enabled: true,
        interval: normalized.pollingInterval
      };
    } else if (normalized.polling?.interval !== undefined) {
      // If polling.interval is provided, sync pollingInterval
      normalized.pollingInterval = normalized.polling.interval;
    } else if (normalized.pollingInterval === undefined && normalized.polling?.interval !== undefined) {
      // If only polling.interval exists, sync pollingInterval
      normalized.pollingInterval = normalized.polling.interval;
    }
    
    // Normalize cache config: sync cacheTTL with cache.ttl
    if (normalized.cacheTTL !== undefined && !normalized.cache) {
      normalized.cache = {
        enabled: true,
        ttl: normalized.cacheTTL
      };
    } else if (normalized.cache?.ttl !== undefined) {
      normalized.cacheTTL = normalized.cache.ttl;
    } else if (normalized.cacheTTL === undefined && normalized.cache?.ttl !== undefined) {
      normalized.cacheTTL = normalized.cache.ttl;
    }
    
    return normalized;
  }
  
  /**
   * Merge config with preservation of existing values
   * 
   * Ensures nested config objects are deeply merged, not replaced.
   * Useful for partial config updates.
   * 
   * @param baseConfig - Base configuration to preserve
   * @param newConfig - New configuration to merge
   * @param nestedKeys - Keys that should be treated as nested objects for deep merging
   * @returns Merged configuration with preserved values
   * @protected
   */
  protected mergeConfigWithPreservation(
    baseConfig: any,
    newConfig: any,
    nestedKeys: string[] = ['polling', 'cache', 'retry', 'authentication', 'headers']
  ): any {
    const merged = { ...baseConfig, ...newConfig };
    
    // Deep merge nested objects
    nestedKeys.forEach(key => {
      if (newConfig[key] && typeof newConfig[key] === 'object' && baseConfig[key] && typeof baseConfig[key] === 'object') {
        merged[key] = {
          ...baseConfig[key],
          ...newConfig[key]
        };
      }
    });
    
    // Normalize after merging
    return this.normalizeConfig(merged);
  }
  
  /**
   * Check if config update should preserve existing config
   * Returns true if config is empty/undefined (data-only update)
   * 
   * @param config - Config to check
   * @returns True if config should be preserved
   * @protected
   */
  protected shouldPreserveConfig(config?: any): boolean {
    return ConfigManager.shouldPreserveConfig(config);
  }
  
  /**
   * Override setConfig to use merged config
   * 
   * This ensures all config updates go through the merging and normalization process.
   * 
   * Note: Plugins can override this method if they need async operations (e.g., HttpApiPlugin).
   * In that case, they should call mergeConfig() or mergeConfigWithPreservation() themselves.
   * 
   * @param config - Configuration to set
   */
  setConfig(config: any): void {
    const mergedConfig = this.mergeConfig(config);
    super.setConfig(mergedConfig);
  }

  protected buildUnifiedDataSet(
    rawData: any,
    sourceType: string,
    options?: {
      dataId?: string;
      dataName?: string;
      source?: string;
      version?: string;
      dataField?: string;
    }
  ): UnifiedDataSet {
    const config = this.getConfig();
    return DataTransformer.toUnifiedFormat(rawData, sourceType, {
      dataId: options?.dataId,
      dataName: options?.dataName,
      source: options?.source,
      version: options?.version,
      dataField: options?.dataField ?? (config as any)?.dataField
    });
  }

  protected async emitDataUpdated(payload: {
    pluginId: string;
    data: UnifiedDataSet;
    correlationId?: string;
  }): Promise<void> {
    const { eventBus } = await import('@/core/event-bus');
    eventBus.emitTyped({
      type: 'data:updated',
      timestamp: Date.now(),
      source: this.metadata.id,
      pluginId: payload.pluginId,
      data: payload.data,
      correlationId: payload.correlationId
    });
  }
}

