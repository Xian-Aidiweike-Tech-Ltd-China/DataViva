/**
 * Data Access Utilities
 * 
 * Common utilities for accessing data from objects, including nested property access.
 * These utilities abstract common data access patterns so plugin developers
 * don't need to implement them manually.
 */

/**
 * Get a nested value from an object using dot notation
 * 
 * Supports accessing nested properties like "temperature.value" or "user.profile.name".
 * This is commonly used when mapping data fields in plugin configurations.
 * 
 * @param obj - The object to extract from
 * @param path - Dot-separated path (e.g., "temperature.value", "user.profile.name")
 * @returns The value at the path, or undefined if not found
 * 
 * @example
 * ```typescript
 * const data = {
 *   temperature: { value: 25, unit: 'C' },
 *   user: { profile: { name: 'John' } }
 * };
 * 
 * getNestedValue(data, 'temperature.value'); // 25
 * getNestedValue(data, 'user.profile.name'); // 'John'
 * getNestedValue(data, 'nonexistent.path'); // undefined
 * ```
 */
export function getNestedValue(obj: any, path: string): any {
  if (!obj || !path) return undefined;
  
  return path.split('.').reduce((current, key) => {
    if (current === null || current === undefined) return undefined;
    return current[key];
  }, obj);
}

/**
 * Set a nested value in an object using dot notation
 * 
 * Creates intermediate objects as needed to set nested properties.
 * 
 * @param obj - The object to modify
 * @param path - Dot-separated path (e.g., "temperature.value")
 * @param value - The value to set
 * @returns The modified object
 * 
 * @example
 * ```typescript
 * const data = {};
 * setNestedValue(data, 'temperature.value', 25);
 * // data = { temperature: { value: 25 } }
 * ```
 */
export function setNestedValue(obj: any, path: string, value: any): any {
  if (!obj || !path) return obj;
  
  const keys = path.split('.');
  const lastKey = keys.pop()!;
  
  const target = keys.reduce((current, key) => {
    if (current[key] === undefined || current[key] === null) {
      current[key] = {};
    }
    return current[key];
  }, obj);
  
  target[lastKey] = value;
  return obj;
}

/**
 * Check if a nested path exists in an object
 * 
 * @param obj - The object to check
 * @param path - Dot-separated path
 * @returns True if the path exists and has a value
 * 
 * @example
 * ```typescript
 * const data = { temperature: { value: 25 } };
 * hasNestedValue(data, 'temperature.value'); // true
 * hasNestedValue(data, 'temperature.unit'); // false
 * ```
 */
export function hasNestedValue(obj: any, path: string): boolean {
  return getNestedValue(obj, path) !== undefined;
}

