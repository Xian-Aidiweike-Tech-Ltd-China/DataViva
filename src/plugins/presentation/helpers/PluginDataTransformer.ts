/**
 * Plugin Data Transformer
 * 
 * Transforms UnifiedDataSet to plugin-specific format based on dataFormat and dataMapping
 * configuration from the dashboard JSON schema. This allows plugins to receive data
 * already in the format they need, without manual field mapping.
 * 
 * This abstracts data transformation logic from plugins, following the principle
 * that common concerns should be handled by the platform, not individual plugins.
 */

import type { UnifiedDataSet } from '@/types/data-protocol';
import { DataExtractor } from './DataExtractor';
import { getNestedValue } from './DataAccessUtils';

export interface PluginDataFormatConfig {
  /**
   * Field mappings for extracting data
   */
  nameField?: string;
  valueField?: string;
  subtitleField?: string;
  iconField?: string;
  descriptionField?: string;
  xField?: string;
  yField?: string;
  seriesField?: string;
  timeField?: string;
  categoryField?: string;
  coordinateFields?: string[];
}

export interface PluginDataMappingConfig {
  /**
   * Custom field mappings with transformations
   */
  sourceField: string;
  targetField: string;
  transformation?: {
    type: 'direct' | 'scale' | 'format' | 'filter' | 'aggregate' | 'custom';
    config?: any;
  };
}

/**
 * Transform UnifiedDataSet to plugin-specific format
 * 
 * Applies dataFormat and dataMapping configurations to transform raw UnifiedDataSet
 * into the format expected by the plugin. This eliminates the need for plugins
 * to manually map fields.
 * 
 * @param unifiedData - Raw UnifiedDataSet from data source
 * @param config - Plugin configuration containing dataFormat and/or dataMapping
 * @returns Transformed data in plugin-specific format
 * 
 * @example
 * ```typescript
 * // Dashboard JSON config:
 * // {
 * //   "config": {
 * //     "dataFormat": {
 * //       "valueField": "temperature.value",
 * //       "nameField": "temperature.title"
 * //     }
 * //   }
 * // }
 * 
 * const transformed = transformDataForPlugin(unifiedData, config);
 * // transformed = { value: 25, name: "Temperature" }
 * ```
 */
export function transformDataForPlugin(
  unifiedData: UnifiedDataSet | any,
  config?: {
    dataFormat?: PluginDataFormatConfig;
    dataMapping?: PluginDataMappingConfig[];
  }
): any {
  if (!unifiedData) {
    console.warn('[PluginDataTransformer] ⚠️ No unifiedData provided');
    return {};
  }

  console.log('[PluginDataTransformer] 🔄 Starting transformation', {
    hasUnifiedData: !!unifiedData,
    unifiedDataType: typeof unifiedData,
    isUnifiedDataSet: unifiedData && typeof unifiedData === 'object' && 'data' in unifiedData && 'schema' in unifiedData,
    unifiedDataKeys: unifiedData && typeof unifiedData === 'object' ? Object.keys(unifiedData) : [],
    hasDataFormat: !!config?.dataFormat,
    dataFormat: config?.dataFormat
  });

  // First, extract data from UnifiedDataSet format
  let extractedData = DataExtractor.extract(unifiedData);
  
  console.log('[PluginDataTransformer] 📤 After extraction', {
    extractedDataType: typeof extractedData,
    isArray: Array.isArray(extractedData),
    isObject: extractedData && typeof extractedData === 'object' && !Array.isArray(extractedData),
    extractedDataKeys: extractedData && typeof extractedData === 'object' && !Array.isArray(extractedData) ? Object.keys(extractedData) : [],
    arrayLength: Array.isArray(extractedData) ? extractedData.length : 'N/A'
  });

  // Handle case where API response is wrapped in {data: [...]} structure
  // This happens when API returns {data: [{metric: '温度', value: '25°C'}, ...]}
  // and DataTransformer preserves it as an object with 'data' property
  if (extractedData && typeof extractedData === 'object' && !Array.isArray(extractedData) && 'data' in extractedData && Array.isArray(extractedData.data)) {
    extractedData = extractedData.data;
  }

  // Check if data is already in nested object format (like {temperature: {value: '27°C'}, noise: {...}})
  // This is the format the cards expect, so we should use it directly
  const isNestedObjectFormat = extractedData && typeof extractedData === 'object' && !Array.isArray(extractedData) &&
    Object.keys(extractedData).some(key => {
      const nested = (extractedData as any)[key];
      return typeof nested === 'object' && nested !== null && ('value' in nested || 'title' in nested);
    });

  if (isNestedObjectFormat) {
    // Data is in nested format like {temperature: {value: "27°C", ...}, noise: {...}}
    // We still need to apply dataFormat to extract specific fields (e.g., temperature.value -> value)
    // This will be handled below
  } else if (Array.isArray(extractedData) && extractedData.length > 0) {
    // Handle array data: if extracted data is an array, convert it to object structure
    // This handles cases where API returns array like [{metric: '温度', value: '25°C'}, ...]
    // and card expects object like {temperature: {value: '25°C', title: '温度'}, ...}
    extractedData = convertArrayToObject(extractedData);
  }

  // Always apply dataFormat if configured - this extracts fields from nested objects
  // For nested format like {temperature: {value: "27°C"}}, dataFormat extracts temperature.value -> result.value
  if (config?.dataFormat) {
    const result = applyDataFormat(extractedData, config.dataFormat);
    // If result is empty but extractedData has content, there's a mismatch - return original data
    if (Object.keys(result).length === 0 && extractedData && typeof extractedData === 'object' && Object.keys(extractedData).length > 0) {
      console.warn('[PluginDataTransformer] ⚠️ dataFormat extraction returned empty result, but extractedData has keys. Returning original data.', {
        extractedDataKeys: Object.keys(extractedData),
        dataFormat: config.dataFormat,
        extractedDataSample: Object.keys(extractedData).slice(0, 3).reduce((acc, key) => ({ ...acc, [key]: (extractedData as any)[key] }), {})
      });
      return extractedData;
    }
    return result;
  }

  // Handle dataMapping (custom field mappings with transformations)
  if (config?.dataMapping && Array.isArray(config.dataMapping) && config.dataMapping.length > 0) {
    const result = applyDataMapping(extractedData, config.dataMapping);
    return result;
  }

  // If no transformation config, return extracted data as-is
  return extractedData;
}

