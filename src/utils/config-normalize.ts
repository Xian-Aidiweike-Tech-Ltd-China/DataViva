import { deepClone, deepMergeConfigObjects, type PlainObject } from './config-defaults';

type Path = string;

type MergeMode = 'replace' | 'deep';

type Mapping = {
  from: Path;
  to: Path;
  mode?: MergeMode;
};

type NormalizeOptions = {
  bidirectional?: boolean;
  onlyIfMissing?: boolean;
};

function isPlainObject(value: any): value is PlainObject {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function getAtPath(obj: any, path: string): any {
  if (!obj) return undefined;
  if (!path) return obj;
  const parts = path.split('.');
  let cur = obj;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}

function hasAtPath(obj: any, path: string): boolean {
  return getAtPath(obj, path) !== undefined;
}

function setAtPath(obj: any, path: string, value: any): void {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!isPlainObject(cur[key])) {
      cur[key] = {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

function applyMapping(
  target: any,
  mapping: Mapping,
  opts: Required<Pick<NormalizeOptions, 'onlyIfMissing'>>
): void {
  const fromValue = getAtPath(target, mapping.from);
  if (fromValue === undefined) return;

  if (opts.onlyIfMissing && hasAtPath(target, mapping.to)) {
    return;
  }

  if (mapping.mode === 'deep') {
    const existing = getAtPath(target, mapping.to);
    if (isPlainObject(existing) && isPlainObject(fromValue)) {
      setAtPath(target, mapping.to, deepMergeConfigObjects(existing, fromValue));
      return;
    }
  }

  setAtPath(target, mapping.to, deepClone(fromValue));
}

export function createConfigNormalizer<T extends PlainObject>(
  mappings: Mapping[],
  options?: NormalizeOptions
): (config?: Partial<T>) => Partial<T> {
  const bidirectional = options?.bidirectional ?? false;
  const onlyIfMissing = options?.onlyIfMissing ?? true;

  const normalizedMappings: Mapping[] = mappings.map((m) => ({
    ...m,
    mode: m.mode ?? 'replace'
  }));

  const reverseMappings: Mapping[] = bidirectional
    ? normalizedMappings.map((m) => ({ from: m.to, to: m.from, mode: m.mode }))
    : [];

  const allMappings = [...normalizedMappings, ...reverseMappings];

  return (config?: Partial<T>) => {
    if (!config || typeof config !== 'object') return (config || {}) as Partial<T>;

    const result = deepClone(config as any) as any;

    for (const m of allMappings) {
      applyMapping(result, m, { onlyIfMissing });
    }

    return result as Partial<T>;
  };
}
