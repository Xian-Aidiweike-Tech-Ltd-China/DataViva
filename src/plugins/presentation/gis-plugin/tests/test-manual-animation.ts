#!/usr/bin/env tsx
/**
 * Automated test script for manually controlled animation feature
 * Run with: yarn tsx src/plugins/presentation/gis-plugin/tests/test-manual-animation.ts
 */

import { CesiumManualAnimationUtils, ManualAnimationConfig } from '../src/utils/CesiumManualAnimationUtils';

// Mock Cesium for Node.js environment
const mockCesium = {
  ModelAnimationLoop: {
    NONE: 0,
    REPEAT: 1,
    MIRRORED_REPEAT: 2,
  },
};

// Create mock model
function createMockModel() {
  const mockAnimation = {
    name: 'TestAnimation',
    duration: 5.0,
    speedup: 1.0,
    loop: mockCesium.ModelAnimationLoop.REPEAT,
    reverse: false,
    start: { addEventListener: () => {} },
    stop: { addEventListener: () => {} },
    update: { addEventListener: () => {} },
  };

  const mockActiveAnimations = {
    add: () => mockAnimation,
    remove: () => {},
    length: 1,
    get: () => mockAnimation,
  };

  return {
    readyPromise: Promise.resolve({}),
    activeAnimations: mockActiveAnimations,
    animations: [
      { name: 'TestAnimation', duration: 5.0 },
      { name: 'SecondAnimation', duration: 3.0 },
    ],
  };
}

// Test results
const results = {
  passed: 0,
  failed: 0,
  tests: [] as Array<{ name: string; passed: boolean; error?: string }>,
};

function test(name: string, fn: () => void | Promise<void>) {
  try {
    const result = fn();
    if (result instanceof Promise) {
      return result
        .then(() => {
          results.passed++;
          results.tests.push({ name, passed: true });
          console.log(`✅ ${name}`);
        })
        .catch((error) => {
          results.failed++;
          results.tests.push({ name, passed: false, error: error.message });
          console.error(`❌ ${name}: ${error.message}`);
        });
    } else {
      results.passed++;
      results.tests.push({ name, passed: true });
      console.log(`✅ ${name}`);
    }
  } catch (error: any) {
    results.failed++;
    results.tests.push({ name, passed: false, error: error.message });
    console.error(`❌ ${name}: ${error.message}`);
  }
}

async function runTests() {
  console.log('🧪 Running Manual Animation Feature Tests...\n');

  // Test 1: Setup with enabled
  await test('Setup manual animation when enabled', async () => {
    const model = createMockModel();
    const config: ManualAnimationConfig = {
      enabled: true,
      autoStart: false,
    };

    const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
      'test-model-1',
      model as any,
      config
    );

    if (!controllers || controllers.size === 0) {
      throw new Error('Controllers should be created');
    }
  });

  // Test 2: Setup with disabled
  await test('Do not setup when disabled', async () => {
    const model = createMockModel();
    const config: ManualAnimationConfig = {
      enabled: false,
    };

    const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
      'test-model-2',
      model as any,
      config
    );

    if (controllers.size !== 0) {
      throw new Error('Controllers should not be created when disabled');
    }
  });

  // Test 3: Controller operations
  await test('Animation controller operations', async () => {
    const model = createMockModel();
    const config: ManualAnimationConfig = {
      enabled: true,
      animationName: 'TestAnimation',
      autoStart: false,
    };

    const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
      'test-model-3',
      model as any,
      config
    );

    const controller = controllers.get('TestAnimation');
    if (!controller) {
      throw new Error('Controller should exist');
    }

    // Test start
    controller.start();
    if (!controller.isPlaying) {
      throw new Error('Animation should be playing after start');
    }

    // Test pause
    controller.pause();
    if (!controller.isPaused) {
      throw new Error('Animation should be paused');
    }

    // Test resume
    controller.resume();
    if (controller.isPaused) {
      throw new Error('Animation should not be paused after resume');
    }

    // Test seek
    controller.seek(2.5);
    if (controller.currentTime !== 2.5) {
      throw new Error('Animation time should be 2.5');
    }

    // Test stop
    controller.stop();
    if (controller.isPlaying) {
      throw new Error('Animation should not be playing after stop');
    }
  });

  // Test 4: Bulk operations
  await test('Bulk animation operations', async () => {
    const model = createMockModel();
    const config: ManualAnimationConfig = {
      enabled: true,
      autoStart: false,
    };

    await CesiumManualAnimationUtils.setupManualAnimation(
      'test-model-4',
      model as any,
      config
    );

    // Start all
    CesiumManualAnimationUtils.startAllAnimations('test-model-4');
    const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model-4');
    if (!controllers) {
      throw new Error('Controllers should exist');
    }
    controllers.forEach((controller) => {
      if (!controller.isPlaying) {
        throw new Error('All animations should be playing');
      }
    });

    // Stop all
    CesiumManualAnimationUtils.stopAllAnimations('test-model-4');
    controllers.forEach((controller) => {
      if (controller.isPlaying) {
        throw new Error('All animations should be stopped');
      }
    });
  });

  // Test 5: Controller retrieval
  await test('Controller retrieval', async () => {
    const model = createMockModel();
    const config: ManualAnimationConfig = {
      enabled: true,
      animationName: 'TestAnimation',
      autoStart: false,
    };

    await CesiumManualAnimationUtils.setupManualAnimation(
      'test-model-5',
      model as any,
      config
    );

    const controller = CesiumManualAnimationUtils.getAnimationController(
      'test-model-5',
      'TestAnimation'
    );

    if (!controller) {
      throw new Error('Controller should be retrievable');
    }

    if (controller.name !== 'TestAnimation') {
      throw new Error('Controller name should match');
    }
  });

  // Test 6: Cleanup
  await test('Cleanup animations', async () => {
    const model = createMockModel();
    const config: ManualAnimationConfig = {
      enabled: true,
      autoStart: false,
    };

    await CesiumManualAnimationUtils.setupManualAnimation(
      'test-model-6',
      model as any,
      config
    );

    CesiumManualAnimationUtils.removeModelAnimations('test-model-6');

    const controllers = CesiumManualAnimationUtils.getAnimationControllers('test-model-6');
    if (controllers) {
      throw new Error('Controllers should be removed after cleanup');
    }
  });

  // Test 7: Configuration options
  await test('Configuration options', async () => {
    const model = createMockModel();
    const config: ManualAnimationConfig = {
      enabled: true,
      animationName: 'TestAnimation',
      loop: mockCesium.ModelAnimationLoop.MIRRORED_REPEAT,
      speedup: 2.0,
      autoStart: true,
    };

    const controllers = await CesiumManualAnimationUtils.setupManualAnimation(
      'test-model-7',
      model as any,
      config
    );

    const controller = controllers.get('TestAnimation');
    if (!controller) {
      throw new Error('Controller should exist');
    }

    if (!controller.isPlaying) {
      throw new Error('Animation should auto-start');
    }
  });

  // Print summary
  console.log('\n📊 Test Summary:');
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`📈 Total: ${results.passed + results.failed}`);

  if (results.failed > 0) {
    console.log('\n❌ Failed Tests:');
    results.tests
      .filter((t) => !t.passed)
      .forEach((t) => {
        console.log(`  - ${t.name}: ${t.error}`);
      });
    process.exit(1);
  } else {
    console.log('\n🎉 All tests passed!');
    process.exit(0);
  }
}

// Run tests
runTests().catch((error) => {
  console.error('💥 Test runner error:', error);
  process.exit(1);
});