/**
 * Convert array of metric objects to nested object structure
 * 
 * Converts: [{metric: '温度', value: '25°C'}, {metric: '湿度', value: '65%'}]
 * To: {temperature: {value: '25°C', title: '温度'}, humidity: {value: '65%', title: '湿度'}}
 * 
 * This handles the case where the API returns an array but cards expect nested objects.
 */
function convertArrayToObject(dataArray: any[]): any {
  const result: any = {};
  
  // Map of Chinese metric names to English keys
  const metricKeyMap: Record<string, string> = {
    '温度': 'temperature',
    '湿度': 'humidity',
    '压力': 'pressure',
    '噪音': 'noise',
    '粉尘': 'dust',
    '空气质量': 'airQuality',
    'airQuality': 'airQuality',
    'temperature': 'temperature',
    'humidity': 'humidity',
    'pressure': 'pressure',
    'noise': 'noise',
    'dust': 'dust'
  };

  for (const item of dataArray) {
    if (!item || typeof item !== 'object') continue;

    // Try to find metric name from common field names
    const metricName = item.metric || item.name || item.label || item.title || item.key;
    if (!metricName) continue;

    // Convert metric name to key (handle both Chinese and English)
    const key = metricKeyMap[metricName] || metricName.toLowerCase().replace(/\s+/g, '');
    
    // Extract value - handle different formats
    let value = item.value;
    if (value === undefined) {
      value = item.data || item.count || item.amount || '';
    }
    
    // Extract title - prefer explicit title, fall back to metric name
    const title = item.title || item.name || item.label || metricName;
    
    // Extract subtitle - try various fields
    const subtitle = item.subtitle || item.description || item.unit || item.status || '';
    
    // Extract icon
    const icon = item.icon || item.symbol || item.emoji || '';
    
    // Build the nested object structure
    result[key] = {
      value: value,
      title: title,
      subtitle: subtitle,
      icon: icon,
      // Preserve original item for backward compatibility
      ...item
    };
  }

  return result;
}

/**
 * Apply dataFormat configuration to extract and map fields
 */
