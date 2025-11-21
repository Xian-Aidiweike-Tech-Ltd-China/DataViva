/**
 * Default Table Plugin configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.table)
 * 3. Default values (lowest priority, this file)
 */

import type { TablePluginConfig } from '@/plugins/presentation/table-plugin/src/types';

/**
 * Default Table Plugin configuration
 * 
 * This provides base configuration values for all Table plugin properties and styles.
 * These defaults are merged with theme styles and dashboard JSON configuration.
 */
export const tableDefaults: Partial<TablePluginConfig> = {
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
  
  // Styles configuration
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
  events: {},
  
  // Additional styling properties
  headerStyle: {},
  rowStyle: {},
  cardStyle: {},
  contentStyle: {},
  cellStyle: {},
  hoverRowStyle: {},
  backgroundColor: undefined,
  stripedBackgroundColor: undefined,
  hoverBackgroundColor: undefined,
  scrollbarTrackColor: undefined,
  scrollbarThumbColor: undefined,
  scrollbarThumbHoverColor: undefined,
  
  // Data change animation
  dataChangeAnimation: {
    enabled: false
  }
};

