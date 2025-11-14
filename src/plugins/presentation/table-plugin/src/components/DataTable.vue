<template>
  <div 
    class="table-container"
    :class="{
      'has-custom-bg': hasCustomBackground,
      'has-custom-row-bg': hasCustomRowBackground
    }"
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

const styles = computed(() => props.config.styles || {});

// Check if custom backgrounds are set - for conditional class application
const hasCustomBackground = computed(() => {
  const config = props.config as any;
  return !!config.backgroundColor;
});

const hasCustomRowBackground = computed(() => {
  const config = props.config as any;
  return !!(config.rowStyle && config.rowStyle.backgroundColor);
});

// Custom container style with CSS variables for custom styling - ALWAYS computed for reactivity
// Access all config properties to ensure Vue tracks them for reactivity
const customContainerStyle = computed(() => {
  const style: Record<string, any> = {};
  const config = props.config as any;
  
  // Access all styling properties to ensure Vue tracks them
  // Always set CSS variables (even with defaults) to ensure reactivity
  // This ensures Vue tracks changes to these properties
  const headerStyle = config.headerStyle || {};
  const rowStyle = config.rowStyle || {};
  
  // Table and container styling
  // Only set background color variables when explicitly provided to preserve Naive UI defaults
  if (config.backgroundColor) {
    style['--table-bg-color'] = config.backgroundColor;
    style['--table-body-bg-color'] = config.backgroundColor;
  } else {
    // Use 'unset' to reset the property and let Naive UI defaults show through
    style['--table-bg-color'] = 'unset';
    style['--table-body-bg-color'] = 'unset';
  }
  
  // Header styling
  style['--header-bg-color'] = headerStyle.backgroundColor || '#f5f5f5';
  style['--header-color'] = headerStyle.color || 'inherit';
  style['--header-font-size'] = headerStyle.fontSize || 'inherit';
  style['--header-font-weight'] = headerStyle.fontWeight || 'inherit';
  style['--header-padding'] = headerStyle.padding || '8px';
  
  // Row styling
  // Only set background color variable when explicitly provided to preserve Naive UI defaults
  if (rowStyle.backgroundColor) {
    style['--row-bg-color'] = rowStyle.backgroundColor;
  } else {
    // Use 'unset' to reset the property and let Naive UI defaults show through
    style['--row-bg-color'] = 'unset';
  }
  style['--row-color'] = rowStyle.color || 'inherit';
  style['--row-font-size'] = rowStyle.fontSize || 'inherit';
  
  // Table body cell styling (can be different from row styling)
  style['--cell-padding'] = rowStyle.padding || '8px';
  style['--cell-color'] = rowStyle.color || 'inherit';
  style['--cell-font-size'] = rowStyle.fontSize || 'inherit';
  
  // Striped and hover effects
  style['--striped-bg-color'] = config.stripedBackgroundColor || '#f9f9f9';
  style['--hover-bg-color'] = config.hoverBackgroundColor || 'rgba(0, 0, 0, 0.05)';
  
  // Scrollbar styling
  style['--scrollbar-track-color'] = config.scrollbarTrackColor || 'rgba(255, 255, 255, 0.1)';
  style['--scrollbar-thumb-color'] = config.scrollbarThumbColor || 'rgba(255, 255, 255, 0.3)';
  style['--scrollbar-thumb-hover-color'] = config.scrollbarThumbHoverColor || 'rgba(255, 255, 255, 0.5)';
  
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

// Get row class name for custom styling - always computed for reactivity
const getRowClassName = computed(() => {
  const config = props.config as any;
  
  return (_row: any, index: number) => {
    const classes: string[] = [];
    
    // Apply striped styling - always check for reactivity
    // Access config.stripedBackgroundColor and styles.value.striped to ensure Vue tracks them
    if (config.stripedBackgroundColor && styles.value.striped && index % 2 === 1) {
      classes.push('custom-striped-row');
    }
    
    return classes.length > 0 ? classes.join(' ') : '';
  };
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
  // Access custom styling properties to ensure Vue tracks them
  const config = newConfig as any;
  void config.headerStyle;
  void config.rowStyle;
  void config.backgroundColor;
  void config.stripedBackgroundColor;
  void config.hoverBackgroundColor;
  void config.scrollbarTrackColor;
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
.table-container :deep(.n-data-table .n-data-table-thead) {
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: var(--header-bg-color, #f5f5f5);
}

/* Ensure header stays fixed when scrolling */
.table-container :deep(.n-data-table .n-data-table-base-table-header) {
  position: sticky;
  top: 0;
  z-index: 10;
  background-color: var(--header-bg-color, #f5f5f5);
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
  /* Ensure header cells have background for sticky effect */
  background-color: var(--header-bg-color, #f5f5f5);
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

/* Custom styling support using CSS variables - ALWAYS applied for reactivity */
/* Only apply background-color when custom background is explicitly set */
.table-container.has-custom-bg {
  background-color: var(--table-bg-color);
}

.table-container.has-custom-bg :deep(.n-data-table) {
  background-color: var(--table-bg-color);
}

/* Custom header styling - ALWAYS applied */
.table-container :deep(.n-data-table .n-data-table-thead .n-data-table-th) {
  background-color: var(--header-bg-color, #f5f5f5) !important;
  color: var(--header-color, inherit);
  font-size: var(--header-font-size, inherit);
  font-weight: var(--header-font-weight, inherit);
  padding: var(--header-padding, 8px);
}

/* Table body styling - Only apply when custom background is set */
.table-container.has-custom-bg :deep(.n-data-table .n-data-table-tbody) {
  background-color: var(--table-body-bg-color);
}

/* Custom row styling - ALWAYS applied for color and font-size, but background only when set */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr) {
  color: var(--row-color, inherit);
  font-size: var(--row-font-size, inherit);
}

/* Row background color - only apply when custom row background is set */
.table-container.has-custom-row-bg :deep(.n-data-table .n-data-table-tbody .n-data-table-tr) {
  background-color: var(--row-bg-color);
}

/* Table body cell styling - ALWAYS applied and Vue reactive */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-td) {
  color: var(--cell-color, inherit);
  font-size: var(--cell-font-size, inherit);
  padding: var(--cell-padding, 8px);
}

/* Striped row styling */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr.custom-striped-row) {
  background-color: var(--striped-bg-color, #f9f9f9) !important;
}

/* Hover effect */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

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