function applyDataFormat(
  data: any,
  dataFormat: PluginDataFormatConfig
): any {
  const result: any = {};

  // Map each field using getNestedValue for nested paths
  if (dataFormat.nameField) {
    const nameValue = getNestedValue(data, dataFormat.nameField);
    result.name = nameValue;
    result.title = result.name; // Alias for compatibility
    if (nameValue === undefined) {
      console.warn('[PluginDataTransformer] ⚠️ nameField not found', {
        path: dataFormat.nameField,
        dataKeys: data && typeof data === 'object' ? Object.keys(data) : []
      });
    }
  }

  if (dataFormat.valueField) {
    const valueValue = getNestedValue(data, dataFormat.valueField);
    result.value = valueValue;
    if (valueValue === undefined) {
      console.warn('[PluginDataTransformer] ⚠️ valueField not found', {
        path: dataFormat.valueField,
        dataKeys: data && typeof data === 'object' ? Object.keys(data) : [],
        dataSample: data && typeof data === 'object' ? Object.keys(data).slice(0, 3).reduce((acc, key) => ({ ...acc, [key]: (data as any)[key] }), {}) : data
      });
    }
  }

  if (dataFormat.subtitleField) {
    result.subtitle = getNestedValue(data, dataFormat.subtitleField);
  }

  if (dataFormat.iconField) {
    result.icon = getNestedValue(data, dataFormat.iconField);
  }

  if (dataFormat.descriptionField) {
    result.description = getNestedValue(data, dataFormat.descriptionField);
  }

  if (dataFormat.xField) {
    result.x = getNestedValue(data, dataFormat.xField);
    result.xAxis = result.x; // Alias for compatibility
  }

  if (dataFormat.yField) {
    result.y = getNestedValue(data, dataFormat.yField);
    result.yAxis = result.y; // Alias for compatibility
  }

  if (dataFormat.seriesField) {
    result.series = getNestedValue(data, dataFormat.seriesField);
  }

  if (dataFormat.timeField) {
    result.time = getNestedValue(data, dataFormat.timeField);
    result.timestamp = result.time; // Alias for compatibility
  }

  if (dataFormat.categoryField) {
    result.category = getNestedValue(data, dataFormat.categoryField);
  }

  if (dataFormat.coordinateFields && Array.isArray(dataFormat.coordinateFields)) {
    result.coordinates = dataFormat.coordinateFields.map(field => getNestedValue(data, field));
  }

  // If no fields were mapped, return original data
  if (Object.keys(result).length === 0) {
    return data;
  }

  // Return the transformed result - this is what the plugin should use
  // The result contains the extracted fields at the top level (value, name, title, etc.)
  // This allows the plugin to access them directly without nested paths
  return result;
}

/**
 * Apply dataMapping configuration with transformations
 */
function applyDataMapping(
  data: any,
  dataMapping: PluginDataMappingConfig[]
): any {
  const result: any = {};

  for (const mapping of dataMapping) {
    const sourceValue = getNestedValue(data, mapping.sourceField);
    
    if (sourceValue === undefined) {
      continue; // Skip if source field doesn't exist
    }

    let transformedValue = sourceValue;

    // Apply transformation if specified
    if (mapping.transformation) {
      transformedValue = applyTransformation(
        sourceValue,
        mapping.transformation.type,
        mapping.transformation.config
      );
    }

    // Set the target field (support nested paths)
    setNestedValue(result, mapping.targetField, transformedValue);
  }

  // Preserve original data for unmapped fields
  return {
    ...data,
    ...result
  };
}

/**
 * Apply transformation to a value
 */
function applyTransformation(
  value: any,
  type: string,
  config?: any
): any {
  switch (type) {
    case 'direct':
      return value;

    case 'scale':
      if (typeof value === 'number' && config?.factor) {
        return value * config.factor;
      }
      return value;

    case 'format':
      if (config?.format) {
        // Apply formatting (e.g., date formatting, number formatting)
        if (config.format === 'date' && config.dateFormat) {
          // Date formatting would go here
          return value;
        }
        if (config.format === 'number' && config.numberFormat) {
          // Number formatting would go here
          return value;
        }
      }
      return value;

    case 'filter':
      // Filtering logic would go here
      return value;

    case 'aggregate':
      // Aggregation logic would go here
      return value;

    case 'custom':
      // Custom transformation would use config.function or similar
      return value;

    default:
      return value;
  }
}

/**
 * Set a nested value in an object using dot notation
 */
function setNestedValue(obj: any, path: string, value: any): any {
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

