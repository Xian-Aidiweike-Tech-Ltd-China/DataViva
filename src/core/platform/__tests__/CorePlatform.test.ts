/**
 * Unit tests for Core Platform
 */

// Mock dependencies
jest.mock('@/core/event-bus', () => ({
  eventBus: {
    on: jest.fn(),
    emit: jest.fn(),
    removeAllListeners: jest.fn()
  }
}));

jest.mock('@/stores/plugin', () => ({
  usePluginStore: jest.fn(() => ({
    loadedPlugins: [],
    unloadPlugin: jest.fn()
  }))
}));

jest.mock('@/core/hot-reload/HotReloader', () => ({
  hotReloader: {
    initialize: jest.fn().mockResolvedValue(true)
  }
}));

jest.mock('@/core/data/built-in-transformations', () => ({
  registerBuiltInTransformations: jest.fn()
}));

jest.mock('@/core/plugin-system/communication', () => ({
  pluginCommunicator: {
    getPendingRequestsCount: jest.fn().mockReturnValue(0)
  }
}));

import { CorePlatform } from '../CorePlatform';
import { eventBus } from '@/core/event-bus';
import { usePluginStore } from '@/stores/plugin';
import { hotReloader } from '@/core/hot-reload/HotReloader';
import { registerBuiltInTransformations } from '@/core/data/built-in-transformations';
import { pluginCommunicator } from '@/core/plugin-system/communication';

