<template>
  <div 
    class="table-container"
    :style="[containerStyle, customContainerStyle]"
  >
    <n-data-table
      :columns="processedColumns"
      :data="processedData"
      :pagination="paginationConfig"
      :bordered="styles.bordered"
      :striped="styles.striped"
      :size="styles.size"
      :loading="styles.loading"
      :max-height="styles.maxHeight"
      :height="styles.height"
      :row-key="rowKey"
      :scroll-x="scrollX"
      :scroll-y="scrollY"
      :row-class-name="getRowClassName"
      :row-props="getRowProps"
      :header-cell-style="getHeaderCellStyle"
      :class-name="tableClassName"
      :style="tableStyle"
      @update:sorter="handleSort"
      @update:filters="handleFilter"
      @update:page="handlePageChange"
      @update:page-size="handlePageSizeChange"
      @update:checked-row-keys="handleSelectionChange"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { NDataTable } from 'naive-ui';
import type { TableColumn, TablePluginConfig, TableEventData } from '../types';
import { formatCellData, sortData, filterData, paginateData } from '../utils';

interface Props {
  config: TablePluginConfig;
  data?: any[];
  onEvent?: (event: string, data: any) => void;
}

const props = withDefaults(defineProps<Props>(), {
  data: () => []
});

const emit = defineEmits<{
  (event: 'update:data', data: any[]): void;
  (event: 'update:config', config: TablePluginConfig): void;
  (event: 'table-event', eventData: TableEventData): void;
}>();

// Reactive state
const currentPage = ref(1);
const pageSize = ref(props.config.pagination?.pageSize || 10);
const sortOrder = ref<Array<{ columnKey: string; order: 'ascend' | 'descend' }>>([]);
const filters = ref<Record<string, any>>({});
const selectedRows = ref<any[]>([]);

// Computed properties
const processedColumns = computed(() => {
  return props.config.columns.map(column => {
    const processed: any = {
      ...column,
      render: column.render ? createRenderFunction(column) : undefined,
      sorter: column.sortable ? createSorterFunction(column) : undefined,
      filterOptions: column.filterable ? column.filterOptions : undefined
    };
    // Remove type if it conflicts with Naive UI's column types
    if (processed.type && !['selection', 'expand', 'index'].includes(processed.type)) {
      delete processed.type;
    }
    return processed;
  }) as any;
});

const processedData = computed(() => {
  let data = props.data.length > 0 ? props.data : props.config.data;
  
  // Apply filters
  if (Object.keys(filters.value).length > 0) {
    data = filterData(data, filters.value);
  }
  
  // Apply sorting
  if (sortOrder.value.length > 0) {
    data = sortData(data, sortOrder.value[0].columnKey, sortOrder.value[0].order);
  }
  
  return data;
});

// @ts-ignore - Computed value kept for potential future use
const paginatedData = computed(() => {
  if (!props.config.pagination?.enabled) {
    return processedData.value;
  }
  
  const result = paginateData(processedData.value, currentPage.value, pageSize.value);
  return result.data;
});

const paginationConfig = computed(() => {
  if (!props.config.pagination?.enabled) {
    return false;
  }
  
  return {
    page: currentPage.value,
    pageSize: pageSize.value,
    pageSizes: props.config.pagination?.pageSizes || [10, 25, 50, 100],
    showSizePicker: props.config.pagination?.showSizePicker !== false,
    showQuickJumper: props.config.pagination?.showQuickJumper || false,
    showTotal: props.config.pagination?.showTotal !== false,
    itemCount: processedData.value.length
  };
});

// Normalize styles - handle both top-level and nested styles properties
const styles = computed(() => {
  const config = props.config as any;
  const baseStyles = config.styles || {};
  
  // Map top-level properties to styles object for compatibility
  // This handles cases where config has striped: true at top level instead of styles.striped
  // Access all theme properties for reactivity
  const striped = baseStyles.striped !== undefined ? baseStyles.striped : config.striped;
  const bordered = baseStyles.bordered !== undefined ? baseStyles.bordered : config.bordered;
  const compact = baseStyles.compact !== undefined ? baseStyles.compact : config.compact;
  
  // Map compact to size for Naive UI (compact = small size)
  let size = baseStyles.size || config.size;
  if (!size && compact) {
    size = 'small';
  } else if (!size) {
    size = 'medium';
  }
  
  return {
    ...baseStyles,
    striped,
    bordered,
    compact,
    size,
    loading: baseStyles.loading !== undefined ? baseStyles.loading : config.loading,
    height: baseStyles.height || config.height,
    maxHeight: baseStyles.maxHeight || config.maxHeight
  };
});


