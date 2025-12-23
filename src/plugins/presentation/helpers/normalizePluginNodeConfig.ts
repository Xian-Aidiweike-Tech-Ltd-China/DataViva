export function normalizePluginNodeConfig(pluginNode: any, extra?: { dataSource?: any }): any {
  const node = pluginNode || {};
  const baseConfig = (node.config && typeof node.config === 'object') ? node.config : {};

  const normalized: any = {
    ...baseConfig
  };

  if (node.id !== undefined) {
    normalized.id = node.id;
  }

  // Preferred (new)
  if (node.fieldMapping !== undefined) {
    normalized.fieldMapping = node.fieldMapping;
  }

  // Backward compatible
  if (node.dataFormat !== undefined && normalized.fieldMapping === undefined) {
    normalized.fieldMapping = node.dataFormat;
  }

  // Preferred (new)
  if (node.transforms !== undefined) {
    normalized.transforms = node.transforms;
  }

  // Backward compatible
  if (node.dataMapping !== undefined && normalized.transforms === undefined) {
    normalized.transforms = node.dataMapping;
  }

  if (extra && 'dataSource' in extra) {
    normalized.dataSource = (extra as any).dataSource;
  } else if (node.dataSource !== undefined) {
    normalized.dataSource = node.dataSource;
  }

  return normalized;
}
