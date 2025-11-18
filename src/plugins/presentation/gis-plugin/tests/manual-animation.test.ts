/**
 * Test suite for manually controlled animation feature
 * Tests the CesiumManualAnimationUtils functionality
 */

import { CesiumManualAnimationUtils, ManualAnimationConfig } from '../src/utils/CesiumManualAnimationUtils';

// Mock Cesium
jest.mock('cesium', () => ({
  ModelAnimationLoop: {
    NONE: 0,
    REPEAT: 1,
    MIRRORED_REPEAT: 2,
  },
  ImageBasedLighting: jest.fn().mockImplementation(() => ({
    imageBasedLightingFactor: { x: 1.0, y: 1.0 },
    luminanceAtZenith: 0.2,
  })),
}));

describe('CesiumManualAnimationUtils', () => {
  let mockModel: any;
  let mockActiveAnimations: any;

  beforeEach(() => {
    // Create mock event objects for start/stop
    const mockStartEvent = {
      addEventListener: jest.fn(),
    };
    const mockStopEvent = {
      addEventListener: jest.fn(),
    };
    const mockUpdateEvent = {
      addEventListener: jest.fn(),
    };

    // Create mock animation with both event objects and methods
    const mockAnimation = {
      name: 'TestAnimation',
      duration: 5.0,
      speedup: 1.0,
      loop: 1, // REPEAT
      reverse: false,
      start: Object.assign(() => {}, mockStartEvent), // Both function and event object
      stop: Object.assign(() => {}, mockStopEvent), // Both function and event object
      update: mockUpdateEvent, // Event object
      _time: 0, // Internal time property
      model: mockModel, // Reference to model
    };

    // Create mock active animations collection
    mockActiveAnimations = {
      add: jest.fn().mockReturnValue(mockAnimation),
      remove: jest.fn(),
      length: 1,
      get: jest.fn().mockReturnValue(mockAnimation),
    };

    // Create mock model with proper structure
    mockModel = {
      readyPromise: Promise.resolve(mockModel),
      activeAnimations: mockActiveAnimations,
      animations: [
        {
          name: 'TestAnimation',
          duration: 5.0,
        },
      ],
      primitive: {
        scene: {
          clock: {
            shouldAnimate: true
          }
        }
      }
    };

    // Reset all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Cleanup any animation controllers
    CesiumManualAnimationUtils.removeModelAnimations('test-model');
  });

  describe('setupManualAnimation', () => {
    it('should setup manual animation when enabled', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
        loop: 1, // REPEAT
        speedup: 1.0,
        autoStart: true,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      expect(controllers).toBeDefined();
      expect(controllers.size).toBeGreaterThan(0);
      expect(mockActiveAnimations.add).toHaveBeenCalled();
    });

    it('should not setup animation when disabled', async () => {
      const config: ManualAnimationConfig = {
        enabled: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      expect(controllers.size).toBe(0);
      expect(mockActiveAnimations.add).not.toHaveBeenCalled();
    });

    it('should handle model ready promise rejection', async () => {
      const errorModel = {
        readyPromise: Promise.reject(new Error('Model load failed')),
      };

      const config: ManualAnimationConfig = {
        enabled: true,
      };

      await expect(
        CesiumManualAnimationUtils.setupManualAnimation(
          'test-model',
          errorModel as any,
          config
        )
      ).rejects.toThrow();
    });
  });

  describe('AnimationController', () => {
    it('should create controller with correct properties', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = controllers.values().next().value;
      expect(controller).toBeDefined();
      if (controller) {
        expect(controller.name).toBe('TestAnimation');
        expect(controller.duration).toBe(5.0);
        expect(controller.isPlaying).toBe(false);
        expect(controller.isPaused).toBe(false);
      }
    });

    it('should start animation', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = controllers.values().next().value;
      expect(controller).toBeDefined();
      if (controller) {
        controller.start();
        expect(controller.isPlaying).toBe(true);
        expect(controller.isPaused).toBe(false);
      }
    });

    it('should stop animation', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: true,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = controllers.values().next().value;
      expect(controller).toBeDefined();
      if (controller) {
        controller.stop();
        expect(controller.isPlaying).toBe(false);
        expect(controller.currentTime).toBe(0);
      }
    });

    it('should pause and resume animation', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: true,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = controllers.values().next().value;
      expect(controller).toBeDefined();
      if (controller) {
        controller.pause();
        expect(controller.isPaused).toBe(true);
        expect(controller.isPlaying).toBe(true);

        controller.resume();
        expect(controller.isPaused).toBe(false);
      }
    });

    it('should seek to specific time', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = controllers.values().next().value;
      expect(controller).toBeDefined();
      if (controller) {
        controller.seek(2.5);
        expect(controller.currentTime).toBe(2.5);
      }
    });

    it('should clamp seek time to duration', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = controllers.values().next().value;
      expect(controller).toBeDefined();
      if (controller) {
        controller.seek(10.0); // Beyond duration
        expect(controller.currentTime).toBeLessThanOrEqual(controller.duration);
      }
    });

    it('should set animation speed', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = controllers.values().next().value;
      expect(controller).toBeDefined();
      if (controller) {
        controller.setSpeed(2.0);
        // @ts-ignore - speedup may not be in type definitions
        expect((controller.animation as any).speedup).toBe(2.0);
      }
    });
  });

  describe('getAnimationController', () => {
    it('should retrieve animation controller by name', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        animationName: 'TestAnimation',
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      const controller = CesiumManualAnimationUtils.getAnimationController(
        'test-model',
        'TestAnimation'
      );

      expect(controller).toBeDefined();
      expect(controller?.name).toBe('TestAnimation');
    });

    it('should return undefined for non-existent controller', () => {
      const controller = CesiumManualAnimationUtils.getAnimationController(
        'non-existent',
        'NonExistent'
      );

      expect(controller).toBeUndefined();
    });
  });

  describe('removeModelAnimations', () => {
    it('should remove all animations for a model', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      CesiumManualAnimationUtils.removeModelAnimations('test-model');

      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      expect(controllers).toBeUndefined();
    });
  });

  describe('bulk operations', () => {
    it('should start all animations', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: false,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      CesiumManualAnimationUtils.startAllAnimations('test-model');

      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPlaying).toBe(true);
      });
    });

    it('should stop all animations', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: true,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      CesiumManualAnimationUtils.stopAllAnimations('test-model');

      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPlaying).toBe(false);
      });
    });

    it('should pause all animations', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: true,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      CesiumManualAnimationUtils.pauseAllAnimations('test-model');

      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPaused).toBe(true);
      });
    });

    it('should resume all animations', async () => {
      const config: ManualAnimationConfig = {
        enabled: true,
        autoStart: true,
      };

      await CesiumManualAnimationUtils.setupManualAnimation(
        'test-model',
        mockModel as any,
        config
      );

      CesiumManualAnimationUtils.pauseAllAnimations('test-model');
      CesiumManualAnimationUtils.resumeAllAnimations('test-model');

      const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model');
      controllers?.forEach((controller) => {
        expect(controller.isPaused).toBe(false);
      });
    });
  });
});