// Custom container style with CSS variables - ONLY for things that cannot be done via Naive UI props
// This includes: scrollbar styling, sticky header positioning, hover states
const customContainerStyle = computed(() => {
  const style: Record<string, any> = {};
  const config = props.config as any;
  
  // Access all styling properties from both top-level and nested locations for reactivity
  const headerStyle = config.headerStyle || config.styles?.headerStyle || {};
  const hoverBgColor = config.hoverBackgroundColor || config.styles?.hoverBackgroundColor;
  const scrollbarTrackColor = config.scrollbarTrackColor || config.styles?.scrollbarTrackColor;
  const scrollbarThumbColor = config.scrollbarThumbColor || config.styles?.scrollbarThumbColor;
  const scrollbarThumbHoverColor = config.scrollbarThumbHoverColor || config.styles?.scrollbarThumbHoverColor;
  
  // Only set CSS variables for things that cannot be done via Naive UI props:
  // 1. Hover effects (cannot be set via row-props)
  if (hoverBgColor) {
    style['--hover-bg-color'] = hoverBgColor;
  }
  
  // 2. Scrollbar styling (cannot be set via Naive UI props)
  if (scrollbarTrackColor) {
    style['--scrollbar-track-color'] = scrollbarTrackColor;
  }
  if (scrollbarThumbColor) {
    style['--scrollbar-thumb-color'] = scrollbarThumbColor;
  }
  if (scrollbarThumbHoverColor) {
    style['--scrollbar-thumb-hover-color'] = scrollbarThumbHoverColor;
  }
  
  // 3. Header background for sticky positioning (needs to be in CSS for sticky to work)
  // This is a fallback - the actual header styles are applied via :header-cell-style prop
  // But we need this for sticky header background when scrolling
  if (headerStyle.backgroundColor) {
    style['--header-bg-color'] = headerStyle.backgroundColor;
  }
  
  return style;
});

const containerStyle = computed(() => {
  const style: Record<string, any> = {
    // Container should not scroll - only table body will scroll
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column'
  };
  
  if (props.config.styles?.height) {
    style.height = `${props.config.styles.height}px`;
  }
  
  if (props.config.styles?.maxHeight) {
    style.maxHeight = `${props.config.styles.maxHeight}px`;
  }
  
  return style;
});

// Get row class name for custom styling - computed property that returns a reactive function
// This ensures Vue tracks all config changes and re-renders when styles change
const getRowClassName = computed(() => {
  const config = props.config as any;
  // Access all reactive properties to ensure Vue tracks them
  const stripedBgColor = config.stripedBackgroundColor || config.styles?.stripedBackgroundColor;
  const striped = styles.value.striped;
  
  // Return a function that Naive UI will call
  return (_row: any, index: number): string => {
    const classes: string[] = [];
    
    // Apply striped styling - always check for reactivity
    if (stripedBgColor && striped && index % 2 === 1) {
      classes.push('custom-striped-row');
    }
    
    return classes.length > 0 ? classes.join(' ') : '';
  };
});

// Get row props using Naive UI's native row-props prop - computed property that returns a reactive function
// This ensures Vue tracks all config changes and re-renders when styles change
const getRowProps = computed(() => {
  const config = props.config as any;
  // Access all reactive properties to ensure Vue tracks them
  const rowStyle = config.rowStyle || config.styles?.rowStyle || {};
  const hoverBgColor = config.hoverBackgroundColor || config.styles?.hoverBackgroundColor;
  const stripedBgColor = config.stripedBackgroundColor || config.styles?.stripedBackgroundColor;
  const striped = styles.value.striped;
  
  // Return a function that Naive UI will call
  return (_row: any, index: number) => {
    const style: Record<string, any> = {};
    
    // Apply row style properties using Naive UI's native prop
    if (rowStyle.color) {
      style.color = rowStyle.color;
    }
    if (rowStyle.fontSize) {
      style.fontSize = rowStyle.fontSize;
    }
    if (rowStyle.backgroundColor) {
      style.backgroundColor = rowStyle.backgroundColor;
    }
    
    // Apply striped background if configured
    if (stripedBgColor && striped && index % 2 === 1) {
      style.backgroundColor = stripedBgColor;
    }
    
    // Apply hover background via CSS variable (will be handled by :deep for hover state)
    if (hoverBgColor) {
      style['--hover-bg-color'] = hoverBgColor;
    }
    
    // DEBUG: Log when function is called and what styles are applied
    if (Object.keys(style).length > 0) {
      console.log(`[DataTable.vue] 🎨 getRowProps called for row ${index}:`, style);
    }
    
    return {
      style: Object.keys(style).length > 0 ? style : undefined
    };
  };
});

