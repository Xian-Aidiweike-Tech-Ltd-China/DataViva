/**
 * Table Plugin Utilities
 * 
 * This module contains utility functions for the table visualization plugin.
 * It provides helper functions for data processing, formatting, and table operations.
 */

/**
 * Format cell data based on column type
 */
export function formatCellData(value: any, columnType: string): string {
  if (value === null || value === undefined) {
    return '';
  }

  switch (columnType) {
    case 'number':
      return typeof value === 'number' ? value.toString() : '';
    case 'date':
      if (value instanceof Date) {
        return value.toLocaleDateString();
      }
      if (typeof value === 'string') {
        const date = new Date(value);
        return isNaN(date.getTime()) ? value : date.toLocaleDateString();
      }
      return value.toString();
    case 'boolean':
      return value ? 'Yes' : 'No';
    case 'text':
    default:
      return value.toString();
  }
}

/**
 * Sort data array based on column key and order
 */
export function sortData(data: any[], columnKey: string, order: 'ascend' | 'descend'): any[] {
  return [...data].sort((a, b) => {
    const aValue = a[columnKey];
    const bValue = b[columnKey];
    
    if (aValue === bValue) return 0;
    
    const comparison = aValue < bValue ? -1 : 1;
    return order === 'ascend' ? comparison : -comparison;
  });
}

/**
 * Filter data array based on column filters
 */
export function filterData(data: any[], filters: Record<string, any>): any[] {
  return data.filter(item => {
    return Object.entries(filters).every(([columnKey, filterValue]) => {
      if (filterValue === null || filterValue === undefined || filterValue === '') {
        return true;
      }

      // Naive UI can return an array of selected filter values when filterMultiple is enabled.
      // Treat empty array as no filter.
      if (Array.isArray(filterValue)) {
        if (filterValue.length === 0) return true;
        return filterValue.includes(item[columnKey]);
      }
      
      const cellValue = item[columnKey];
      if (typeof cellValue === 'string') {
        return cellValue.toLowerCase().includes(filterValue.toLowerCase());
      }
      
      return cellValue === filterValue;
    });
  });
}

/**
 * Paginate data array
 */
export function paginateData(data: any[], page: number, pageSize: number): { data: any[]; total: number; totalPages: number } {
  const total = data.length;
  const totalPages = Math.ceil(total / pageSize);
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  
  return {
    data: data.slice(startIndex, endIndex),
    total,
    totalPages
  };
}

/**
 * Export data to CSV format
 */
export function exportToCSV(data: any[], columns: any[], filename: string = 'table-export'): void {
  if (!data.length || !columns.length) return;
  
  const headers = columns.map(col => col.title || col.key).join(',');
  const rows = data.map(row => 
    columns.map(col => {
      const value = row[col.key];
      const formatted = formatCellData(value, col.type || 'text');
      // Escape commas and quotes in CSV
      return `"${formatted.replace(/"/g, '""')}"`;
    }).join(',')
  );
  
  const csvContent = [headers, ...rows].join('\n');
  downloadFile(csvContent, `${filename}.csv`, 'text/csv');
}

/**
 * Export data to JSON format
 */
export function exportToJSON(data: any[], filename: string = 'table-export'): void {
  const jsonContent = JSON.stringify(data, null, 2);
  downloadFile(jsonContent, `${filename}.json`, 'application/json');
}

/**
 * Download file helper
 */
function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}

/**
 * Validate table data
 */
export function validateTableData(data: any[]): { isValid: boolean; errors?: string[] } {
  const errors: string[] = [];
  
  if (!Array.isArray(data)) {
    errors.push('Data must be an array');
    return { isValid: false, errors };
  }
  
  if (data.length === 0) {
    return { isValid: true };
  }
  
  // Check if all items are objects
  const nonObjectItems = data.filter(item => typeof item !== 'object' || item === null);
  if (nonObjectItems.length > 0) {
    errors.push('All data items must be objects');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

/**
 * Get column width based on content
 */
export function calculateColumnWidth(column: any, data: any[]): number {
  if (column.width) {
    return column.width;
  }
  
  if (column.minWidth) {
    return column.minWidth;
  }
  
  // Calculate width based on content
  const titleLength = (column.title || column.key).length;
  const maxContentLength = Math.max(
    titleLength,
    ...data.slice(0, 10).map(row => {
      const value = row[column.key];
      return formatCellData(value, column.type || 'text').length;
    })
  );
  
  return Math.max(80, Math.min(300, maxContentLength * 8 + 20));
}

/**
 * Generate unique row keys
 */
export function generateRowKeys(data: any[], keyField?: string): any[] {
  return data.map((row, index) => ({
    ...row,
    _rowKey: keyField ? row[keyField] : `row-${index}`
  }));
}

/**
 * Get table statistics
 */
export function getTableStats(data: any[]): {
  totalRows: number;
  totalColumns: number;
  emptyCells: number;
  dataTypes: Record<string, string[]>;
} {
  const totalRows = data.length;
  const totalColumns = data.length > 0 ? Object.keys(data[0]).length : 0;
  
  let emptyCells = 0;
  const dataTypes: Record<string, string[]> = {};
  
  data.forEach(row => {
    Object.entries(row).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') {
        emptyCells++;
      }
      
      if (!dataTypes[key]) {
        dataTypes[key] = [];
      }
      
      const type = typeof value;
      if (!dataTypes[key].includes(type)) {
        dataTypes[key].push(type);
      }
    });
  });
  
  return {
    totalRows,
    totalColumns,
    emptyCells,
    dataTypes
  };
}

/**
 * Create default column configuration
 */
export function createDefaultColumn(key: string, title?: string): any {
  return {
    key,
    title: title || key,
    type: 'text',
    sortable: true,
    filterable: false,
    align: 'left',
    ellipsis: false,
    resizable: true
  };
}

/**
 * Merge column configurations
 */
export function mergeColumnConfigs(columns: any[]): any[] {
  return columns.map(column => ({
    ...createDefaultColumn(column.key, column.title),
    ...column
  }));
}

/**
 * Style extraction utilities for Vue components
 * These utilities abstract the pattern of extracting styles from config
 * that may be at top-level or nested in config.styles
 */

/**
 * Extract a style value from config, checking both top-level and nested styles
 * This abstracts the common pattern: config.property || config.styles?.property
 * 
 * @param config - The configuration object
 * @param property - The property name to extract
 * @param defaultValue - Optional default value if property is not found
 * @returns The extracted value or defaultValue
 */
export function extractStyleValue(config: any, property: string, defaultValue?: any): any {
  return config[property] ?? config.styles?.[property] ?? defaultValue;
}

/**
 * Extract a style object from config, checking both top-level and nested styles
 * This abstracts the common pattern: config.styleObject || config.styles?.styleObject || {}
 * 
 * @param config - The configuration object
 * @param property - The property name to extract (e.g., 'headerStyle', 'rowStyle')
 * @param defaultValue - Optional default object if property is not found (defaults to {})
 * @returns The extracted style object or defaultValue
 */
export function extractStyleObject(config: any, property: string, defaultValue: Record<string, any> = {}): Record<string, any> {
  return config[property] ?? config.styles?.[property] ?? defaultValue;
}

/**
 * Merge multiple style objects into a single style object
 * Useful for combining base styles with overrides
 * 
 * @param styles - Array of style objects to merge (later objects override earlier ones)
 * @returns Merged style object
 */
export function mergeStyleObjects(...styles: Array<Record<string, any> | undefined>): Record<string, any> {
  return Object.assign({}, ...styles.filter(Boolean));
}

