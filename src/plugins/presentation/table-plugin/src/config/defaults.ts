/**
 * Default Table Plugin configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.table)
 * 3. Default values (lowest priority, this file)
 */

import type { TablePluginConfig } from '../types';
import { createDefaultsGetter } from '@/utils/config-defaults';

/**
 * Default Table Plugin configuration
 * 
 * This provides base configuration values for all Table plugin properties and styles.
 * These defaults are merged with theme styles and dashboard JSON configuration.
 */
export const DEFAULT_TABLE_CONFIG: TablePluginConfig = {
  // Data and columns
  data: [],
  columns: [],
  
  // Pagination configuration
  pagination: {
    enabled: true,
    pageSize: 10,
    pageSizes: [10, 25, 50, 100],
    showSizePicker: true,
    showQuickJumper: false,
    showTotal: true
  },
  
  // Sorting configuration
  sorting: {
    enabled: true,
    multiple: false
  },
  
  // Filtering configuration
  filtering: {
    enabled: false,
    multiple: true,
    clearable: true
  },
  
  // Selection configuration
  selection: {
    enabled: false,
    multiple: true,
    type: 'checkbox' as const
  },

  // Styling defaults
  styles: {
    size: 'medium' as const,
    bordered: false,
    striped: false,
    hoverable: true,
    loading: false,
    compact: false
  },
  
  // Export configuration
  export: {
    enabled: false,
    formats: ['csv', 'excel'] as ('csv' | 'excel' | 'pdf' | 'json')[],
    filename: 'table-export'
  },
  
  // Events
  events: {}
};

 const _getDefaultTableConfig = createDefaultsGetter(DEFAULT_TABLE_CONFIG);

 export function getDefaultTableConfig(overrides?: Partial<TablePluginConfig>): TablePluginConfig {
   return _getDefaultTableConfig(overrides);
 }

 // Backward-compatible alias
 export const tableDefaults: Partial<TablePluginConfig> = DEFAULT_TABLE_CONFIG;