// Get header cell style using Naive UI's native header-cell-style prop - computed property that returns a reactive function
// This ensures Vue tracks all config changes and re-renders when styles change
// Naive UI expects: (column: TableColumn, index: number) => CSSProperties | string | undefined
// This applies styles from theme.json commonStyles.table.headerStyle and plugin config headerStyle
const getHeaderCellStyle = computed(() => {
  const config = props.config as any;
  // Access all reactive properties to ensure Vue tracks them
  // Priority: plugin config headerStyle > config.styles.headerStyle > theme headerStyle
  const headerStyle = config.headerStyle || config.styles?.headerStyle || {};
  
  // DEBUG: Log header style being used
  console.log(`[DataTable.vue] 🎨 getHeaderCellStyle computed - headerStyle:`, headerStyle);
  
  // Return a function that Naive UI will call for each header cell
  return (_column: any, _index: number) => {
    const style: Record<string, any> = {};
    
    // Apply ALL header style properties from theme.json and plugin config
    // These are applied as inline styles via Naive UI's :header-cell-style prop
    // This ensures they take precedence over CSS deep selectors
    // All properties from theme.commonStyles.table.headerStyle are applied here
    
    // Background properties (background takes precedence over backgroundColor for gradients)
    if (headerStyle.background) {
      style.background = headerStyle.background;
    } else if (headerStyle.backgroundColor) {
      style.backgroundColor = headerStyle.backgroundColor;
    }
    
    // Text properties
    if (headerStyle.color) {
      style.color = headerStyle.color;
    }
    if (headerStyle.fontSize) {
      style.fontSize = headerStyle.fontSize;
    }
    if (headerStyle.fontWeight !== undefined) {
      style.fontWeight = headerStyle.fontWeight;
    }
    if (headerStyle.textAlign) {
      style.textAlign = headerStyle.textAlign;
    }
    if (headerStyle.letterSpacing) {
      style.letterSpacing = headerStyle.letterSpacing;
    }
    if (headerStyle.textShadow) {
      style.textShadow = headerStyle.textShadow;
    }
    
    // Spacing properties
    if (headerStyle.padding) {
      style.padding = headerStyle.padding;
    }
    
    // Border properties
    if (headerStyle.borderBottom) {
      style.borderBottom = headerStyle.borderBottom;
    }
    if (headerStyle.borderImage) {
      style.borderImage = headerStyle.borderImage;
    }
    if (headerStyle.borderRadius) {
      style.borderRadius = headerStyle.borderRadius;
    }
    
    // DEBUG: Log when function is called and what styles are applied
    if (Object.keys(style).length > 0) {
      console.log(`[DataTable.vue] 🎨 getHeaderCellStyle called for column ${_index}:`, {
        columnKey: _column?.key,
        style: style
      });
    }
    
    return Object.keys(style).length > 0 ? style : undefined;
  };
});

// Table class name - computed for reactivity
const tableClassName = computed(() => {
  const classes: string[] = [];
  const config = props.config as any;
  // Access backgroundColor from both top-level and nested locations
  const backgroundColor = config.backgroundColor || config.styles?.backgroundColor;
  
  if (backgroundColor) {
    classes.push('has-custom-bg');
  }
  
  return classes.length > 0 ? classes.join(' ') : undefined;
});

// Table style - computed for reactivity (for table container background)
const tableStyle = computed(() => {
  const style: Record<string, any> = {};
  const config = props.config as any;
  // Access backgroundColor from both top-level and nested locations
  const backgroundColor = config.backgroundColor || config.styles?.backgroundColor;
  
  if (backgroundColor) {
    style.backgroundColor = backgroundColor;
  }
  
  return Object.keys(style).length > 0 ? style : undefined;
});

const scrollX = computed(() => {
  return processedColumns.value.reduce((total: number, col: any) => total + (Number(col.width) || 100), 0);
});

// Calculate scroll height - always set when container has height constraint
// This ensures Naive UI enables sticky header functionality
const scrollY = computed(() => {
  const height = props.config.styles?.height || props.config.styles?.maxHeight;
  if (!height) {
    // If no explicit height, check if container has height from parent
    // For sticky header to work, we need scroll-y to be set
    // Return a reasonable default if container might have height
    return undefined;
  }
  
  // Estimate header height (typically ~40-50px) and pagination height (if enabled, ~50px)
  const headerHeight = 50;
  const paginationHeight = props.config.pagination?.enabled ? 50 : 0;
  const scrollHeight = height - headerHeight - paginationHeight;
  
  // Return scroll height, ensuring it's at least 100px
  // This enables sticky header in Naive UI
  return Math.max(scrollHeight, 100);
});

