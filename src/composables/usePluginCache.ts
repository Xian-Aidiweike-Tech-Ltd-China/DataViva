import { reactive } from 'vue';

/**
 * Cached plugin instance interface
 */
interface CachedPluginInstance {
  /** The plugin instance */
  instance: any;
  
  /** Container element where the plugin renders */
  container: HTMLElement | null;
  
  /** Timestamp when the instance was last used */
  lastUsed: number;
  
  /** Plugin ID */
  pluginId: string;
  
  /** Plugin configuration */
  config: any;
}

/**
 * Plugin cache for storing and retrieving plugin instances
 * 
 * Provides caching functionality to avoid recreating plugin instances,
 * improving performance by reusing initialized plugins within a TTL period.
 * 
 * @class PluginCache
 * @example
 * ```typescript
 * const cache = new PluginCache();
 * const cached = cache.get('my-plugin', { config: {} });
 * if (!cached) {
 *   const instance = await createPlugin();
 *   cache.set('my-plugin', { config: {} }, instance, container);
 * }
 * ```
 */
class PluginCache {
  /** Reactive cache map storing plugin instances */
  private cache = reactive<Map<string, CachedPluginInstance>>(new Map());
  
  /** Maximum number of cached instances (default: 50) */
  private maxCacheSize = 50; // Maximum number of cached instances
  
  /** Cache TTL in milliseconds (default: 5 minutes) */
  private maxAge = 5 * 60 * 1000; // 5 minutes in milliseconds

  /**
   * Get a cached plugin instance if available and not expired
   * 
   * @param pluginId - Plugin identifier
   * @param config - Plugin configuration object
   * @returns Cached instance or null if not found or expired
   */
  get(pluginId: string, config: any): CachedPluginInstance | null {
    const key = this.generateKey(pluginId, config);
    const cached = this.cache.get(key);
    
    if (!cached) {
      return null;
    }

    // Check if the instance is still valid
    if (this.isExpired(cached)) {
      this.remove(key);
      return null;
    }

    // Update last used time
    cached.lastUsed = Date.now();
    return cached;
  }

  /**
   * Cache a plugin instance
   * 
   * Automatically cleans up old entries when cache size limit is reached.
   * 
   * @param pluginId - Plugin identifier
   * @param config - Plugin configuration object
   * @param instance - Plugin instance to cache
   * @param container - DOM container element
   */
  set(pluginId: string, config: any, instance: any, container: HTMLElement | null): void {
    const key = this.generateKey(pluginId, config);
    
    // Clean up old cache entries if we're at the limit
    if (this.cache.size >= this.maxCacheSize) {
      this.cleanup();
    }

    this.cache.set(key, {
      instance,
      container,
      lastUsed: Date.now(),
      pluginId,
      config: JSON.parse(JSON.stringify(config)) // Deep clone config
    });
  }

  /**
   * Remove a cached instance and destroy it
   * 
   * @param key - Cache key to remove
   */
  remove(key: string): void {
    const cached = this.cache.get(key);
    if (cached && cached.instance && cached.instance.destroy) {
      try {
        cached.instance.destroy();
      } catch (error) {
        console.warn('Error destroying cached plugin instance:', error);
      }
    }
    this.cache.delete(key);
  }

  /**
   * Clear all cached instances and destroy them
   */
  clear(): void {
    for (const [, cached] of this.cache) {
      if (cached.instance && cached.instance.destroy) {
        try {
          cached.instance.destroy();
        } catch (error) {
          console.warn('Error destroying cached plugin instance:', error);
        }
      }
    }
    this.cache.clear();
  }

  /**
   * Generate a cache key based on plugin ID and config
   */
  private generateKey(pluginId: string, config: any): string {
    // Create a stable key based on plugin ID and essential config properties
    const configHash = this.hashConfig(config);
    return `${pluginId}-${configHash}`;
  }

  /**
   * Create a hash of the config for cache key generation
   */
  private hashConfig(config: any): string {
    if (!config) return 'default';
    
    // Only include essential properties that affect plugin behavior
    const essentialConfig = {
      pluginId: config.pluginId,
      title: config.title,
      showHeader: config.showHeader,
      // Add other essential properties as needed
    };
    
    return JSON.stringify(essentialConfig);
  }

  /**
   * Check if a cached instance is expired
   */
  private isExpired(cached: CachedPluginInstance): boolean {
    return Date.now() - cached.lastUsed > this.maxAge;
  }

  /**
   * Clean up expired and least recently used entries
   */
  private cleanup(): void {
    const entries = Array.from(this.cache.entries());
    
    // Sort by last used time (oldest first)
    entries.sort((a, b) => a[1].lastUsed - b[1].lastUsed);
    
    // Remove oldest entries until we're under the limit
    const toRemove = entries.slice(0, Math.floor(this.maxCacheSize * 0.3));
    for (const [key] of toRemove) {
      this.remove(key);
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxCacheSize,
      entries: Array.from(this.cache.entries()).map(([key, cached]) => ({
        key,
        pluginId: cached.pluginId,
        lastUsed: new Date(cached.lastUsed).toISOString(),
        age: Date.now() - cached.lastUsed
      }))
    };
  }
}

// Global plugin cache instance
const pluginCache = new PluginCache();

/**
 * Vue composable for plugin caching
 * 
 * Provides reactive access to the plugin cache with methods to get, set, remove, clear, and get statistics.
 * 
 * @returns Object containing cache methods and getter for stats
 * @public
 * @example
 * ```typescript
 * const { get, set, clear, getStats } = usePluginCache();
 * 
 * // Cache a plugin instance
 * set('my-plugin', { config: {} }, pluginInstance, container);
 * 
 * // Retrieve cached instance
 * const cached = get('my-plugin', { config: {} });
 * 
 * // Get cache statistics
 * const stats = getStats();
 * ```
 */
export function usePluginCache() {
  return {
    get: (pluginId: string, config: any) => pluginCache.get(pluginId, config),
    set: (pluginId: string, config: any, instance: any, container: HTMLElement | null) => 
      pluginCache.set(pluginId, config, instance, container),
    remove: (key: string) => pluginCache.remove(key),
    clear: () => pluginCache.clear(),
    getStats: () => pluginCache.getStats()
  };
}
