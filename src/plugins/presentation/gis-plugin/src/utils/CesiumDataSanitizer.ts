/**
 * Utility to sanitize data before passing to Cesium to prevent DataCloneError
 * 
 * Cesium uses Web Workers which require data to be serializable (cloneable).
 * This utility removes non-serializable properties like functions, circular references,
 * and complex objects that can't be cloned.
 */

/**
 * Sanitize an object by removing non-serializable properties
 */
function sanitizeObject(obj: any, visited: WeakSet<any> = new WeakSet(), depth: number = 0): any {
  // Prevent infinite recursion
  if (depth > 50) {
    console.warn('[CesiumDataSanitizer] Maximum depth reached, truncating object');
    return null;
  }
  
  // Handle primitives
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'boolean' || typeof obj === 'number' || typeof obj === 'string') return obj;
  if (typeof obj === 'function') {
    console.warn('[CesiumDataSanitizer] Removing function property');
    return undefined; // Remove functions
  }
  if (typeof obj === 'symbol') {
    console.warn('[CesiumDataSanitizer] Removing symbol property');
    return undefined; // Remove symbols
  }
  
  // Handle Date
  if (obj instanceof Date) return new Date(obj.getTime());
  
  // Handle Array
  if (Array.isArray(obj)) {
    if (visited.has(obj)) {
      console.warn('[CesiumDataSanitizer] Removing circular reference in array');
      return []; // Replace circular reference with empty array
    }
    visited.add(obj);
    return obj.map(item => sanitizeObject(item, visited, depth + 1)).filter(item => item !== undefined);
  }
  
  // Handle objects
  if (typeof obj === 'object') {
    if (visited.has(obj)) {
      console.warn('[CesiumDataSanitizer] Removing circular reference in object');
      return {}; // Replace circular reference with empty object
    }
    visited.add(obj);
    
    // Handle Cesium types - these are usually safe
    const cesiumTypes = ['Cartesian3', 'Cartesian2', 'Color', 'Matrix4', 'Quaternion', 'Rectangle'];
    if (obj.constructor && cesiumTypes.includes(obj.constructor.name)) {
      return obj; // Cesium types are safe
    }
    
    // Handle objects with toJSON method
    if (typeof obj.toJSON === 'function') {
      try {
        return sanitizeObject(obj.toJSON(), visited, depth + 1);
      } catch (e) {
        console.warn('[CesiumDataSanitizer] Error calling toJSON:', e);
        return {};
      }
    }
    
    // Sanitize plain objects
    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        // Skip non-serializable keys
        if (typeof key === 'symbol') continue;
        
        try {
          const value = sanitizeObject(obj[key], visited, depth + 1);
          if (value !== undefined) {
            sanitized[key] = value;
          }
        } catch (e) {
          console.warn(`[CesiumDataSanitizer] Error sanitizing property ${key}:`, e);
          // Skip this property
        }
      }
    }
    return sanitized;
  }
  
  return obj;
}

/**
 * Sanitize entity configuration to ensure it's serializable
 */
export function sanitizeEntityConfig(entityConfig: any): any {
  if (!entityConfig) return entityConfig;
  
  try {
    // Create a deep copy and sanitize
    const sanitized = sanitizeObject(entityConfig);
    
    // Ensure required properties are present and valid
    if (sanitized.position) {
      // Ensure position is a plain object with numeric values
      if (typeof sanitized.position === 'object' && sanitized.position.constructor === Object) {
        sanitized.position = {
          longitude: typeof sanitized.position.longitude === 'number' ? sanitized.position.longitude : 0,
          latitude: typeof sanitized.position.latitude === 'number' ? sanitized.position.latitude : 0,
          height: typeof sanitized.position.height === 'number' ? sanitized.position.height : 0
        };
      }
    }
    
    // Sanitize positions array if present
    if (Array.isArray(sanitized.positions)) {
      sanitized.positions = sanitized.positions.map((pos: any) => {
        if (typeof pos === 'object' && pos !== null) {
          return {
            longitude: typeof pos.longitude === 'number' ? pos.longitude : 0,
            latitude: typeof pos.latitude === 'number' ? pos.latitude : 0,
            height: typeof pos.height === 'number' ? pos.height : 0
          };
        }
        return pos;
      }).filter((pos: any) => pos !== null && pos !== undefined);
    }
    
    // Remove any properties that might cause issues
    const unsafeKeys = ['_cesium', '_viewer', '_entity', '__proto__', 'constructor'];
    unsafeKeys.forEach(key => {
      if (key in sanitized) {
        delete sanitized[key];
      }
    });
    
    return sanitized;
  } catch (error) {
    console.error('[CesiumDataSanitizer] Error sanitizing entity config:', error);
    // Return a minimal safe config
    return {
      id: entityConfig.id || 'unknown',
      name: entityConfig.name || 'Entity'
    };
  }
}

/**
 * Sanitize an array of entity configurations
 */
export function sanitizeEntityArray(entities: any[]): any[] {
  if (!Array.isArray(entities)) {
    console.warn('[CesiumDataSanitizer] Expected array, got:', typeof entities);
    return [];
  }
  
  return entities.map((entity, index) => {
    try {
      return sanitizeEntityConfig(entity);
    } catch (error) {
      console.error(`[CesiumDataSanitizer] Error sanitizing entity at index ${index}:`, error);
      return null;
    }
  }).filter(entity => entity !== null);
}

/**
 * Sanitize data before passing to Cesium
 */
export function sanitizeCesiumData(data: any): any {
  if (!data) return data;
  
  try {
    // If it's an array, sanitize each item
    if (Array.isArray(data)) {
      return sanitizeEntityArray(data);
    }
    
    // If it has entities property, sanitize that
    if (data.entities && Array.isArray(data.entities)) {
      return {
        ...sanitizeObject(data),
        entities: sanitizeEntityArray(data.entities)
      };
    }
    
    // Otherwise, sanitize the whole object
    return sanitizeObject(data);
  } catch (error) {
    console.error('[CesiumDataSanitizer] Error sanitizing data:', error);
    return data; // Return original if sanitization fails
  }
}

