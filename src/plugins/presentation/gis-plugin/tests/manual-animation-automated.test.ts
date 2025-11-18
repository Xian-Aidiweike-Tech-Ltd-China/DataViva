/**
 * Automated test suite for manually controlled animation feature
 * Comprehensive tests that verify all functionality
 */

import { CesiumManualAnimationUtils, ManualAnimationConfig } from '../src/utils/CesiumManualAnimationUtils';

// Mock Cesium with complete implementation
jest.mock('cesium', () => ({
  ModelAnimationLoop: {
    NONE: 0,
    REPEAT: 1,
    MIRRORED_REPEAT: 2,
  },
  Model: jest.fn(),
  ImageBasedLighting: jest.fn().mockImplementation(() => ({
    imageBasedLightingFactor: { x: 1.0, y: 1.0 },
    luminanceAtZenith: 0.2,
  })),
}));

import * as Cesium from 'cesium';
const mockCesium = Cesium as any;

describe('CesiumManualAnimationUtils - Automated Tests', () => {
  let mockModel: any;
  let mockAnimation: any;
  let mockActiveAnimations: any;
  let updateIntervalId: any;

  beforeEach(() => {
    // Create mock event objects
    const mockStartEvent = {
      addEventListener: jest.fn(),
    };
    const mockStopEvent = {
      addEventListener: jest.fn(),
    };
    const mockUpdateEvent = {
      addEventListener: jest.fn(),
    };

    // Create a more complete mock animation with both function and event object
    mockAnimation = {
      name: 'TestAnimation',
      duration: 5.0,
      speedup: 1.0,
      loop: mockCesium.ModelAnimationLoop.REPEAT,
      reverse: false,
      model: null,
      start: Object.assign(jest.fn(), mockStartEvent), // Both function and event object
      stop: Object.assign(jest.fn(), mockStopEvent), // Both function and event object
      update: mockUpdateEvent, // Event object
      _time: 0, // Internal time property
    };

    // Create mock active animations collection
    mockActiveAnimations = {
      add: jest.fn().mockReturnValue(mockAnimation),
      remove: jest.fn(),
      length: 1,
      get: jest.fn().mockReturnValue(mockAnimation),
    };

    // Create complete mock model
    mockModel = {
      readyPromise: Promise.resolve(mockModel),
      activeAnimations: mockActiveAnimations,
      animations: [
        {
          name: 'TestAnimation',
          duration: 5.0,
        },
        {
          name: 'SecondAnimation',
          duration: 3.0,
        },
      ],
      primitive: null,
    };

    // Mock setTimeout/clearTimeout for update loop
    updateIntervalId = 1;
    global.setTimeout = jest.fn((_fn: unknown, _delay: number) => {
      return updateIntervalId++ as any;
    }) as unknown as typeof setTimeout;
    global.clearTimeout = jest.fn() as unknown as typeof clearTimeout;

    // Mock performance.now
    global.performance = {
      now: jest.fn(() => Date.now()),
    } as any;

    jest.clearAllMocks();
  });

  afterEach(() => {
    // Cleanup
    CesiumManualAnimationUtils.removeModelAnimations('test-model');
    CesiumManualAnimationUtils.removeModelAnimations('test-model-2');
    jest.clearAllMocks();
  });

  describe('Basic Functionality', () => {
    test('should create animation controllers when enabled', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      expect(controllers).toBeDefined();
      expect(controllers.size).toBe(2); // Two animations in mock model
      expect(mockActiveAnimations.add).toHaveBeenCalledTimes(2);
    });

    test('should not create controllers when disabled', async () => {
      const config: ManualAnimationConfig = {
        enabled: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      expect(controllers.size).toBe(0);
      expect(mockActiveAnimations.add).not.toHaveBeenCalled();
    });

    test('should handle model ready promise rejection', async () => {
      const errorModel = {
        readyPromise: Promise.reject(new Error('Model load failed')),
      };

      await expect(
        CesiumManualAnimationUtils.setupManualAnimation(
          'test-model',
          errorModel as any,
          { enabled: true }
        )
      ).rejects.toThrow('Model load failed');
    });
  });

  describe('Animation Controller Operations', () => {
    let controllers: Map<string, any>;

    beforeEach(async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
        autoStart: false,
      };

      controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );
    });

    test('should start animation', () => {
      const controller = controllers.get('TestAnimation');
      expect(controller).toBeDefined();
      
      controller.start();
      
      expect(controller.isPlaying).toBe(true);
      expect(controller.isPaused).toBe(false);
      expect(controller.currentTime).toBe(0);
    });

    test('should stop animation', () => {
      const controller = controllers.get('TestAnimation');
      controller.start();
      controller.stop();
      
      expect(controller.isPlaying).toBe(false);
      expect(controller.isPaused).toBe(false);
      expect(controller.currentTime).toBe(0);
    });

    test('should pause and resume animation', () => {
      const controller = controllers.get('TestAnimation');
      controller.start();
      
      controller.pause();
      expect(controller.isPaused).toBe(true);
      expect(controller.isPlaying).toBe(true);
      
      controller.resume();
      expect(controller.isPaused).toBe(false);
    });

    test('should seek to specific time', () => {
      const controller = controllers.get('TestAnimation');
      controller.seek(2.5);
      
      expect(controller.currentTime).toBe(2.5);
    });

    test('should clamp seek time to duration', () => {
      const controller = controllers.get('TestAnimation');
      controller.seek(10.0); // Beyond duration of 5.0
      
      expect(controller.currentTime).toBeLessThanOrEqual(controller.duration);
    });

    test('should set animation speed', () => {
      const controller = controllers.get('TestAnimation');
      controller.setSpeed(2.0);
      
      expect(controller.animation.speedup).toBe(2.0);
    });

    test('should remove animation controller', () => {
      const controller = controllers.get('TestAnimation');
      const initialSize = controllers.size;
      
      controller.remove();
      
      expect(controllers.size).toBe(initialSize - 1);
      expect(mockActiveAnimations.remove).toHaveBeenCalled();
    });
  });

  describe('Configuration Options', () => {
    test('should use specified animation name', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
        autoStart: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      expect(controllers.size).toBe(1);
      expect(controllers.has('TestAnimation')).toBe(true);
    });

    test('should use specified loop mode', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
        loop: mockCesium.ModelAnimationLoop.MIRRORED_REPEAT,
        autoStart: false,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      expect(mockActiveAnimations.add).toHaveBeenCalledWith(
        expect.objectContaining({
          loop: mockCesium.ModelAnimationLoop.MIRRORED_REPEAT,
        })
      );
    });

    test('should use specified speedup', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
        speedup: 2.0,
        autoStart: false,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      expect(mockActiveAnimations.add).toHaveBeenCalledWith(
        expect.objectContaining({
          speedup: 2.0,
        })
      );
    });

    test('should auto-start when configured', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
        autoStart: true,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      const controller = controllers.get('TestAnimation');
      expect(controller).toBeDefined();
      if (controller) {
        expect(controller.isPlaying).toBe(true);
      }
    });
  });

  describe('Bulk Operations', () => {
    beforeEach(async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );
    });

    test('should start all animations', () => {
      CesiumManualAnimationUtils.startAllAnimations('test-model');
      
      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPlaying).toBe(true);
      });
    });

    test('should stop all animations', () => {
      CesiumManualAnimationUtils.startAllAnimations('test-model');
      CesiumManualAnimationUtils.stopAllAnimations('test-model');
      
      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPlaying).toBe(false);
      });
    });

    test('should pause all animations', () => {
      CesiumManualAnimationUtils.startAllAnimations('test-model');
      CesiumManualAnimationUtils.pauseAllAnimations('test-model');
      
      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPaused).toBe(true);
      });
    });

    test('should resume all animations', () => {
      CesiumManualAnimationUtils.startAllAnimations('test-model');
      CesiumManualAnimationUtils.pauseAllAnimations('test-model');
      CesiumManualAnimationUtils.resumeAllAnimations('test-model');
      
      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPaused).toBe(false);
      });
    });
  });

  describe('Controller Retrieval', () => {
    beforeEach(async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );
    });

    test('should retrieve all controllers', () => {
      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      
      expect(controllers).toBeDefined();
      expect(controllers?.size).toBe(2);
    });

    test('should retrieve specific controller by name', () => {
      const controller = CesiumManualAnimationUtils.getAnimationController(
        'test-model',
        'TestAnimation'
      );
      
      expect(controller).toBeDefined();
      expect(controller?.name).toBe('TestAnimation');
    });

    test('should return undefined for non-existent controller', () => {
      const controller = CesiumManualAnimationUtils.getAnimationController(
        'test-model',
        'NonExistent'
      );
      
      expect(controller).toBeUndefined();
    });

    test('should return undefined for non-existent model', () => {
      const controllers = CesiumManualAnimationUtils.getAnimationControllers('non-existent');
      
      expect(controllers).toBeUndefined();
    });
  });

  describe('Cleanup', () => {
    test('should remove all animations for a model', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      CesiumManualAnimationUtils.removeModelAnimations('test-model');

      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      expect(controllers).toBeUndefined();
      expect(global.clearTimeout).toHaveBeenCalled();
    });
  });

  describe('Update Loop', () => {
    test('should start update loop when animations are created', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        updateInterval: 16,
        autoStart: true,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      // Update loop should be started
      expect(global.setTimeout).toHaveBeenCalled();
    });

    test('should stop update loop when all animations are removed', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
        autoStart: false,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel,
        config
      );

      const controller = CesiumManualAnimationUtils.getAnimationController(
        'test-model',
        'TestAnimation'
      );
      controller?.remove();

      // Update loop should be stopped
      expect(global.clearTimeout).toHaveBeenCalled();
    });
  });
});

