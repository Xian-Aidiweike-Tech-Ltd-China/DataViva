/**
 * Data Chunking Utilities
 * 
 * Provides utilities for processing large datasets in chunks to improve
 * memory efficiency and performance.
 * 
 * @module data-chunking
 */

/**
 * Process an array in chunks with a callback function
 * 
 * @param array - The array to process
 * @param chunkSize - Size of each chunk
 * @param callback - Function to process each chunk
 * @returns Promise that resolves when all chunks are processed
 * 
 * @example
 * ```typescript
 * const largeArray = Array.from({ length: 100000 }, (_, i) => i);
 * await processInChunks(largeArray, 1000, async (chunk) => {
 *   console.log(`Processing chunk of ${chunk.length} items`);
 *   // Process chunk...
 * });
 * ```
 */
export async function processInChunks<T>(
  array: T[],
  chunkSize: number,
  callback: (chunk: T[], index: number) => Promise<void> | void
): Promise<void> {
  for (let i = 0; i < array.length; i += chunkSize) {
    const chunk = array.slice(i, i + chunkSize);
    await callback(chunk, Math.floor(i / chunkSize));
  }
}

/**
 * Transform data in chunks to avoid memory issues
 * 
 * @param data - The data array to transform
 * @param chunkSize - Size of each chunk
 * @param transformFn - Function to transform each item
 * @returns Transformed array
 * 
 * @example
 * ```typescript
 * const transformed = await transformInChunks(
 *   largeArray,
 *   1000,
 *   (item) => ({ ...item, processed: true })
 * );
 * ```
 */
export async function transformInChunks<T, R>(
  data: T[],
  chunkSize: number,
  transformFn: (item: T) => R | Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  
  await processInChunks(data, chunkSize, async (chunk) => {
    const transformed = await Promise.all(chunk.map(transformFn));
    results.push(...transformed);
  });
  
  return results;
}

/**
 * Filter data in chunks
 * 
 * @param data - The data array to filter
 * @param chunkSize - Size of each chunk
 * @param filterFn - Function to filter each item
 * @returns Filtered array
 */
export async function filterInChunks<T>(
  data: T[],
  chunkSize: number,
  filterFn: (item: T) => boolean | Promise<boolean>
): Promise<T[]> {
  const results: T[] = [];
  
  await processInChunks(data, chunkSize, async (chunk) => {
    const filtered = await Promise.all(
      chunk.map(async (item) => {
        const shouldInclude = await filterFn(item);
        return shouldInclude ? item : null;
      })
    );
    // Filter out null values - TypeScript needs explicit type narrowing
    for (const item of filtered) {
      if (item !== null && item !== undefined) {
        results.push(item);
      }
    }
  });
  
  return results;
}

/**
 * Create an async generator that yields data in chunks
 * 
 * @param data - The data array
 * @param chunkSize - Size of each chunk
 * @yields Chunks of data
 * 
 * @example
 * ```typescript
 * for await (const chunk of chunkGenerator(largeArray, 1000)) {
 *   console.log(`Processing chunk of ${chunk.length} items`);
 *   // Process chunk...
 * }
 * ```
 */
export async function* chunkGenerator<T>(
  data: T[],
  chunkSize: number
): AsyncGenerator<T[], void, unknown> {
  for (let i = 0; i < data.length; i += chunkSize) {
    yield data.slice(i, i + chunkSize);
  }
}

/**
 * Calculate optimal chunk size based on data size and available memory
 * 
 * @param dataSize - Total number of items
 * @param estimatedItemSize - Estimated size of each item in bytes
 * @param maxMemoryMB - Maximum memory to use in MB (default: 100)
 * @returns Optimal chunk size
 */
export function calculateOptimalChunkSize(
  dataSize: number,
  estimatedItemSize: number = 1024, // 1KB per item default
  maxMemoryMB: number = 100
): number {
  const maxMemoryBytes = maxMemoryMB * 1024 * 1024;
  const maxItemsInMemory = Math.floor(maxMemoryBytes / estimatedItemSize);
  
  // Use 50% of max memory for safety
  const safeChunkSize = Math.floor(maxItemsInMemory * 0.5);
  
  // Ensure chunk size is at least 1 and not larger than data size
  return Math.max(1, Math.min(safeChunkSize, dataSize));
}

/**
 * Process data with progress tracking
 * 
 * @param data - The data array
 * @param chunkSize - Size of each chunk
 * @param processor - Function to process each chunk
 * @param onProgress - Optional progress callback
 * @returns Promise that resolves when processing is complete
 */
export async function processWithProgress<T, R>(
  data: T[],
  chunkSize: number,
  processor: (chunk: T[]) => Promise<R[]> | R[],
  onProgress?: (progress: { processed: number; total: number; percentage: number }) => void
): Promise<R[]> {
  const results: R[] = [];
  const total = data.length;
  let processed = 0;
  
  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.slice(i, i + chunkSize);
    const chunkResults = await processor(chunk);
    results.push(...chunkResults);
    
    processed += chunk.length;
    
    if (onProgress) {
      onProgress({
        processed,
        total,
        percentage: Math.round((processed / total) * 100)
      });
    }
  }
  
  return results;
}

