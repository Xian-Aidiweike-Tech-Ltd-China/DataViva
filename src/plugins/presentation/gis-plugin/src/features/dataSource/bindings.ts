import { TransformationRegistry } from '@/core/data/transformation-registry';

export function getValueByPath(obj: any, path: any): any {
  if (path === undefined || path === null) return undefined;
  if (typeof path !== 'string') return path;
  const trimmed = path.trim();
  if (!trimmed.startsWith('$.')) return undefined;
  const parts = trimmed.slice(2).split('.').filter(Boolean);
  let cur: any = obj;

  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    const match = /^(.+?)\[(\d+)\]$/.exec(part);
    if (match) {
      const key = match[1];
      const idx = Number(match[2]);
      cur = (cur as any)[key];
      if (!Array.isArray(cur) || idx < 0 || idx >= cur.length) return undefined;
      cur = cur[idx];
    } else {
      cur = (cur as any)[part];
    }
  }

  return cur;
}

export function setValueByPath(obj: any, path: string, value: any): void {
  const parts = path.split('.').filter(Boolean);
  if (parts.length === 0) return;
  let cur: any = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (cur[key] === undefined || cur[key] === null || typeof cur[key] !== 'object') {
      cur[key] = {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

export function runBindingTransform(id: string, value: any, config?: any): any {
  if (!id) return undefined;
  return TransformationRegistry.apply(id, value, config);
}

export function runTransformsPipeline(input: any, transforms: any[]): any {
  let cur = input;
  const pipeline = Array.isArray(transforms) ? transforms : [];
  for (const step of pipeline) {
    if (!step || typeof step !== 'object') continue;
    const type = (step as any).type;
    if (type === 'pick') {
      const from = (step as any).from;
      cur = getValueByPath(cur, from);
      continue;
    }

    if (type === 'custom') {
      const id = (step as any).id;
      const from = (step as any).from;
      const value = from ? getValueByPath(cur, from) : cur;
      cur = runBindingTransform(id, value, (step as any).config);
      continue;
    }
  }
  return cur;
}

export function applyMapToEntity(entityBase: any, mapToEntity: Record<string, any>, pipelineResult: any): any {
  const next = JSON.parse(JSON.stringify(entityBase));
  const mapper = mapToEntity && typeof mapToEntity === 'object' ? mapToEntity : {};
  for (const [targetPath, sourceSpec] of Object.entries(mapper)) {
    if (sourceSpec === '$') {
      setValueByPath(next, targetPath, pipelineResult);
      continue;
    }

    if (typeof sourceSpec === 'string') {
      if (sourceSpec === '$') {
        setValueByPath(next, targetPath, pipelineResult);
      } else if (sourceSpec.startsWith('$.')) {
        const v = getValueByPath(pipelineResult, sourceSpec);
        if (v !== undefined) setValueByPath(next, targetPath, v);
      } else {
        const v = (pipelineResult as any)?.[sourceSpec];
        if (v !== undefined) setValueByPath(next, targetPath, v);
      }
      continue;
    }

    if (sourceSpec && typeof sourceSpec === 'object') {
      const from = (sourceSpec as any).from;
      let v = from === '$' ? pipelineResult : getValueByPath(pipelineResult, from);
      if (v === undefined && 'default' in (sourceSpec as any)) v = (sourceSpec as any).default;
      if (v !== undefined) setValueByPath(next, targetPath, v);
    }
  }
  return next;
}

export function applyBindings(entityBase: any, bindings: Record<string, any>, data: any): any {
  const next = JSON.parse(JSON.stringify(entityBase));
  for (const [targetPath, specRaw] of Object.entries(bindings || {})) {
    const spec: any = typeof specRaw === 'string' ? { from: specRaw } : (specRaw || {});
    let value: any;

    if (spec.transform) {
      const t = typeof spec.transform === 'string' ? { id: spec.transform } : spec.transform;
      const input = t?.from ? getValueByPath(data, t.from) : (spec.from ? getValueByPath(data, spec.from) : data);
      value = runBindingTransform(t?.id, input, t?.config);
    } else if (spec.from) {
      value = getValueByPath(data, spec.from);
    }

    if (value === undefined && 'default' in spec) {
      value = spec.default;
    }
    if (value === undefined) continue;

    setValueByPath(next, targetPath, value);
  }
  return next;
}