const rowKey = computed(() => {
  return (row: any) => row._rowKey || row.id || JSON.stringify(row);
});

// Methods
function createRenderFunction(column: TableColumn) {
  return (row: any) => {
    const value = row[column.key];
    return formatCellData(value, column.type || 'text');
  };
}

function createSorterFunction(column: TableColumn) {
  return (a: any, b: any) => {
    const aValue = a[column.key];
    const bValue = b[column.key];
    
    if (aValue === bValue) return 0;
    return aValue < bValue ? -1 : 1;
  };
}

function handleSort(sorterInfo: any) {
  if (sorterInfo) {
    sortOrder.value = [{
      columnKey: sorterInfo.columnKey,
      order: sorterInfo.order
    }];
  } else {
    sortOrder.value = [];
  }
  
  emitEvent('sort', {
    sortOrder: sortOrder.value
  });
}

function handleFilter(filterInfo: any) {
  filters.value = filterInfo;
  
  emitEvent('filter', {
    filters: filters.value
  });
}

function handlePageChange(page: number) {
  currentPage.value = page;
  
  emitEvent('page-change', {
    page: page,
    pageSize: pageSize.value
  });
}

function handlePageSizeChange(size: number) {
  pageSize.value = size;
  currentPage.value = 1; // Reset to first page
  
  emitEvent('page-size-change', {
    page: currentPage.value,
    pageSize: size
  });
}

function handleSelectionChange(keys: any[]) {
  selectedRows.value = processedData.value.filter(row => 
    keys.includes(rowKey.value(row))
  );
  
  emitEvent('selection-change', {
    selectedRows: selectedRows.value
  });
}

function emitEvent(event: string, data: any) {
  const eventData: TableEventData = {
    event,
    ...data
  };
  
  emit('table-event', eventData);
  
  if (props.onEvent) {
    props.onEvent(event, eventData);
  }
}

// Watch for config changes - ensure reactivity for all config properties
watch(() => props.config, (newConfig) => {
  if (newConfig.pagination?.pageSize !== pageSize.value) {
    pageSize.value = newConfig.pagination?.pageSize || 10;
  }
  // Access custom styling properties to ensure Vue tracks them for reactivity
  const config = newConfig as any;
  
  // DEBUG: Log config received by Vue component with expanded objects
  const headerStyle = config.headerStyle || {};
  const rowStyle = config.rowStyle || {};
  console.log(`[DataTable.vue] 📥 Config received:`, {
    striped: config.striped,
    compact: config.compact,
    backgroundColor: config.backgroundColor,
    hasHeaderStyle: !!config.headerStyle,
    headerStyle: {
      backgroundColor: headerStyle.backgroundColor,
      color: headerStyle.color,
      fontSize: headerStyle.fontSize,
      fontWeight: headerStyle.fontWeight,
      letterSpacing: headerStyle.letterSpacing,
      borderBottom: headerStyle.borderBottom
    },
    hasRowStyle: !!config.rowStyle,
    rowStyle: {
      color: rowStyle.color,
      fontSize: rowStyle.fontSize,
      backgroundColor: rowStyle.backgroundColor
    },
    hoverBackgroundColor: config.hoverBackgroundColor,
    stripedBackgroundColor: config.stripedBackgroundColor
  });
  
  // Access all style objects
  void config.headerStyle;
  void config.rowStyle;
  void config.styles;
  
  // Access all top-level style properties (from theme and plugin config)
  void config.striped;
  void config.bordered;
  void config.compact;
  void config.backgroundColor;
  void config.stripedBackgroundColor;
  void config.hoverBackgroundColor;
  void config.scrollbarTrackColor;
  void config.scrollbarThumbColor;
  void config.scrollbarThumbHoverColor;
  
  // Also access nested styles properties
  void config.styles?.striped;
  void config.styles?.bordered;
  void config.styles?.compact;
  void config.styles?.backgroundColor;
}, { deep: true, immediate: true });

