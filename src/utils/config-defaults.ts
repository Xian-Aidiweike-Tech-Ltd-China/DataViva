export type PlainObject = Record<string, any>;

function isPlainObject(value: any): value is PlainObject {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function deepClone<T>(value: T): T {
  if (value === null || value === undefined) return value;
  // structuredClone is available in modern runtimes but may not exist in all environments.
  // Use JSON clone as a safe baseline for plain config objects.
  try {
    // @ts-ignore
    if (typeof structuredClone === 'function') {
      // @ts-ignore
      return structuredClone(value);
    }
  } catch {
    // fall through
  }

  return JSON.parse(JSON.stringify(value)) as T;
}

export function deepMergeConfigObjects<T extends PlainObject, U extends PlainObject>(
  target: T,
  source: U
): T & U {
  if (!isPlainObject(target)) {
    return deepClone(source) as any;
  }
  if (!isPlainObject(source)) {
    return deepClone(target) as any;
  }

  const result: PlainObject = { ...target };

  Object.keys(source).forEach((key) => {
    const sourceValue = (source as any)[key];
    const targetValue = (target as any)[key];

    if (sourceValue === undefined) {
      return;
    }

    if (isPlainObject(sourceValue) && isPlainObject(targetValue)) {
      result[key] = deepMergeConfigObjects(targetValue, sourceValue);
      return;
    }

    // Arrays and primitives: source takes precedence.
    result[key] = deepClone(sourceValue);
  });

  return result as any;
}

export function mergeConfigs<T extends PlainObject>(...configs: Array<Partial<T> | undefined | null>): T {
  let merged: PlainObject = {};

  configs.forEach((config) => {
    if (!config) return;
    if (!isPlainObject(config)) return;
    merged = deepMergeConfigObjects(merged, config as PlainObject);
  });

  return merged as T;
}

export function createDefaultsGetter<T extends PlainObject>(defaults: T): (overrides?: Partial<T>) => T {
  return (overrides?: Partial<T>) => {
    if (!overrides) {
      return deepClone(defaults);
    }
    return mergeConfigs<T>(defaults, overrides);
  };
}
