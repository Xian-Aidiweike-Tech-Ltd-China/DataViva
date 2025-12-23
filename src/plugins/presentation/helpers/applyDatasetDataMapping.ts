import type { UnifiedDataSet } from '@/types/data-protocol';
import type { PluginDataMappingConfig } from './PluginDataTransformer';
import { transformUnifiedDataSetAsync } from './PluginDataTransformer';

export function resolveDatasetDataMapping(config: any): PluginDataMappingConfig[] | undefined {
  if (!config) return undefined;

  // Preferred (new): transforms
  if (Array.isArray(config.transforms)) {
    return config.transforms;
  }

  // Backward compatible: plugin node top-level dataMapping
  if (Array.isArray(config.dataMapping)) {
    return config.dataMapping;
  }

  // Compatibility: some plugins put mapping under config.transforms / config.dataMapping
  if (config.config && Array.isArray(config.config.transforms)) {
    return config.config.transforms;
  }
  if (config.config && Array.isArray(config.config.dataMapping)) {
    return config.config.dataMapping;
  }

  return undefined;
}

export async function applyDatasetDataMapping(
  data: UnifiedDataSet | any,
  dataMappingOrConfig?: PluginDataMappingConfig[] | any
): Promise<UnifiedDataSet | any> {
  if (!data) {
    return data;
  }

  const dataMapping = Array.isArray(dataMappingOrConfig)
    ? dataMappingOrConfig
    : resolveDatasetDataMapping(dataMappingOrConfig);

  if (!dataMapping || !Array.isArray(dataMapping) || dataMapping.length === 0) {
    return data;
  }

  try {
    return await transformUnifiedDataSetAsync(data, { dataMapping });
  } catch {
    return data;
  }
}
