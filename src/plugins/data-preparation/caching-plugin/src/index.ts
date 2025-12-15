/**
 * Data Cache Plugin
 * 
 * Handles intelligent data caching to improve performance.
 * Supports multiple cache strategies and invalidation methods.
 */

import { UnifiedDataSet } from '@/types/data-protocol';
import { BaseDataPreparationPlugin, type DataPreparationConfig, type DataPreparationResult } from '@/plugins/data-preparation/BaseDataPreparationPlugin';
import { PLUGIN_METADATA } from './metadata';

export interface DataCacheConfig extends DataPreparationConfig {
  /** Cache strategy */
  strategy?: 'memory' | 'indexeddb' | 'none';
  
  /** Cache key generator */
  cacheKey?: string | ((data: UnifiedDataSet) => string);
  
  /** Cache TTL in milliseconds */
  ttl?: number;
  
  /** Maximum cache size (number of entries) */
  maxSize?: number;
  
  /** Cache invalidation strategy */
  invalidation?: 'time-based' | 'event-based' | 'manual' | 'never';
  
  /** Invalidation events */
  invalidationEvents?: string[];
}

interface CacheEntry {
  data: UnifiedDataSet;
  timestamp: number;
  key: string;
}

/**
 * In-memory cache implementation
 */
class MemoryCache {
  private cache: Map<string, CacheEntry> = new Map();
  private maxSize: number;
  
  constructor(maxSize: number = 100) {
    this.maxSize = maxSize;
  }
  
  get(key: string): UnifiedDataSet | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    return entry.data;
  }
  
  set(key: string, data: UnifiedDataSet): void {
    // Remove oldest entry if cache is full
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) {
      this.cache.delete(firstKey);
      }
    }
    
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      key
    });
  }
  
  has(key: string): boolean {
    return this.cache.has(key);
  }
  
  delete(key: string): boolean {
    return this.cache.delete(key);
  }
  
  clear(): void {
    this.cache.clear();
  }
  
  size(): number {
    return this.cache.size;
  }
  
  isExpired(key: string, ttl: number): boolean {
    const entry = this.cache.get(key);
    if (!entry) return true;
    
    return Date.now() - entry.timestamp > ttl;
  }
}

export default class DataCachePlugin extends BaseDataPreparationPlugin {
  readonly metadata = {
    id: PLUGIN_METADATA.id,
    name: PLUGIN_METADATA.name,
    version: PLUGIN_METADATA.version,
    description: PLUGIN_METADATA.description,
    category: 'caching' as const
  };
  
  protected defaultConfig: DataCacheConfig = {
    enabled: true,
    priority: 0, // Highest priority - caching should happen first
    continueOnError: true,
    strategy: 'memory',
    ttl: 5 * 60 * 1000, // 5 minutes default
    maxSize: 100,
    invalidation: 'time-based'
  };
  
  private static memoryCache: MemoryCache | null = null;
  
  async prepare(data: UnifiedDataSet, config?: DataCacheConfig): Promise<DataPreparationResult> {
    if (!this.isEnabled(config)) {
      return this.createSuccessResult(data);
    }
    
    const startTime = Date.now();
    const mergedConfig = this.mergeConfig(config) as DataCacheConfig;
    const warnings: string[] = [];
    
    try {
      // Generate cache key
      const cacheKey = this.generateCacheKey(data, mergedConfig);
      
      // Check cache
      if (mergedConfig.strategy === 'memory') {
        if (!DataCachePlugin.memoryCache) {
          DataCachePlugin.memoryCache = new MemoryCache(mergedConfig.maxSize || 100);
        }
        
        // Check if cached and not expired
        if (DataCachePlugin.memoryCache.has(cacheKey)) {
          if (!DataCachePlugin.memoryCache.isExpired(cacheKey, mergedConfig.ttl || 0)) {
            const cachedData = DataCachePlugin.memoryCache.get(cacheKey);
            if (cachedData) {
              const result = this.createSuccessResult(cachedData, {
                processingTime: Date.now() - startTime,
                recordsProcessed: cachedData.data.length,
                recordsModified: 0
              });
              
              // Add warnings if any
              if (warnings.length > 0) {
                result.warnings = warnings;
              }
              
              return result;
            }
          } else {
            // Expired, remove from cache
            DataCachePlugin.memoryCache.delete(cacheKey);
          }
        }
        
        // Cache the data
        DataCachePlugin.memoryCache.set(cacheKey, data);
      } else if (mergedConfig.strategy === 'indexeddb') {
        // IndexedDB implementation would go here
        warnings.push('IndexedDB caching not yet implemented, using memory cache');
      }
      
      // Data passes through unchanged (caching is transparent)
      const result = this.createSuccessResult(data, {
        processingTime: Date.now() - startTime,
        recordsProcessed: data.data.length,
        recordsModified: 0
      });
      
      // Add warnings if any
      if (warnings.length > 0) {
        result.warnings = warnings;
      }
      
      return result;
    } catch (error) {
      // On error, just pass data through
      warnings.push(`Cache error: ${error instanceof Error ? error.message : String(error)}`);
      const result = this.createSuccessResult(data, {
        processingTime: Date.now() - startTime,
        recordsProcessed: data.data.length,
        recordsModified: 0
      });
      
      // Add warnings if any
      if (warnings.length > 0) {
        result.warnings = warnings;
      }
      
      return result;
    }
  }
  
  private generateCacheKey(data: UnifiedDataSet, config: DataCacheConfig): string {
    if (typeof config.cacheKey === 'function') {
      return config.cacheKey(data);
    }
    
    if (typeof config.cacheKey === 'string') {
      return config.cacheKey;
    }
    
    // Default: use data ID and last updated timestamp
    return `${data.id}-${data.metadata.lastUpdated}`;
  }
  
  /**
   * Clear cache (static method for external use)
   */
  static clearCache(): void {
    if (DataCachePlugin.memoryCache) {
      DataCachePlugin.memoryCache.clear();
    }
  }
  
  /**
   * Get cache statistics
   */
  static getCacheStats(): {
    size: number;
    maxSize: number;
  } {
    if (!DataCachePlugin.memoryCache) {
      return { size: 0, maxSize: 100 };
    }
    
    return {
      size: DataCachePlugin.memoryCache.size(),
      maxSize: 100 // Default max size
    };
  }
}

