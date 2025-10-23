import { eventBus } from '@/core/event-bus';
import { usePluginStore } from '@/stores/plugin';

export interface HotReloadConfig {
  enabled: boolean;
  watchPaths?: string[];
  debounceMs?: number;
  maxRetries?: number;
}

export class HotReloader {
  private config: HotReloadConfig;
  private watchers: Map<string, any> = new Map();
  private reloadQueue: Map<string, number> = new Map();
  private retryCounts: Map<string, number> = new Map();

  constructor(config: HotReloadConfig) {
    this.config = {
      watchPaths: ['./src/plugins'],
      debounceMs: 1000,
      maxRetries: 3,
      ...config
    };
  }

  /**
   * Initialize hot reloading
   */
  async initialize(): Promise<boolean> {
    if (!this.config.enabled) {
      console.log('🔄 Hot reload disabled');
      return true;
    }

    try {
      console.log('🔄 Initializing hot reloader...');

      // Setup file watchers for plugin directories
      await this.setupWatchers();

      // Listen for plugin change events
      this.setupEventListeners();

      console.log('✅ Hot reloader initialized');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize hot reloader:', error);
      return false;
    }
  }

  /**
   * Setup file watchers for plugin directories
   */
  private async setupWatchers(): Promise<void> {
    if (!this.config.watchPaths?.length) return;

    for (const path of this.config.watchPaths) {
      try {
        // In a real implementation, this would use a file watcher like chokidar
        // For now, we'll simulate watching plugin files
        console.log(`👀 Watching path: ${path}`);

        // Store watcher reference (placeholder)
        this.watchers.set(path, { path, active: true });

      } catch (error) {
        console.error(`❌ Failed to setup watcher for ${path}:`, error);
      }
    }
  }

  /**
   * Setup event listeners for plugin changes
   */
  private setupEventListeners(): void {
    // Listen for plugin modification events
    eventBus.on('plugin:file-changed', (data) => {
      this.handlePluginFileChange(data.pluginId, data.filePath);
    });

    // Listen for manual reload requests
    eventBus.on('plugin:reload-request', (data) => {
      this.reloadPlugin(data.pluginId);
    });
  }

  /**
   * Handle plugin file change
   */
  private handlePluginFileChange(pluginId: string, filePath: string): void {
    console.log(`📝 Plugin file changed: ${pluginId} - ${filePath}`);

    // Debounce reloads to avoid rapid-fire reloads
    const existingTimeout = this.reloadQueue.get(pluginId);

    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    const timeout = setTimeout(() => {
      this.reloadQueue.delete(pluginId);
      this.reloadPlugin(pluginId);
    }, this.config.debounceMs);

    this.reloadQueue.set(pluginId, timeout as any);
  }

  /**
   * Reload a specific plugin
   */
  async reloadPlugin(pluginId: string): Promise<boolean> {
    const retryCount = this.retryCounts.get(pluginId) || 0;

    if (retryCount >= (this.config.maxRetries || 3)) {
      console.error(`❌ Max retry attempts reached for plugin ${pluginId}`);
      this.retryCounts.delete(pluginId);
      return false;
    }

    try {
      console.log(`🔄 Reloading plugin: ${pluginId} (attempt ${retryCount + 1})`);

      // Get current plugin instance
      const pluginStore = usePluginStore();
      const currentPlugin = pluginStore.getPlugin(pluginId);

      if (!currentPlugin) {
        console.warn(`⚠️ Plugin ${pluginId} not found for reload`);
        return false;
      }

      // Unload the current plugin
      const unloadSuccess = await pluginStore.unloadPlugin(pluginId);

      if (!unloadSuccess) {
        throw new Error(`Failed to unload plugin ${pluginId}`);
      }

      // Wait a bit for cleanup
      await new Promise(resolve => setTimeout(resolve, 100));

      // Reload the plugin
      const loadSuccess = await pluginStore.loadPlugin(pluginId);

      if (loadSuccess) {
        console.log(`✅ Plugin reloaded successfully: ${pluginId}`);

        // Reset retry count on success
        this.retryCounts.delete(pluginId);

        // Emit reload success event
        eventBus.emit('plugin:reloaded', {
          pluginId,
          timestamp: Date.now(),
          success: true
        });

        return true;
      } else {
        throw new Error(`Failed to load plugin ${pluginId}`);
      }

    } catch (error) {
      console.error(`❌ Failed to reload plugin ${pluginId}:`, error);

      // Increment retry count
      this.retryCounts.set(pluginId, retryCount + 1);

      // Emit reload error event
      eventBus.emit('plugin:reload-error', {
        pluginId,
        error: error instanceof Error ? error.message : 'Unknown error',
        retryCount: retryCount + 1,
        timestamp: Date.now()
      });

      return false;
    }
  }

  /**
   * Reload all plugins
   */
  async reloadAllPlugins(): Promise<{ success: number; failed: number }> {
    console.log('🔄 Reloading all plugins...');

    const pluginStore = usePluginStore();
    const loadedPlugins = pluginStore.loadedPlugins;

    let successCount = 0;
    let failedCount = 0;

    for (const plugin of loadedPlugins) {
      const success = await this.reloadPlugin(plugin.id);
      if (success) {
        successCount++;
      } else {
        failedCount++;
      }

      // Small delay between reloads to avoid overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    console.log(`✅ Reload complete: ${successCount} succeeded, ${failedCount} failed`);

    return { success: successCount, failed: failedCount };
  }

  /**
   * Enable hot reloading
   */
  enable(): void {
    this.config.enabled = true;
    console.log('🔄 Hot reload enabled');
  }

  /**
   * Disable hot reloading
   */
  disable(): void {
    this.config.enabled = false;

    // Clear all pending reloads
    for (const timeout of this.reloadQueue.values()) {
      clearTimeout(timeout);
    }
    this.reloadQueue.clear();

    console.log('🔄 Hot reload disabled');
  }

  /**
   * Check if hot reloading is enabled
   */
  isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Get reload statistics
   */
  getStats(): {
    enabled: boolean;
    pendingReloads: number;
    retryCounts: Record<string, number>;
    watcherCount: number;
  } {
    return {
      enabled: this.config.enabled,
      pendingReloads: this.reloadQueue.size,
      retryCounts: Object.fromEntries(this.retryCounts),
      watcherCount: this.watchers.size
    };
  }

  /**
   * Cleanup hot reloader
   */
  cleanup(): void {
    console.log('🧹 Cleaning up hot reloader...');

    // Disable hot reloading
    this.disable();

    // Clear all watchers
    this.watchers.clear();

    // Clear retry counts
    this.retryCounts.clear();

    console.log('✅ Hot reloader cleanup complete');
  }
}

// Create and export the global hot reloader instance
export const hotReloader = new HotReloader({ enabled: true });