// Watch for data changes - only reset pagination if data structure significantly changed
watch(() => props.data, (newData, oldData) => {
  // Only reset pagination if data structure significantly changed
  // (e.g., length changed dramatically, not just minor updates)
  const newLength = Array.isArray(newData) ? newData.length : 0;
  const oldLength = Array.isArray(oldData) ? oldData.length : 0;
  
  // Only reset to page 1 if:
  // 1. Data length changed significantly (more than 50% change), OR
  // 2. User is already on page 1, OR
  // 3. This is the first data load (oldLength is 0)
  if (oldLength === 0 || currentPage.value === 1) {
    // Always reset on first load or if already on page 1
    currentPage.value = 1;
  } else if (oldLength > 0 && Math.abs(newLength - oldLength) / oldLength > 0.5) {
    // Only reset if data length changed significantly
    currentPage.value = 1;
  }
  // Otherwise, keep current page to prevent jerky behavior
}, { deep: true });
</script>

<style scoped>
.table-container {
  width: 100%;
  height: 100%;
  /* Container should NOT scroll - only table body scrolls */
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.table-container :deep(.n-data-table) {
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  transition: opacity 0.2s ease-in-out;
}

/* Fixed header - sticky positioning */
/* Note: Background color is applied via :header-cell-style prop (inline styles) */
/* This CSS variable is only a fallback for sticky positioning */
.table-container :deep(.n-data-table .n-data-table-thead) {
  position: sticky;
  top: 0;
  z-index: 10;
  /* Fallback background - actual color comes from :header-cell-style prop */
  background-color: var(--header-bg-color, transparent);
}

/* Ensure header stays fixed when scrolling */
.table-container :deep(.n-data-table .n-data-table-base-table-header) {
  position: sticky;
  top: 0;
  z-index: 10;
  /* Fallback background - actual color comes from :header-cell-style prop */
  background-color: var(--header-bg-color, transparent);
}

.table-container :deep(.n-data-table .n-data-table-td) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 0.15s ease-in-out;
}

.table-container :deep(.n-data-table .n-data-table-th) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Smooth transitions for row updates */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr) {
  transition: opacity 0.15s ease-in-out, transform 0.15s ease-in-out;
}

/* Table wrapper - this is where scrolling happens (only tbody scrolls) */
.table-container :deep(.n-data-table-wrapper) {
  flex: 1;
  overflow: auto;
  min-height: 200px;
  /* Ensure scrollbar only appears in table body */
  display: flex;
  flex-direction: column;
}

/* Ensure table body is scrollable when scroll-y is set */
.table-container :deep(.n-data-table .n-data-table-base-table-body) {
  overflow-y: auto;
  overflow-x: auto;
}

/* Custom styling - ONLY for things that cannot be done via Naive UI props */
/* 1. Sticky header background - fallback only, actual styles come from :header-cell-style prop */
/* The :header-cell-style prop applies inline styles which take precedence */
.table-container :deep(.n-data-table .n-data-table-thead) {
  /* Fallback - actual background comes from inline styles via :header-cell-style */
  background-color: var(--header-bg-color, transparent);
}

.table-container :deep(.n-data-table .n-data-table-base-table-header) {
  /* Fallback - actual background comes from inline styles via :header-cell-style */
  background-color: var(--header-bg-color, transparent);
}

/* Ensure header cell inline styles from :header-cell-style prop are not overridden */
.table-container :deep(.n-data-table .n-data-table-th) {
  /* Don't override inline styles - they come from :header-cell-style prop */
  /* Only apply styles that cannot be set via props */
}

/* 2. Hover effects - cannot be set via row-props */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

/* Striped row styling - background color is set via row-props */

/* Custom scrollbar styling - applied to table wrapper (scrollable area) */
.table-container :deep(.n-data-table-wrapper)::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.table-container :deep(.n-data-table-wrapper)::-webkit-scrollbar-track {
  background: var(--scrollbar-track-color, rgba(255, 255, 255, 0.1));
  border-radius: 4px;
}

.table-container :deep(.n-data-table-wrapper)::-webkit-scrollbar-thumb {
  background: var(--scrollbar-thumb-color, rgba(255, 255, 255, 0.3));
  border-radius: 4px;
}

.table-container :deep(.n-data-table-wrapper)::-webkit-scrollbar-thumb:hover {
  background: var(--scrollbar-thumb-hover-color, rgba(255, 255, 255, 0.5));
}

/* Firefox scrollbar - applied to table wrapper */
.table-container :deep(.n-data-table-wrapper) {
  scrollbar-width: thin;
  scrollbar-color: var(--scrollbar-thumb-color, rgba(255, 255, 255, 0.3)) var(--scrollbar-track-color, rgba(255, 255, 255, 0.1));
}
</style>

