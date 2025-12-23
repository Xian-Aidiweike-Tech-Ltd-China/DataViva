import { deepClone, mergeConfigs, type PlainObject } from './config-defaults';

type JsonSchema = {
  type?: string;
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  default?: any;
  [key: string]: any;
};

export function extractSchemaDefaults(schema: JsonSchema | undefined | null): any {
  if (!schema || typeof schema !== 'object') return undefined;

  if (Object.prototype.hasOwnProperty.call(schema, 'default')) {
    return deepClone((schema as any).default);
  }

  if (schema.type === 'object' && schema.properties && typeof schema.properties === 'object') {
    const out: Record<string, any> = {};

    Object.keys(schema.properties).forEach((key) => {
      const v = extractSchemaDefaults(schema.properties?.[key]);
      if (v !== undefined) {
        out[key] = v;
      }
    });

    return Object.keys(out).length > 0 ? out : undefined;
  }

  if (schema.type === 'array') {
    return undefined;
  }

  return undefined;
}

export function createSchemaDefaultsGetter<T extends PlainObject>(schema: JsonSchema) {
  const defaults = extractSchemaDefaults(schema) ?? ({} as PlainObject);

  return (overrides?: Partial<T>): T => {
    if (!overrides) {
      return deepClone(defaults) as T;
    }
    return mergeConfigs<T>(defaults as any, overrides as any);
  };
}
