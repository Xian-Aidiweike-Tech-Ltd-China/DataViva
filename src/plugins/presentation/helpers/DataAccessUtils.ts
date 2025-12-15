/**
 * Data Access Utilities
 * 
 * Common utilities for accessing data from objects, including nested property access.
 * These utilities abstract common data access patterns so plugin developers
 * don't need to implement them manually.
 */

/**
 * Get a nested value from an object using dot notation and array indices
 * 
 * Supports accessing nested properties like "temperature.value" or "user.profile.name",
 * as well as array indices like "materials[0].data" or "items[1].value".
 * This is commonly used when mapping data fields in plugin configurations.
 * 
 * @param obj - The object to extract from
 * @param path - Dot-separated path with optional array indices (e.g., "temperature.value", "materials[0].data", "user.profile.items[1].name")
 * @returns The value at the path, or undefined if not found
 * 
 * @example
 * ```typescript
 * const data = {
 *   temperature: { value: 25, unit: 'C' },
 *   user: { profile: { name: 'John' } },
 *   materials: [{ data: [1, 2, 3] }, { data: [4, 5, 6] }]
 * };
 * 
 * getNestedValue(data, 'temperature.value'); // 25
 * getNestedValue(data, 'user.profile.name'); // 'John'
 * getNestedValue(data, 'materials[0].data'); // [1, 2, 3]
 * getNestedValue(data, 'materials[1].data[0]'); // 4
 * getNestedValue(data, 'nonexistent.path'); // undefined
 * ```
 */
export function getNestedValue(obj: any, path: string): any {
  if (!obj || !path) return undefined;
  
  // Parse path to handle both dot notation and array indices
  // Split by '.' and '['/']', then filter out empty strings
  // Example: "materials[0].data" -> ["materials", "0", "data"]
  const keys: (string | number)[] = [];
  let currentKey = '';
  let inBrackets = false;
  
  for (let i = 0; i < path.length; i++) {
    const char = path[i];
    
    if (char === '[') {
      if (currentKey) {
        keys.push(currentKey);
        currentKey = '';
      }
      inBrackets = true;
    } else if (char === ']') {
      if (inBrackets && currentKey) {
        // Convert to number if it's a numeric index
        const index = /^\d+$/.test(currentKey) ? parseInt(currentKey, 10) : currentKey;
        keys.push(index);
        currentKey = '';
        inBrackets = false;
      }
    } else if (char === '.' && !inBrackets) {
      if (currentKey) {
        keys.push(currentKey);
        currentKey = '';
      }
    } else {
      currentKey += char;
    }
  }
  
  // Add the last key if any
  if (currentKey) {
    keys.push(currentKey);
  }
  
  // Traverse the object using the parsed keys
  return keys.reduce((current, key) => {
    if (current === null || current === undefined) return undefined;
    return current[key];
  }, obj);
}

/**
 * Set a nested value in an object using dot notation and array indices
 * 
 * Creates intermediate objects and arrays as needed to set nested properties.
 * Supports both object properties and array indices.
 * 
 * @param obj - The object to modify
 * @param path - Dot-separated path with optional array indices (e.g., "temperature.value", "materials[0].data")
 * @param value - The value to set
 * @returns The modified object
 * 
 * @example
 * ```typescript
 * const data = {};
 * setNestedValue(data, 'temperature.value', 25);
 * // data = { temperature: { value: 25 } }
 * 
 * setNestedValue(data, 'materials[0].data', [1, 2, 3]);
 * // data = { temperature: { value: 25 }, materials: [{ data: [1, 2, 3] }] }
 * ```
 */
export function setNestedValue(obj: any, path: string, value: any): any {
  if (!obj || !path) return obj;
  
  // Parse path similar to getNestedValue
  const keys: (string | number)[] = [];
  let currentKey = '';
  let inBrackets = false;
  
  for (let i = 0; i < path.length; i++) {
    const char = path[i];
    
    if (char === '[') {
      if (currentKey) {
        keys.push(currentKey);
        currentKey = '';
      }
      inBrackets = true;
    } else if (char === ']') {
      if (inBrackets && currentKey) {
        const index = /^\d+$/.test(currentKey) ? parseInt(currentKey, 10) : currentKey;
        keys.push(index);
        currentKey = '';
        inBrackets = false;
      }
    } else if (char === '.' && !inBrackets) {
      if (currentKey) {
        keys.push(currentKey);
        currentKey = '';
      }
    } else {
      currentKey += char;
    }
  }
  
  if (currentKey) {
    keys.push(currentKey);
  }
  
  if (keys.length === 0) return obj;
  
  const lastKey = keys.pop()!;
  
  // Traverse/create the path, creating objects or arrays as needed
  const target = keys.reduce((current, key) => {
    if (current[key] === undefined || current[key] === null) {
      // Determine if next key is a number (array index) or string (object property)
      const nextKeyIndex = keys.indexOf(key) + 1;
      const nextKey = nextKeyIndex < keys.length ? keys[nextKeyIndex] : lastKey;
      current[key] = typeof nextKey === 'number' ? [] : {};
    }
    return current[key];
  }, obj);
  
  target[lastKey] = value;
  return obj;
}

/**
 * Check if a nested path exists in an object
 * 
 * Supports both dot notation and array indices.
 * 
 * @param obj - The object to check
 * @param path - Dot-separated path with optional array indices
 * @returns True if the path exists and has a value
 * 
 * @example
 * ```typescript
 * const data = { 
 *   temperature: { value: 25 },
 *   materials: [{ data: [1, 2, 3] }]
 * };
 * hasNestedValue(data, 'temperature.value'); // true
 * hasNestedValue(data, 'temperature.unit'); // false
 * hasNestedValue(data, 'materials[0].data'); // true
 * hasNestedValue(data, 'materials[1].data'); // false
 * ```
 */
export function hasNestedValue(obj: any, path: string): boolean {
  return getNestedValue(obj, path) !== undefined;
}

