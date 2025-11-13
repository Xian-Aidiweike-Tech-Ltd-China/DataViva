/**
 * Config Manager
 * 
 * Handles configuration merging, style preservation, and data source defaults.
 * This abstracts away all config-related boilerplate from plugin developers.
 */

export class ConfigManager {
  /**
   * Merge plugin config with data source defaults
   * Data source dataMapping acts as defaults that can be overridden by plugin config
   */
  static mergeWithDataSourceDefaults(pluginConfig: any): any {
    const merged = { ...pluginConfig };
    
    // Check if config has dataSource information
    const dataSourceConfig = pluginConfig.dataSource || pluginConfig.dataSourceConfig;
    
    if (dataSourceConfig && typeof dataSourceConfig === 'object') {
      const dataSourceMapping = dataSourceConfig.dataMapping;
      
      // Merge dataFormat from data source as defaults
      if (dataSourceMapping && !merged.dataFormat) {
        merged.dataFormat = {
          xField: dataSourceMapping.xField,
          yField: dataSourceMapping.yField,
          nameField: dataSourceMapping.nameField,
          valueField: dataSourceMapping.valueField,
        };
      }
      
      // If plugin config has partial dataFormat, merge with data source defaults
      // Plugin config takes priority, but data source fills in missing fields
      if (dataSourceMapping && merged.dataFormat) {
        merged.dataFormat = {
          ...merged.dataFormat,
          xField: merged.dataFormat.xField || dataSourceMapping.xField,
          yField: merged.dataFormat.yField || dataSourceMapping.yField,
          nameField: merged.dataFormat.nameField || dataSourceMapping.nameField,
          valueField: merged.dataFormat.valueField || dataSourceMapping.valueField,
        };
      }
      
      // Also preserve other fields from data source mapping
      if (dataSourceMapping) {
        Object.keys(dataSourceMapping).forEach(key => {
          if (key !== 'xField' && key !== 'yField' && key !== 'nameField' && key !== 'valueField') {
            if (!merged.dataFormat) {
              merged.dataFormat = {};
            }
            if (!(key in merged.dataFormat)) {
              merged.dataFormat[key] = dataSourceMapping[key];
            }
          }
        });
      }
    }
    
    return merged;
  }

  /**
   * Deep merge style objects, preserving existing styles
   * Only updates properties that are explicitly provided
   */
  static mergeStyles(existingStyles: Record<string, any>, newStyles: Record<string, any>): Record<string, any> {
    if (!newStyles || Object.keys(newStyles).length === 0) {
      return existingStyles || {};
    }
    
    if (!existingStyles || Object.keys(existingStyles).length === 0) {
      return { ...newStyles };
    }
    
    // Deep merge: preserve existing, add/update from new
    return {
      ...existingStyles,
      ...newStyles
    };
  }

  /**
   * Merge config with style preservation
   * Ensures style objects are deeply merged, not replaced
   */
  static mergeConfigWithStylePreservation(
    baseConfig: any,
    newConfig: any,
    styleKeys: string[] = ['cardStyle', 'titleStyle', 'subtitleStyle', 'valueStyle', 'iconStyle', 'descriptionStyle', 'containerStyle', 'buttonStyle']
  ): any {
    const merged = { ...baseConfig, ...newConfig };
    
    // Deep merge style objects
    styleKeys.forEach(key => {
      if (newConfig[key] || baseConfig[key]) {
        merged[key] = this.mergeStyles(baseConfig[key] || {}, newConfig[key] || {});
      }
    });
    
    return merged;
  }

  /**
   * Check if config update should preserve existing config
   * Returns true if config is empty/undefined (data-only update)
   */
  static shouldPreserveConfig(config?: any): boolean {
    return !config || Object.keys(config).length === 0;
  }
}

