import { eventBus } from '@/core/event-bus';
// import { pluginLoader } from '@/core/plugin-system';
import { usePluginStore } from '@/stores/plugin';
import { hotReloader } from '@/core/hot-reload/HotReloader';
// import { DataTransformer } from '@/core/data/transformer';
import { registerBuiltInTransformations } from '@/core/data/built-in-transformations';
import { ExpressionEngine } from '@/core/data/expression-engine';
import { pluginCommunicator } from '@/core/plugin-system/communication';

export interface CorePlatformConfig {
  enableHotReload?: boolean;
  enableMonitoring?: boolean;
  logLevel?: 'debug' | 'info' | 'warn' | 'error';
}

export class CorePlatform {
  private config: CorePlatformConfig;
  private initialized = false;
  private monitoringInterval?: number;

  constructor(config: CorePlatformConfig = {}) {
    this.config = {
      enableHotReload: false,
      enableMonitoring: true,
      logLevel: 'info',
      ...config
    };
  }

  /**
   * Initialize the core platform and all its services
   */
  async initialize(): Promise<boolean> {
    if (this.initialized) {
      console.warn('CorePlatform is already initialized');
      return true;
    }

    try {
      console.log('🚀 Initializing Core Platform...');
      
      // Initialize data transformation system
      await this.initializeDataTransformation();
      console.log('✅ Data transformation system initialized');

      // Initialize plugin communication system
      await this.initializePluginCommunication();
      console.log('✅ Plugin communication system initialized');

      // Initialize plugin system
      await this.initializePluginSystem();
      console.log('✅ Plugin system initialized');

      // Initialize state management
      await this.initializeStateManagement();
      console.log('✅ State management initialized');

      // Setup global event handlers
      this.setupGlobalEventHandlers();

      // Initialize monitoring if enabled
      if (this.config.enableMonitoring) {
        this.initializeMonitoring();
      }

      // Initialize hot reload if enabled
      if (this.config.enableHotReload) {
        await hotReloader.initialize();
      }

      this.initialized = true;
      console.log('🎉 Core Platform initialization completed successfully!');

      // Emit platform ready event
      eventBus.emit('platform:ready', { timestamp: Date.now() });

      return true;
    } catch (error) {
      console.error('❌ Failed to initialize Core Platform:', error);
      return false;
    }
  }

  /**
   * Initialize data transformation system
   */
  private async initializeDataTransformation(): Promise<void> {
    console.log('🔧 Initializing data transformation system...');
    
    // Register built-in transformations
    registerBuiltInTransformations();
    console.log('✅ Built-in transformations registered');

    // Preload JSONata (required for synchronous expression evaluation in the transformation pipeline)
    // If jsonata isn't installed, expression transformations will fall back and charts may show [object Object].
    const jsonataReady = await ExpressionEngine.isLanguageSupported('jsonata');
    if (!jsonataReady) {
      console.warn('[CorePlatform] JSONata not available; expression transformations will be disabled. Run yarn install and reload.');
    }
    
    // Auto-register data source type mappings
    await this.initializeDataSourceMappings();
  }

  /**
   * Initialize data source type mappings from plugin auto-discovery
   * 
   * This method automatically registers data source type mappings from plugin lists.
   * It works in both development and production builds because:
   * - import.meta.glob with eager:true processes all plugins at build time
   * - pluginLists array is already populated with all discovered plugins
   * - No file system scanning is needed at runtime
   */
  private async initializeDataSourceMappings(): Promise<void> {
    try {
      // Import plugin lists from auto-discovery
      // Note: With eager:true in import.meta.glob, pluginLists is already populated at build time
      // This works in production builds because all plugin-list.ts files are included in the bundle
      const { pluginLists } = await import('@/plugins/index');
      const { DataSourceManager } = await import('@/core/data-sources/DataSourceManager');
      
      // Validate pluginLists is available
      if (!pluginLists || !Array.isArray(pluginLists)) {
        console.warn('[CorePlatform] pluginLists not available, skipping auto-registration');
        return;
      }
      
      // Get singleton instance of DataSourceManager
      const dataSourceManager = DataSourceManager.getInstance();
      
      // Auto-register type mappings for all data-source plugins
      const registeredCount = dataSourceManager.autoRegisterTypeMappings(pluginLists);
      
      // Log in debug mode (safe for test environment - avoids import.meta.env)
      if (this.config.logLevel === 'debug') {
        console.log(`[CorePlatform] Auto-registered ${registeredCount} data source type mapping(s)`);
      }
    } catch (error) {
      // Log error but don't fail initialization - manual registration can still be used
      console.warn('[CorePlatform] Failed to auto-register data source mappings:', error);
      // Non-critical, continue initialization - default mappings in DataSourceManager still work
    }
  }

