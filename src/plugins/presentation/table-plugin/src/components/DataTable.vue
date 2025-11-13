<template>
  <div class="table-container" :style="containerStyle">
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

const containerStyle = computed(() => {
  const style: Record<string, any> = {};
  
  if (props.config.styles?.height) {
    style.height = `${props.config.styles.height}px`;
  }
  
  if (props.config.styles?.maxHeight) {
    style.maxHeight = `${props.config.styles.maxHeight}px`;
  }
  
  return style;
});

const scrollX = computed(() => {
  return processedColumns.value.reduce((total: number, col: any) => total + (Number(col.width) || 100), 0);
});

const scrollY = computed(() => {
  return props.config.styles?.height || props.config.styles?.maxHeight;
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

// Watch for config changes
watch(() => props.config, (newConfig) => {
  if (newConfig.pagination?.pageSize !== pageSize.value) {
    pageSize.value = newConfig.pagination?.pageSize || 10;
  }
}, { deep: true });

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
  overflow: auto;
}

.table-container :deep(.n-data-table) {
  width: 100%;
  transition: opacity 0.2s ease-in-out;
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

/* Prevent layout shift during updates */
.table-container :deep(.n-data-table-wrapper) {
  min-height: 200px;
}
</style>

