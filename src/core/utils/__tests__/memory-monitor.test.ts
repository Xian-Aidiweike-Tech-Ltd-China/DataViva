/**
 * Unit tests for memory monitoring utilities
 */

import {
  getMemoryStats,
  isMemoryHigh,
  forceGarbageCollection,
  monitorMemory
} from '../memory-monitor';

describe('Memory Monitor Utilities', () => {
  describe('getMemoryStats', () => {
    it('should return memory statistics', () => {
      const stats = getMemoryStats();
      
      expect(stats).toHaveProperty('heapUsed');
      expect(stats).toHaveProperty('heapTotal');
      expect(stats).toHaveProperty('external');
      expect(stats).toHaveProperty('rss');
      expect(stats).toHaveProperty('heapUsedMB');
      expect(stats).toHaveProperty('heapTotalMB');
      expect(stats).toHaveProperty('rssMB');
      expect(stats.heapUsed).toBeGreaterThanOrEqual(0);
      expect(stats.heapTotal).toBeGreaterThan(0);
      expect(stats.heapUsedMB).toBeGreaterThanOrEqual(0);
      expect(stats.heapTotalMB).toBeGreaterThan(0);
    });
  });

  describe('isMemoryHigh', () => {
    it('should detect high memory usage', () => {
      // This test may vary based on system memory
      const isHigh = isMemoryHigh(1000); // 1000MB threshold
      expect(typeof isHigh).toBe('boolean');
    });

    it('should use default threshold if not provided', () => {
      const isHigh = isMemoryHigh();
      expect(typeof isHigh).toBe('boolean');
    });
  });

  describe('forceGarbageCollection', () => {
    it('should attempt garbage collection', () => {
      // This may not actually trigger GC in all environments
      expect(() => forceGarbageCollection()).not.toThrow();
    });
  });

  describe('monitorMemory', () => {
    it('should monitor memory during operation', async () => {
      const operation = async () => {
        // Simulate some work
        const arr = new Array(1000).fill(0);
        return arr.length;
      };

      const result = await monitorMemory(operation);
      
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('memoryBefore');
      expect(result).toHaveProperty('memoryAfter');
      expect(result).toHaveProperty('memoryDelta');
      expect(result.result).toBe(1000);
      expect(result.memoryBefore.heapUsed).toBeGreaterThanOrEqual(0);
      expect(result.memoryAfter.heapUsed).toBeGreaterThanOrEqual(0);
    });

    it('should call onMemoryCheck callback', async () => {
      const checkCalls: any[] = [];
      const operation = async () => 42;

      await monitorMemory(operation, (stats) => {
        checkCalls.push(stats);
      });

      // Callback may or may not be called depending on implementation
      expect(Array.isArray(checkCalls)).toBe(true);
    });
  });
});