  /**
   * Initialize plugin communication system
   */
  private async initializePluginCommunication(): Promise<void> {
    // Plugin communicator is a singleton, so it's already initialized
    // Just verify it's working
    pluginCommunicator.getPendingRequestsCount();
  }

  /**
   * Initialize the plugin system
   */
  private async initializePluginSystem(): Promise<void> {
    // Plugin system is now handled directly by PluginRenderer
    // Each component creates fresh plugin instances as needed
  }

  /**
   * Initialize state management
   */
  private async initializeStateManagement(): Promise<void> {
    // State management is handled by Pinia stores
    // This is mainly for future extensibility
  }

  /**
   * Setup global event handlers for platform-wide events
   */
  private setupGlobalEventHandlers(): void {
    // Plugin lifecycle events
    eventBus.on('plugin:error', (data) => {
      console.error(`❌ Plugin error in ${data.pluginId}:`, data.error);
    });

    // Data events
    eventBus.on('data:error', (data) => {
      console.error(`❌ Data error from ${data.source}:`, data.error);
    });
  }

  /**
   * Initialize plugin monitoring and health checks
   */
  private initializeMonitoring(): void {
    // Monitor plugin health every 30 seconds
    this.monitoringInterval = setInterval(() => {
      this.performHealthCheck();
    }, 30000) as any;
  }


  /**
   * Perform health check on all loaded plugins
   */
  private performHealthCheck(): void {
    // Check for unresponsive plugins, memory usage, etc.
    // This is a placeholder for actual health monitoring logic

    eventBus.emit('platform:health-check', {
      timestamp: Date.now(),
      status: 'healthy'
    });
  }

  /**
   * Shutdown the core platform
   */
  async shutdown(): Promise<void> {
    // Clear monitoring interval
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    // Unload all plugins
    const pluginStore = usePluginStore();
    const loadedPlugins = pluginStore.loadedPlugins;

    for (const plugin of loadedPlugins) {
      try {
      await pluginStore.unloadPlugin(plugin.id);
      } catch (error) {
        // Log error but continue shutting down other plugins
        console.warn(`Failed to unload plugin ${plugin.id}:`, error);
      }
    }

    // Clear all event listeners
    eventBus.removeAllListeners();

    this.initialized = false;
  }

  /**
   * Get platform status
   */
  getStatus(): {
    initialized: boolean;
    monitoring: boolean;
    hotReload: boolean;
    pluginCount: number;
  } {
    try {
    const pluginStore = usePluginStore();
    return {
      initialized: this.initialized,
      monitoring: !!this.monitoringInterval,
      hotReload: this.config.enableHotReload || false,
      pluginCount: pluginStore.loadedPlugins.length
    };
    } catch (error) {
      // Handle plugin store errors gracefully
      console.warn('Failed to get plugin store status:', error);
      return {
        initialized: this.initialized,
        monitoring: !!this.monitoringInterval,
        hotReload: this.config.enableHotReload || false,
        pluginCount: 0 // Default to 0 if store is unavailable
      };
    }
  }
}

// Create and export the global core platform instance
export const corePlatform = new CorePlatform();
