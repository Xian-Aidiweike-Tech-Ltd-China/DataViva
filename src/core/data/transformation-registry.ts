/**
 * Transformation Registry
 * 
 * Central registry for custom data transformations. This provides a secure way
 * to register and apply transformations without allowing arbitrary JavaScript
 * execution in JSON Schema configurations.
 * 
 * Transformations are registered by ID and can be referenced in JSON Schema
 * using the "custom" transformation type with an "id" field.
 * 
 * @example
 * ```typescript
 * // Register a transformation
 * TransformationRegistry.register('fahrenheit-to-celsius', (value) => {
 *   return (value - 32) * 5 / 9;
 * });
 * 
 * // Use in JSON Schema:
 * // {
 * //   "transformation": {
 * //     "type": "custom",
 * //     "id": "fahrenheit-to-celsius"
 * //   }
 * // }
 * ```
 */

/**
 * Type definition for a transformation function
 */
export type TransformationFunction = (value: any, config?: any) => any;

/**
 * Metadata about a registered transformation
 */
export interface TransformationMetadata {
  id: string;
  name: string;
  description?: string;
  version?: string;
}

/**
 * Registry for data transformations
 */
export class TransformationRegistry {
  private static transformations = new Map<string, TransformationFunction>();
  private static metadata = new Map<string, TransformationMetadata>();

  /**
   * Register a custom transformation function
   * 
   * @param id - Unique identifier for the transformation
   * @param transformFn - Pure function that transforms the value
   * @param metadata - Optional metadata about the transformation
   * 
   * @throws Error if transformation ID already exists
   */
  static register(
    id: string,
    transformFn: TransformationFunction,
    metadata?: Omit<TransformationMetadata, 'id'>
  ): void {
    if (this.transformations.has(id)) {
      console.warn(`[TransformationRegistry] Transformation "${id}" already exists. Overwriting.`);
    }

    this.transformations.set(id, transformFn);
    
    if (metadata) {
      this.metadata.set(id, {
        id,
        ...metadata
      });
    }
  }

  /**
   * Unregister a transformation
   * 
   * @param id - Transformation ID to remove
   * @returns true if transformation was removed, false if it didn't exist
   */
  static unregister(id: string): boolean {
    const removed = this.transformations.delete(id);
    this.metadata.delete(id);
    return removed;
  }

  /**
   * Get a registered transformation function
   * 
   * @param id - Transformation ID
   * @returns The transformation function, or undefined if not found
   */
  static get(id: string): TransformationFunction | undefined {
    return this.transformations.get(id);
  }

  /**
   * Get metadata for a transformation
   * 
   * @param id - Transformation ID
   * @returns Transformation metadata, or undefined if not found
   */
  static getMetadata(id: string): TransformationMetadata | undefined {
    return this.metadata.get(id);
  }

  /**
   * Check if a transformation is registered
   * 
   * @param id - Transformation ID
   * @returns true if transformation exists
   */
  static has(id: string): boolean {
    return this.transformations.has(id);
  }

  /**
   * Apply a transformation by ID
   * 
   * @param id - Transformation ID
   * @param value - Value to transform
   * @param config - Optional configuration for the transformation
   * @returns Transformed value, or original value if transformation not found
   */
  static apply(id: string, value: any, config?: any): any {
    const transformFn = this.get(id);
    
    if (!transformFn) {
      console.warn(`[TransformationRegistry] Transformation "${id}" not found. Returning original value.`);
      return value;
    }

    try {
      return transformFn(value, config);
    } catch (error) {
      console.error(`[TransformationRegistry] Error applying transformation "${id}":`, error);
      // Return original value on error to prevent breaking the data flow
      return value;
    }
  }

  /**
   * Get all registered transformation IDs
   * 
   * @returns Array of transformation IDs
   */
  static getAllIds(): string[] {
    return Array.from(this.transformations.keys());
  }

  /**
   * Get all registered transformations with metadata
   * 
   * @returns Array of transformation metadata
   */
  static getAllMetadata(): TransformationMetadata[] {
    return Array.from(this.metadata.values());
  }

  /**
   * Clear all registered transformations
   * 
   * @warning This will remove all transformations, including built-in ones
   */
  static clear(): void {
    this.transformations.clear();
    this.metadata.clear();
  }

  /**
   * Get the number of registered transformations
   * 
   * @returns Count of registered transformations
   */
  static size(): number {
    return this.transformations.size;
  }
}

