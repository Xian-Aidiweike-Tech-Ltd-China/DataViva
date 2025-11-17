/**
 * Memory Monitoring Utilities
 * 
 * Provides utilities for monitoring memory usage and managing memory
 * for large data processing operations.
 * 
 * @module memory-monitor
 */

/**
 * Memory usage statistics
 */
export interface MemoryStats {
  /** Heap used in bytes */
  heapUsed: number;
  /** Heap total in bytes */
  heapTotal: number;
  /** External memory in bytes */
  external: number;
  /** RSS (Resident Set Size) in bytes */
  rss: number;
  /** Heap used in MB */
  heapUsedMB: number;
  /** Heap total in MB */
  heapTotalMB: number;
  /** RSS in MB */
  rssMB: number;
}

/**
 * Get current memory usage statistics
 * 
 * @returns Memory statistics object
 * 
 * @example
 * ```typescript
 * const stats = getMemoryStats();
 * console.log(`Heap used: ${stats.heapUsedMB}MB`);
 * ```
 */
export function getMemoryStats(): MemoryStats {
  if (typeof process === 'undefined' || !process.memoryUsage) {
    // Browser environment - return mock stats
    return {
      heapUsed: 0,
      heapTotal: 0,
      external: 0,
      rss: 0,
      heapUsedMB: 0,
      heapTotalMB: 0,
      rssMB: 0
    };
  }
  
  const usage = process.memoryUsage();
  
  return {
    heapUsed: usage.heapUsed,
    heapTotal: usage.heapTotal,
    external: usage.external,
    rss: usage.rss,
    heapUsedMB: Math.round(usage.heapUsed / 1024 / 1024 * 100) / 100,
    heapTotalMB: Math.round(usage.heapTotal / 1024 / 1024 * 100) / 100,
    rssMB: Math.round(usage.rss / 1024 / 1024 * 100) / 100
  };
}

/**
 * Check if memory usage is above threshold
 * 
 * @param thresholdMB - Memory threshold in MB (default: 500)
 * @returns True if memory usage exceeds threshold
 */
export function isMemoryHigh(thresholdMB: number = 500): boolean {
  const stats = getMemoryStats();
  return stats.heapUsedMB > thresholdMB;
}

/**
 * Force garbage collection if available
 * 
 * Note: Only works in Node.js with --expose-gc flag
 */
export function forceGarbageCollection(): void {
  if (typeof global !== 'undefined' && (global as any).gc) {
    (global as any).gc();
  }
}

/**
 * Monitor memory usage during an operation
 * 
 * @param operation - Async operation to monitor
 * @param onMemoryCheck - Optional callback when memory is checked
 * @returns Result of the operation and memory stats
 * 
 * @example
 * ```typescript
 * const { result, memoryBefore, memoryAfter } = await monitorMemory(
 *   async () => {
 *     // Your operation
 *     return processLargeData();
 *   },
 *   (stats) => console.log(`Memory: ${stats.heapUsedMB}MB`)
 * );
 * ```
 */
export async function monitorMemory<T>(
  operation: () => Promise<T>,
  onMemoryCheck?: (stats: MemoryStats) => void
): Promise<{
  result: T;
  memoryBefore: MemoryStats;
  memoryAfter: MemoryStats;
  memoryDelta: MemoryStats;
}> {
  const memoryBefore = getMemoryStats();
  if (onMemoryCheck) {
    onMemoryCheck(memoryBefore);
  }
  
  const result = await operation();
  
  const memoryAfter = getMemoryStats();
  if (onMemoryCheck) {
    onMemoryCheck(memoryAfter);
  }
  
  const memoryDelta: MemoryStats = {
    heapUsed: memoryAfter.heapUsed - memoryBefore.heapUsed,
    heapTotal: memoryAfter.heapTotal - memoryBefore.heapTotal,
    external: memoryAfter.external - memoryBefore.external,
    rss: memoryAfter.rss - memoryBefore.rss,
    heapUsedMB: Math.round((memoryAfter.heapUsedMB - memoryBefore.heapUsedMB) * 100) / 100,
    heapTotalMB: Math.round((memoryAfter.heapTotalMB - memoryBefore.heapTotalMB) * 100) / 100,
    rssMB: Math.round((memoryAfter.rssMB - memoryBefore.rssMB) * 100) / 100
  };
  
  return {
    result,
    memoryBefore,
    memoryAfter,
    memoryDelta
  };
}

/**
 * Memory-aware data processor that monitors memory and adjusts chunk size
 * 
 * @param data - Data to process
 * @param processor - Function to process data
 * @param options - Processing options
 * @returns Processed results
 */
export async function processWithMemoryAwareness<T, R>(
  data: T[],
  processor: (chunk: T[]) => Promise<R[]> | R[],
  options: {
    initialChunkSize?: number;
    maxMemoryMB?: number;
    onMemoryWarning?: (stats: MemoryStats) => void;
  } = {}
): Promise<R[]> {
  const {
    initialChunkSize = 1000,
    maxMemoryMB = 500,
    onMemoryWarning
  } = options;
  
  let chunkSize = initialChunkSize;
  const results: R[] = [];
  
  for (let i = 0; i < data.length; i += chunkSize) {
    // Check memory before processing
    const stats = getMemoryStats();
    
    if (stats.heapUsedMB > maxMemoryMB) {
      if (onMemoryWarning) {
        onMemoryWarning(stats);
      }
      
      // Reduce chunk size if memory is high
      chunkSize = Math.max(100, Math.floor(chunkSize * 0.5));
      
      // Try to force GC if available
      forceGarbageCollection();
      
      // Wait a bit for GC to complete
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    const chunk = data.slice(i, i + chunkSize);
    const chunkResults = await processor(chunk);
    results.push(...chunkResults);
  }
  
  return results;
}

