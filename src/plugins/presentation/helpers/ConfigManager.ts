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
   * 
   * CRITICAL: This method should NOT merge panel-specific properties (title, icon, subtitle, etc.)
   * These should only come from newConfig (instance config), never from baseConfig
   */
  static mergeConfigWithStylePreservation(
    baseConfig: any,
    newConfig: any,
    styleKeys: string[] = ['cardStyle', 'titleStyle', 'subtitleStyle', 'valueStyle', 'iconStyle', 'descriptionStyle', 'containerStyle', 'buttonStyle']
  ): any {
    // CRITICAL: Panel-specific properties should ONLY come from newConfig, never from baseConfig
    // These properties should not be merged - they should be explicitly set in instance config
    // NOTE: This list should match BasePresentationPlugin.PANEL_SPECIFIC_KEYS for consistency
    const panelSpecificKeys = ['title', 'showHeader', 'headerStyle', 'contentStyle', 'layout', 'children', 'background', 'cardStyle', 'icon', 'subtitle'];
    
    // Start with newConfig (instance config) - this takes precedence
    const merged = { ...newConfig };
    
    // Only merge non-panel-specific properties from baseConfig
    // Panel-specific properties should ONLY come from newConfig
    Object.keys(baseConfig).forEach(key => {
      if (!panelSpecificKeys.includes(key)) {
        // Only merge if not already in newConfig (newConfig takes precedence)
        if (merged[key] === undefined) {
          merged[key] = baseConfig[key];
        }
      }
    });
    
    // Deep merge style objects
    // NOTE: cardStyle is only panel-specific when used by panel plugin for child plugins
    // For card plugin itself, cardStyle should be deep-merged like other style properties
    styleKeys.forEach(key => {
      // For style keys, always deep merge (even if they're in panelSpecificKeys)
      // The panelSpecificKeys check above only prevents non-style properties from being merged
      // Style properties should always be deep-merged to preserve theme styles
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

