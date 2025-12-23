/**
 * Table Plugin Types
 * 
 * This module contains TypeScript type definitions for the table visualization plugin.
 */

/**
 * Table column configuration interface
 */
export interface TableColumn {
  key: string;
  title: string;
  type?: 'text' | 'number' | 'date' | 'boolean' | 'custom';
  sortable?: boolean;
  filterable?: boolean;
  width?: number | string;
  minWidth?: number | string;
  maxWidth?: number | string;
  align?: 'left' | 'center' | 'right';
  ellipsis?: boolean;
  resizable?: boolean;
  fixed?: 'left' | 'right';
  render?: string;
  formatter?: string;
  sorter?: string;
  filterOptions?: Array<{ label: string; value: string }>;
}

/**
 * Table pagination configuration interface
 */
export interface TablePagination {
  enabled: boolean;
  pageSize: number;
  pageSizes: number[];
  showSizePicker: boolean;
  showQuickJumper: boolean;
  showTotal: boolean;
}

/**
 * Pagination UI styling options (applied to Naive UI pagination area)
 */
export interface TablePaginationStyles {
  marginTop?: number | string;
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between';
  backgroundColor?: string;
  padding?: string;
  borderRadius?: string;
}

/**
 * Table sorting configuration interface
 */
export interface TableSorting {
  enabled: boolean;
  multiple: boolean;
  defaultSortOrder?: Array<{
    columnKey: string;
    order: 'ascend' | 'descend';
  }>;
}

/**
 * Table filtering configuration interface
 */
export interface TableFiltering {
  enabled: boolean;
  multiple: boolean;
  clearable: boolean;
}

/**
 * Table selection configuration interface
 */
export interface TableSelection {
  enabled: boolean;
  multiple: boolean;
  type: 'checkbox' | 'radio';
}

/**
 * Table styles configuration interface
 */
export interface TableStyles {
  size?: 'small' | 'medium' | 'large';
  bordered?: boolean;
  striped?: boolean;
  hoverable?: boolean;
  compact?: boolean;
  height?: number;
  maxHeight?: number;
  loading?: boolean;
}

/**
 * Table export configuration interface
 */
export interface TableExport {
  enabled: boolean;
  formats: Array<'csv' | 'excel' | 'pdf' | 'json'>;
  filename: string;
}

/**
 * Table plugin configuration interface
 */
export interface TablePluginConfig {
  data: any[];
  columns: TableColumn[];
  fieldMapping?: {
    rowsField?: string;
    valueField?: string;
    [key: string]: any;
  };
  dataFormat?: {
    rowsField?: string;
    valueField?: string;
    [key: string]: any;
  };
  pagination?: TablePagination;
  paginationStyles?: TablePaginationStyles;
  sorting?: TableSorting;
  filtering?: TableFiltering;
  selection?: TableSelection;
  styles?: TableStyles & {
    containerStyles?: Record<string, any>;
    cardStyles?: Record<string, any>;
    headerStyles?: Record<string, any>;
    rowStyles?: Record<string, any>;
    cellStyles?: Record<string, any>;
    contentStyles?: Record<string, any>;
    hoverRowStyles?: Record<string, any>;
  };
  export?: TableExport;
  events?: Record<string, string>;
  containerStyles?: Record<string, any>;
  // Additional styling properties aligned with Naive UI DataTable props
  headerStyle?: {
    color?: string;
    backgroundColor?: string;
    background?: string; // For gradients: "linear-gradient(...)"
    padding?: string;
    fontSize?: string;
    fontWeight?: string | number;
    textAlign?: 'left' | 'center' | 'right';
    letterSpacing?: string;
    borderBottom?: string;
    borderImage?: string;
    borderRadius?: string;
    textShadow?: string;
  };
  rowStyle?: {
    color?: string;
    backgroundColor?: string;
    fontSize?: string;
  };
  cardStyle?: {
    backgroundColor?: string;
    border?: string;
    borderRadius?: string;
    padding?: string;
    boxShadow?: string;
    overflow?: string;
  };
  contentStyle?: {
    backgroundColor?: string;
    color?: string;
    fontSize?: string;
    padding?: string;
  };
  cellStyle?: {
    padding?: string;
    fontSize?: string;
    color?: string;
  };
  hoverRowStyle?: {
    backgroundColor?: string;
  };
  backgroundColor?: string;
  stripedBackgroundColor?: string;
  hoverBackgroundColor?: string;
  scrollbarTrackColor?: string;
  scrollbarThumbColor?: string;
  scrollbarThumbHoverColor?: string;
  
  // Data change animation configuration
  dataChangeAnimation?: {
    enabled?: boolean;
    type?: 'fade' | 'slide' | 'pulse' | 'highlight' | 'none';
    duration?: number; // milliseconds
    easing?: 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out';
    target?: 'row' | 'cell' | 'all'; // 'row' animates entire rows, 'cell' animates individual cells, 'all' animates all changed elements
    highlightColor?: string; // Highlight color for highlight animation type
  };
}

/**
 * Table plugin state interface
 */
export interface TablePluginState {
  data: any[];
  columns: TableColumn[];
  filteredData: any[];
  sortedData: any[];
  paginatedData: any[];
  currentPage: number;
  pageSize: number;
  sortOrder: Array<{ columnKey: string; order: 'ascend' | 'descend' }>;
  filters: Record<string, any>;
  selectedRows: any[];
  isInitialized: boolean;
  isRendered: boolean;
  isLoading: boolean;
}

/**
 * Table event data interface
 */
export interface TableEventData {
  event: string;
  row?: any;
  column?: TableColumn;
  value?: any;
  selectedRows?: any[];
  page?: number;
  pageSize?: number;
  sortOrder?: Array<{ columnKey: string; order: 'ascend' | 'descend' }>;
  filters?: Record<string, any>;
}

/**
 * Table validation result interface
 */
export interface TableValidationResult {
  isValid: boolean;
  errors?: string[];
  warnings?: string[];
}

/**
 * Table statistics interface
 */
export interface TableStats {
  totalRows: number;
  totalColumns: number;
  emptyCells: number;
  dataTypes: Record<string, string[]>;
}

/**
 * Table pagination result interface
 */
export interface TablePaginationResult {
  data: any[];
  total: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

/**
 * Table sort order interface
 */
export interface TableSortOrder {
  columnKey: string;
  order: 'ascend' | 'descend';
}

/**
 * Table filter interface
 */
export interface TableFilter {
  columnKey: string;
  value: any;
  operator?: 'equals' | 'contains' | 'startsWith' | 'endsWith' | 'greaterThan' | 'lessThan';
}

/**
 * Table export options interface
 */
export interface TableExportOptions {
  format: 'csv' | 'excel' | 'pdf' | 'json';
  filename?: string;
  includeHeaders?: boolean;
  selectedRowsOnly?: boolean;
}
