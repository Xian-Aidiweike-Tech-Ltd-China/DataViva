/**
 * Unit tests for data chunking utilities
 */

import {
  processInChunks,
  transformInChunks,
  filterInChunks,
  chunkGenerator,
  calculateOptimalChunkSize,
  processWithProgress
} from '../data-chunking';

describe('Data Chunking Utilities', () => {
  describe('processInChunks', () => {
    it('should process array in chunks', async () => {
      const array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const processed: number[] = [];
      
      await processInChunks(array, 3, async (chunk) => {
        processed.push(...chunk);
      });
      
      expect(processed).toEqual(array);
    });

    it('should handle empty array', async () => {
      const processed: number[] = [];
      
      await processInChunks([], 3, async (chunk) => {
        processed.push(...chunk);
      });
      
      expect(processed).toEqual([]);
    });

    it('should handle chunk size larger than array', async () => {
      const array = [1, 2, 3];
      const processed: number[] = [];
      
      await processInChunks(array, 10, async (chunk) => {
        processed.push(...chunk);
      });
      
      expect(processed).toEqual(array);
    });

    it('should call callback with correct chunk index', async () => {
      const array = [1, 2, 3, 4, 5];
      const indices: number[] = [];
      
      await processInChunks(array, 2, async (_chunk, index) => {
        indices.push(index);
      });
      
      expect(indices).toEqual([0, 1, 2]);
    });
  });

  describe('transformInChunks', () => {
    it('should transform array in chunks', async () => {
      const array = [1, 2, 3, 4, 5];
      const transformFn = (item: number) => item * 2;
      
      const result = await transformInChunks(array, 2, transformFn);
      
      expect(result).toEqual([2, 4, 6, 8, 10]);
    });

    it('should handle async transform function', async () => {
      const array = [1, 2, 3];
      const transformFn = async (item: number) => Promise.resolve(item * 2);
      
      const result = await transformInChunks(array, 2, transformFn);
      
      expect(result).toEqual([2, 4, 6]);
    });

    it('should handle empty array', async () => {
      const result = await transformInChunks([], 2, (x: number) => x);
      expect(result).toEqual([]);
    });
  });

  describe('filterInChunks', () => {
    it('should filter array in chunks', async () => {
      const array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const filterFn = (item: number) => item % 2 === 0;
      
      const result = await filterInChunks(array, 3, filterFn);
      
      expect(result).toEqual([2, 4, 6, 8, 10]);
    });

    it('should handle async filter function', async () => {
      const array = [1, 2, 3, 4, 5];
      const filterFn = async (item: number) => Promise.resolve(item > 2);
      
      const result = await filterInChunks(array, 2, filterFn);
      
      expect(result).toEqual([3, 4, 5]);
    });

    it('should handle empty array', async () => {
      const result = await filterInChunks([], 2, () => true);
      expect(result).toEqual([]);
    });
  });

  describe('chunkGenerator', () => {
    it('should generate chunks correctly', async () => {
      const array = [1, 2, 3, 4, 5, 6];
      const chunks: number[][] = [];
      
      for await (const chunk of chunkGenerator(array, 2)) {
        chunks.push(chunk);
      }
      
      expect(chunks).toEqual([[1, 2], [3, 4], [5, 6]]);
    });

    it('should handle empty array', async () => {
      const chunks: number[][] = [];
      
      for await (const chunk of chunkGenerator([], 2)) {
        chunks.push(chunk);
      }
      
      expect(chunks).toEqual([]);
    });
  });

  describe('calculateOptimalChunkSize', () => {
    it('should calculate optimal chunk size', () => {
      const chunkSize = calculateOptimalChunkSize(10000, 1024, 100);
      expect(chunkSize).toBeGreaterThan(0);
      expect(chunkSize).toBeLessThanOrEqual(10000);
    });

    it('should return at least 1', () => {
      const chunkSize = calculateOptimalChunkSize(100, 1000000, 1);
      expect(chunkSize).toBeGreaterThanOrEqual(1);
    });

    it('should not exceed data size', () => {
      const chunkSize = calculateOptimalChunkSize(100, 1, 1000);
      expect(chunkSize).toBeLessThanOrEqual(100);
    });
  });

  describe('processWithProgress', () => {
    it('should process with progress tracking', async () => {
      const array = [1, 2, 3, 4, 5];
      const progressUpdates: any[] = [];
      
      const result = await processWithProgress(
        array,
        2,
        (chunk) => chunk.map(x => x * 2),
        (progress) => {
          progressUpdates.push(progress);
        }
      );
      
      expect(result).toEqual([2, 4, 6, 8, 10]);
      expect(progressUpdates.length).toBeGreaterThan(0);
      expect(progressUpdates[progressUpdates.length - 1].percentage).toBe(100);
    });

    it('should work without progress callback', async () => {
      const array = [1, 2, 3];
      const result = await processWithProgress(
        array,
        2,
        (chunk) => chunk.map(x => x * 2)
      );
      
      expect(result).toEqual([2, 4, 6]);
    });
  });
});