describe('CorePlatform', () => {
  let platform: CorePlatform;
  let mockPluginStore: any;

  beforeEach(() => {
    // Clear all mocks and reset their implementations
    jest.clearAllMocks();
    
    // Reset mock implementations to default behavior
    (eventBus.on as jest.Mock).mockImplementation(() => {});
    (eventBus.emit as jest.Mock).mockImplementation(() => {});
    (eventBus.removeAllListeners as jest.Mock).mockImplementation(() => {});
    (registerBuiltInTransformations as jest.Mock).mockImplementation(() => {});
    (pluginCommunicator.getPendingRequestsCount as jest.Mock).mockReturnValue(0);
    (hotReloader.initialize as jest.Mock).mockResolvedValue(true);

    // Setup mock plugin store
    mockPluginStore = {
      loadedPlugins: [],
      unloadPlugin: jest.fn().mockResolvedValue(true)
    };
    (usePluginStore as unknown as jest.Mock).mockReturnValue(mockPluginStore);

    // Create new platform instance for each test
    platform = new CorePlatform();
  });

  afterEach(() => {
    // Clean up any intervals
    if ((platform as any).monitoringInterval) {
      clearInterval((platform as any).monitoringInterval);
    }
  });

  describe('constructor', () => {
    it('should create platform with default config', () => {
      const defaultPlatform = new CorePlatform();
      const status = defaultPlatform.getStatus();
      
      expect(status.hotReload).toBe(false);
      expect(status.monitoring).toBe(false);
    });

    it('should create platform with custom config', () => {
      const customPlatform = new CorePlatform({
        enableHotReload: true,
        enableMonitoring: false,
        logLevel: 'debug'
      });
      const status = customPlatform.getStatus();
      
      expect(status.hotReload).toBe(true);
      expect(status.monitoring).toBe(false);
    });

    it('should merge custom config with defaults', () => {
      const customPlatform = new CorePlatform({
        enableHotReload: true
      });
      const status = customPlatform.getStatus();
      
      expect(status.hotReload).toBe(true);
      // monitoring should default to true
      expect(status.monitoring).toBe(false); // Will be false until initialized
    });
  });

  describe('initialize', () => {
    it('should initialize platform successfully', async () => {
      (registerBuiltInTransformations as jest.Mock).mockClear();
      (pluginCommunicator.getPendingRequestsCount as jest.Mock).mockClear();
      (eventBus.on as jest.Mock).mockClear();
      (eventBus.emit as jest.Mock).mockClear();
      
      const result = await platform.initialize();
      
      expect(result).toBe(true);
      expect(registerBuiltInTransformations).toHaveBeenCalled();
      expect(pluginCommunicator.getPendingRequestsCount).toHaveBeenCalled();
      expect(eventBus.on).toHaveBeenCalledWith('plugin:error', expect.any(Function));
      expect(eventBus.on).toHaveBeenCalledWith('data:error', expect.any(Function));
      expect(eventBus.emit).toHaveBeenCalledWith('platform:ready', expect.objectContaining({
        timestamp: expect.any(Number)
      }));
    });

    it('should initialize with monitoring enabled', async () => {
      const monitoringPlatform = new CorePlatform({
        enableMonitoring: true
      });
      
      await monitoringPlatform.initialize();
      
      const status = monitoringPlatform.getStatus();
      expect(status.monitoring).toBe(true);
      expect(status.initialized).toBe(true);
    });

    it('should initialize with hot reload enabled', async () => {
      const hotReloadPlatform = new CorePlatform({
        enableHotReload: true
      });
      
      await hotReloadPlatform.initialize();
      
      expect(hotReloader.initialize).toHaveBeenCalled();
      const status = hotReloadPlatform.getStatus();
      expect(status.hotReload).toBe(true);
    });

    it('should initialize without monitoring when disabled', async () => {
      const noMonitoringPlatform = new CorePlatform({
        enableMonitoring: false
      });
      
      await noMonitoringPlatform.initialize();
      
      const status = noMonitoringPlatform.getStatus();
      expect(status.monitoring).toBe(false);
    });

    it('should initialize without hot reload when disabled', async () => {
      const noHotReloadPlatform = new CorePlatform({
        enableHotReload: false
      });
      
      await noHotReloadPlatform.initialize();
      
      expect(hotReloader.initialize).not.toHaveBeenCalled();
      const status = noHotReloadPlatform.getStatus();
      expect(status.hotReload).toBe(false);
    });

    it('should not initialize twice', async () => {
      await platform.initialize();
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      const result = await platform.initialize();
      
      expect(result).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith('CorePlatform is already initialized');
      
      consoleSpy.mockRestore();
    });

    it('should handle initialization errors gracefully', async () => {
      (registerBuiltInTransformations as jest.Mock).mockImplementation(() => {
        throw new Error('Initialization error');
      });
      
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const result = await platform.initialize();
      
      expect(result).toBe(false);
      expect(consoleSpy).toHaveBeenCalledWith(
        '❌ Failed to initialize Core Platform:',
        expect.any(Error)
      );
      
      consoleSpy.mockRestore();
    });

    it('should setup global event handlers', async () => {
      const testPlatform = new CorePlatform();
      
      const result = await testPlatform.initialize();
      
      // Verify initialization succeeded
      expect(result).toBe(true);
      
      // Verify that eventBus.on was called with the correct event names
      expect(eventBus.on).toHaveBeenCalledWith('plugin:error', expect.any(Function));
      expect(eventBus.on).toHaveBeenCalledWith('data:error', expect.any(Function));
      expect(eventBus.on).toHaveBeenCalledTimes(2);
    });

    it('should emit platform:ready event after initialization', async () => {
      const testPlatform = new CorePlatform();
      
      const result = await testPlatform.initialize();
      
      // Verify initialization succeeded
      expect(result).toBe(true);
      
      // Verify that platform:ready event was emitted
      expect(eventBus.emit).toHaveBeenCalledWith(
        'platform:ready',
        expect.objectContaining({
          timestamp: expect.any(Number)
        })
      );
    });
  });

  describe('getStatus', () => {
    it('should return correct status before initialization', () => {
      const status = platform.getStatus();
      
      expect(status.initialized).toBe(false);
      expect(status.monitoring).toBe(false);
      expect(status.hotReload).toBe(false);
      expect(status.pluginCount).toBe(0);
    });

    it('should return correct status after initialization', async () => {
      const testPlatform = new CorePlatform();
      await testPlatform.initialize();
      const status = testPlatform.getStatus();
      
      expect(status.initialized).toBe(true);
      expect(status.pluginCount).toBe(0);
    });

    it('should return correct plugin count', async () => {
      mockPluginStore.loadedPlugins = [
        { id: 'plugin1' },
        { id: 'plugin2' }
      ];
      
      await platform.initialize();
      const status = platform.getStatus();
      
      expect(status.pluginCount).toBe(2);
    });

    it('should reflect monitoring status', async () => {
      const monitoringPlatform = new CorePlatform({
        enableMonitoring: true
      });
      
      await monitoringPlatform.initialize();
      const status = monitoringPlatform.getStatus();
      
      expect(status.monitoring).toBe(true);
      expect(status.initialized).toBe(true);
    });

    it('should reflect hot reload status', async () => {
      const hotReloadPlatform = new CorePlatform({
        enableHotReload: true
      });
      
      await hotReloadPlatform.initialize();
      const status = hotReloadPlatform.getStatus();
      
      expect(status.hotReload).toBe(true);
    });
  });

  describe('shutdown', () => {
    it('should shutdown platform successfully', async () => {
      await platform.initialize();
      
      await platform.shutdown();
      
      expect(eventBus.removeAllListeners).toHaveBeenCalled();
      const status = platform.getStatus();
      expect(status.initialized).toBe(false);
    });

    it('should clear monitoring interval on shutdown', async () => {
      const monitoringPlatform = new CorePlatform({
        enableMonitoring: true
      });
      
      await monitoringPlatform.initialize();
      const intervalId = (monitoringPlatform as any).monitoringInterval;
      expect(intervalId).toBeDefined();
      
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
      
      await monitoringPlatform.shutdown();
      
      expect(clearIntervalSpy).toHaveBeenCalledWith(intervalId);
      
      clearIntervalSpy.mockRestore();
    });

    it('should unload all plugins on shutdown', async () => {
      mockPluginStore.loadedPlugins = [
        { id: 'plugin1' },
        { id: 'plugin2' }
      ];
      
      await platform.initialize();
      await platform.shutdown();
      
      expect(mockPluginStore.unloadPlugin).toHaveBeenCalledTimes(2);
      expect(mockPluginStore.unloadPlugin).toHaveBeenCalledWith('plugin1');
      expect(mockPluginStore.unloadPlugin).toHaveBeenCalledWith('plugin2');
    });

    it('should handle shutdown when no plugins are loaded', async () => {
      mockPluginStore.loadedPlugins = [];
      
      await platform.initialize();
      
      await expect(platform.shutdown()).resolves.not.toThrow();
      expect(mockPluginStore.unloadPlugin).not.toHaveBeenCalled();
    });

    it('should handle shutdown errors gracefully', async () => {
      const testPlatform = new CorePlatform();
      mockPluginStore.loadedPlugins = [{ id: 'plugin1' }];
      mockPluginStore.unloadPlugin.mockRejectedValue(new Error('Unload error'));
      
      await testPlatform.initialize();
      
      // Should not throw
      await expect(testPlatform.shutdown()).resolves.not.toThrow();
    });
  });

  describe('monitoring', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should perform health check periodically', async () => {
      const monitoringPlatform = new CorePlatform({
        enableMonitoring: true
      });
      
      await monitoringPlatform.initialize();
      
      // Clear initial calls (platform:ready)
      (eventBus.emit as jest.Mock).mockClear();
      
      // Fast-forward 30 seconds
      jest.advanceTimersByTime(30000);
      
      const healthCheckCalls = (eventBus.emit as jest.Mock).mock.calls.filter(
        (call: any[]) => call[0] === 'platform:health-check'
      );
      
      expect(healthCheckCalls.length).toBeGreaterThan(0);
      expect(healthCheckCalls[0][1]).toMatchObject({
        timestamp: expect.any(Number),
        status: 'healthy'
      });
    });

    it('should perform multiple health checks', async () => {
      const monitoringPlatform = new CorePlatform({
        enableMonitoring: true
      });
      
      await monitoringPlatform.initialize();
      
      (eventBus.emit as jest.Mock).mockClear();
      
      // Fast-forward 60 seconds (2 health checks)
      jest.advanceTimersByTime(60000);
      
      const healthCheckCalls = (eventBus.emit as jest.Mock).mock.calls.filter(
        (call: any[]) => call[0] === 'platform:health-check'
      );
      
      expect(healthCheckCalls.length).toBeGreaterThanOrEqual(2);
    });

    it('should not perform health checks when monitoring is disabled', async () => {
      const noMonitoringPlatform = new CorePlatform({
        enableMonitoring: false
      });
      
      await noMonitoringPlatform.initialize();
      
      (eventBus.emit as jest.Mock).mockClear();
      
      jest.advanceTimersByTime(30000);
      
      // Should not emit health-check events
      const healthCheckCalls = (eventBus.emit as jest.Mock).mock.calls.filter(
        (call: any[]) => call[0] === 'platform:health-check'
      );
      
      expect(healthCheckCalls.length).toBe(0);
    });
  });

  describe('global event handlers', () => {
    it('should handle plugin:error events', async () => {
      const testPlatform = new CorePlatform();
      (eventBus.on as jest.Mock).mockClear();
      await testPlatform.initialize();
      
      // Find the error handler that was registered
      const pluginErrorCalls = (eventBus.on as jest.Mock).mock.calls.filter(
        (call: any[]) => call[0] === 'plugin:error'
      );
      
      expect(pluginErrorCalls.length).toBeGreaterThan(0);
      
      const errorHandler = pluginErrorCalls[0]?.[1];
      expect(errorHandler).toBeDefined();
      
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      errorHandler({
        pluginId: 'test-plugin',
        error: 'Test error'
      });
      
      expect(consoleSpy).toHaveBeenCalledWith(
        '❌ Plugin error in test-plugin:',
        'Test error'
      );
      
      consoleSpy.mockRestore();
    });

    it('should handle data:error events', async () => {
      const testPlatform = new CorePlatform();
      (eventBus.on as jest.Mock).mockClear();
      await testPlatform.initialize();
      
      // Find the error handler that was registered
      const dataErrorCalls = (eventBus.on as jest.Mock).mock.calls.filter(
        (call: any[]) => call[0] === 'data:error'
      );
      
      expect(dataErrorCalls.length).toBeGreaterThan(0);
      
      const errorHandler = dataErrorCalls[0]?.[1];
      expect(errorHandler).toBeDefined();
      
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      errorHandler({
        source: 'test-source',
        error: 'Data error'
      });
      
      expect(consoleSpy).toHaveBeenCalledWith(
        '❌ Data error from test-source:',
        'Data error'
      );
      
      consoleSpy.mockRestore();
    });
  });

  describe('service initialization', () => {
    it('should initialize data transformation system', async () => {
      const testPlatform = new CorePlatform();
      (registerBuiltInTransformations as jest.Mock).mockClear();
      await testPlatform.initialize();
      
      expect(registerBuiltInTransformations).toHaveBeenCalled();
    });

    it('should initialize plugin communication system', async () => {
      const testPlatform = new CorePlatform();
      (pluginCommunicator.getPendingRequestsCount as jest.Mock).mockClear();
      (pluginCommunicator.getPendingRequestsCount as jest.Mock).mockReturnValue(0);
      await testPlatform.initialize();
      
      expect(pluginCommunicator.getPendingRequestsCount).toHaveBeenCalled();
    });

    it('should initialize hot reload when enabled', async () => {
      (hotReloader.initialize as jest.Mock).mockClear();
      (hotReloader.initialize as jest.Mock).mockResolvedValue(true);
      const hotReloadPlatform = new CorePlatform({
        enableHotReload: true
      });
      
      await hotReloadPlatform.initialize();
      
      expect(hotReloader.initialize).toHaveBeenCalled();
    });

    it('should not initialize hot reload when disabled', async () => {
      const testPlatform = new CorePlatform({
        enableHotReload: false
      });
      (hotReloader.initialize as jest.Mock).mockClear();
      await testPlatform.initialize();
      
      expect(hotReloader.initialize).not.toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('should handle hot reload initialization failure', async () => {
      (hotReloader.initialize as jest.Mock).mockRejectedValueOnce(new Error('Hot reload failed'));
      
      const hotReloadPlatform = new CorePlatform({
        enableHotReload: true
      });
      
      const result = await hotReloadPlatform.initialize();
      
      // Should fail initialization if hot reload fails
      expect(result).toBe(false);
    });

    it('should handle plugin store errors gracefully', async () => {
      // Test that getStatus() handles plugin store errors gracefully
      // Since initialize() doesn't call usePluginStore, we test getStatus() instead
      (usePluginStore as unknown as jest.Mock).mockImplementation(() => {
        throw new Error('Store error');
      });
      
      // Initialize should succeed (doesn't use plugin store)
      const initResult = await platform.initialize();
      expect(initResult).toBe(true);
      
      // getStatus() should handle the error gracefully
      expect(() => {
        platform.getStatus();
      }).not.toThrow();
      
      // getStatus() should return a status object even if plugin store fails
      const status = platform.getStatus();
      expect(status).toBeDefined();
      expect(status.initialized).toBe(true);
    });
  });
});

