<template>
  <div 
    ref="containerRef"
    class="table-container"
    :class="{ 
      'has-striped': hasCustomStyling && styles.striped,
      'has-custom-styles': hasCustomStyling,
      'has-custom-scrollbar': hasCustomScrollbar
    }"
    :style="[containerStyle, hasCustomStyling ? customContainerStyle : undefined]"
  >
    <n-data-table
      :key="tableRenderKey"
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
      :scroll-x="scrollX || undefined"
      :row-class-name="getRowClassName"
      :row-props="getRowProps"
      :class-name="tableClassName"
      :style="[hasCustomStyling ? tableStyle : undefined, getAnimationStyle]"
      @update:sorter="handleSort"
      @update:filters="handleFilter"
      @update:page="handlePageChange"
      @update:page-size="handlePageSizeChange"
      @update:checked-row-keys="handleSelectionChange"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue';
import { NDataTable } from 'naive-ui';
import type { TableColumn, TablePluginConfig, TableEventData } from '../types';
import { formatCellData, sortData, filterData, paginateData, extractStyleValue, extractStyleObject } from '../utils';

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
const containerRef = ref<HTMLElement | null>(null);
const containerHeight = ref<number | null>(null);
const headerHeight = ref<number | null>(null);
const paginationBarHeight = ref<number | null>(null);
const stableAutoMaxHeight = ref<number | null>(null);
const lastMeasuredContainerSize = ref<{ w: number; h: number } | null>(null);
const tableRenderKey = ref(0);

// Computed properties
const processedColumns = computed(() => {
  const configColumns = Array.isArray(props.config.columns) ? props.config.columns : [];
  const sourceColumns: any[] = configColumns.length > 0
    ? configColumns
    : (() => {
        const data = (props.data && props.data.length > 0) ? props.data : (props.config.data || []);
        const firstRow = Array.isArray(data) && data.length > 0 ? data[0] : undefined;
        if (!firstRow || typeof firstRow !== 'object' || Array.isArray(firstRow)) {
          return [];
        }
        return Object.keys(firstRow).map((key) => ({
          key,
          title: key,
          sortable: true,
          filterable: true
        }));
      })();

  return sourceColumns.map(column => {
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

const hasCustomStyling = computed(() => {
  const config = props.config as any;
  const baseStyles = config.styles || {};

  const hasAny = !!(
    config.headerStyle ||
    config.rowStyle ||
    config.backgroundColor ||
    config.stripedBackgroundColor ||
    config.hoverBackgroundColor ||
    config.scrollbarTrackColor ||
    config.scrollbarThumbColor ||
    config.scrollbarThumbHoverColor ||
    config.dataChangeAnimation ||
    baseStyles.backgroundColor ||
    baseStyles.maxHeight ||
    baseStyles.height ||
    baseStyles.stripedBackgroundColor ||
    baseStyles.hoverBackgroundColor ||
    baseStyles.scrollbarTrackColor ||
    baseStyles.scrollbarThumbColor ||
    baseStyles.scrollbarThumbHoverColor
  );

  return hasAny;
});

// Normalize styles - handle both top-level and nested styles properties
// Note: This computed is reactive to both props.config and containerHeight.value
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
  
  // Calculate maxHeight: use explicit value, or calculate from container height
  // Access containerHeight.value to make this computed reactive to container height changes
  let maxHeight = baseStyles.maxHeight || config.maxHeight;

  // Stable auto maxHeight when pagination is enabled.
  // The value is computed in updateHeights() using real DOM measurements.
  if (!maxHeight && stableAutoMaxHeight.value && stableAutoMaxHeight.value >= 50) {
    maxHeight = stableAutoMaxHeight.value;
  }
  
  const result = {
    ...baseStyles,
    // Ensure boolean values are explicitly boolean (not undefined)
    striped: striped === true,
    bordered: bordered === true,
    compact: compact === true,
    size,
    loading: baseStyles.loading !== undefined ? baseStyles.loading : (config.loading === true),
    height: baseStyles.height || config.height,
    maxHeight: maxHeight || undefined // Ensure undefined instead of null/0
  };
  
  // DEBUG: Log styles being applied
  
  return result;
});


// Check if custom scrollbar styles are explicitly set
const hasCustomScrollbar = computed(() => {
  if (!hasCustomStyling.value) return false;
  const config = props.config as any;
  const scrollbarTrackColor = extractStyleValue(config, 'scrollbarTrackColor');
  const scrollbarThumbColor = extractStyleValue(config, 'scrollbarThumbColor');
  const scrollbarThumbHoverColor = extractStyleValue(config, 'scrollbarThumbHoverColor');
  
  // Return true if at least one scrollbar style is explicitly set
  return !!(scrollbarTrackColor || scrollbarThumbColor || scrollbarThumbHoverColor);
});

// Custom container style with CSS variables - ONLY for things that cannot be done via Naive UI props
// This includes: scrollbar styling, sticky header positioning, hover states
const customContainerStyle = computed(() => {
  if (!hasCustomStyling.value) return undefined;
  const style: Record<string, any> = {};
  const config = props.config as any;
  
  // Extract styling properties using abstracted utilities (checks both top-level and nested styles)
  const headerStyle = extractStyleObject(config, 'headerStyle');
  const hoverBgColor = extractStyleValue(config, 'hoverBackgroundColor');
  const scrollbarTrackColor = extractStyleValue(config, 'scrollbarTrackColor');
  const scrollbarThumbColor = extractStyleValue(config, 'scrollbarThumbColor');
  const scrollbarThumbHoverColor = extractStyleValue(config, 'scrollbarThumbHoverColor');
  
  // Only set CSS variables for things that cannot be done via Naive UI props:
  // 1. Hover effects (cannot be set via row-props)
  if (hoverBgColor) {
    style['--hover-bg-color'] = hoverBgColor;
  }
  
  // 2. Scrollbar styling (only if explicitly set - otherwise use Naive UI default)
  if (hasCustomScrollbar.value) {
    if (scrollbarTrackColor) {
      style['--scrollbar-track-color'] = scrollbarTrackColor;
    }
    if (scrollbarThumbColor) {
      style['--scrollbar-thumb-color'] = scrollbarThumbColor;
    }
    if (scrollbarThumbHoverColor) {
      style['--scrollbar-thumb-hover-color'] = scrollbarThumbHoverColor;
    }
  }
  
  // 3. Header styles - apply all header style properties as CSS variables
  // Naive UI doesn't have a header-cell-style prop, so we use CSS variables
  // CSS variables are applied via :deep() selectors in the style section
  if (headerStyle.backgroundColor) {
    style['--header-bg-color'] = headerStyle.backgroundColor;
  }
  if (headerStyle.background) {
    style['--header-bg'] = headerStyle.background;
  }
  if (headerStyle.color) {
    style['--header-text-color'] = headerStyle.color;
  }
  if (headerStyle.fontSize) {
    style['--header-font-size'] = headerStyle.fontSize;
  }
  if (headerStyle.fontWeight !== undefined) {
    style['--header-font-weight'] = headerStyle.fontWeight;
  }
  if (headerStyle.padding) {
    style['--header-padding'] = headerStyle.padding;
  }
  if (headerStyle.textAlign) {
    style['--header-text-align'] = headerStyle.textAlign;
  }
  if (headerStyle.letterSpacing) {
    style['--header-letter-spacing'] = headerStyle.letterSpacing;
  }
  if (headerStyle.borderBottom) {
    style['--header-border-bottom'] = headerStyle.borderBottom;
  }
  if (headerStyle.borderImage) {
    style['--header-border-image'] = headerStyle.borderImage;
  }
  if (headerStyle.borderRadius) {
    style['--header-border-radius'] = headerStyle.borderRadius;
  }
  if (headerStyle.textShadow) {
    style['--header-text-shadow'] = headerStyle.textShadow;
  }
  
  // 4. Table background color
  const tableBgColor = extractStyleValue(config, 'backgroundColor');
  if (tableBgColor) {
    style['--table-bg-color'] = tableBgColor;
  }
  
  // 5. Row styles - apply as CSS variables for fallback (row-props should handle this, but CSS ensures it works)
  const rowStyle = extractStyleObject(config, 'rowStyle');
  if (rowStyle.color) {
    style['--row-text-color'] = rowStyle.color;
  }
  if (rowStyle.fontSize) {
    style['--row-font-size'] = rowStyle.fontSize;
  }
  if (rowStyle.backgroundColor) {
    style['--row-bg-color'] = rowStyle.backgroundColor;
  }
  
  // 6. Striped background color - apply as CSS variable for striped rows
  const stripedBgColor = extractStyleValue(config, 'stripedBackgroundColor');
  if (stripedBgColor) {
    style['--striped-bg-color'] = stripedBgColor;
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
  // Extract reactive properties using abstracted utilities
  const stripedBgColor = extractStyleValue(config, 'stripedBackgroundColor');
  const striped = styles.value.striped;
  
  // Return a function that Naive UI will call
  return (row: any, index: number): string => {
    const classes: string[] = [];
    
    // Apply striped styling - always check for reactivity
    if (stripedBgColor && striped && index % 2 === 1) {
      classes.push('custom-striped-row');
    }
    
    // Add animation classes
    if (animationConfig.value.enabled && animationConfig.value.type !== 'none' && isAnimating.value) {
      const rowKeyValue = rowKey.value(row);
      if (animatedRows.value.has(rowKeyValue)) {
        classes.push(`data-change-animation-${animationType.value}`);
        if (animationConfig.value.type === 'highlight') {
          classes.push('data-change-highlight');
        }
      }
    }
    
    return classes.length > 0 ? classes.join(' ') : '';
  };
});

// Get row props using Naive UI's native row-props prop - computed property that returns a reactive function
// This ensures Vue tracks all config changes and re-renders when styles change
const getRowProps = computed(() => {
  const config = props.config as any;
  // Extract reactive properties using abstracted utilities
  const rowStyle = extractStyleObject(config, 'rowStyle');
  const hoverBgColor = extractStyleValue(config, 'hoverBackgroundColor');
  const stripedBgColor = extractStyleValue(config, 'stripedBackgroundColor');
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
    
    // Apply striped background if configured (odd rows: index 1, 3, 5, etc.)
    // Note: Naive UI uses 0-based indexing, so index 1 is the second row (first odd row)
    if (stripedBgColor && striped && index % 2 === 1) {
      style.backgroundColor = stripedBgColor;
    }
    
    // Apply hover background via CSS variable (will be handled by :deep for hover state)
    if (hoverBgColor) {
      style['--hover-bg-color'] = hoverBgColor;
    }
    
    return {
      style: Object.keys(style).length > 0 ? style : undefined
    };
  };
});

// Note: Naive UI does not have a header-cell-style prop
// Header styles are applied via CSS variables in customContainerStyle and CSS :deep() selectors

// Table class name - computed for reactivity
const tableClassName = computed(() => {
  const classes: string[] = [];
  const config = props.config as any;
  // Extract backgroundColor using abstracted utility
  const backgroundColor = extractStyleValue(config, 'backgroundColor');
  
  if (backgroundColor) {
    classes.push('has-custom-bg');
  }
  
  return classes.length > 0 ? classes.join(' ') : undefined;
});

// Table style - computed for reactivity (for table container background)
const tableStyle = computed(() => {
  if (!hasCustomStyling.value) return undefined;
  const style: Record<string, any> = {};
  const config = props.config as any;
  // Extract styles using abstracted utilities
  const backgroundColor = extractStyleValue(config, 'backgroundColor');
  
  if (backgroundColor) {
    style.backgroundColor = backgroundColor;
  }
  
  // Override Naive UI's default CSS variables for background color
  // Naive UI sets --n-td-color to white (#fff) by default, we need to override it
  const rowStyle = extractStyleObject(config, 'rowStyle');
  const rowBgColor = rowStyle.backgroundColor || backgroundColor;
  
  // Override Naive UI's default td-color CSS variables with our background color
  if (rowBgColor) {
    if (rowBgColor === 'transparent' || rowBgColor === 'rgba(0, 0, 0, 0)') {
      style['--n-td-color'] = 'transparent';
      style['--n-td-color-modal'] = 'transparent';
      style['--n-td-color-popover'] = 'transparent';
    } else {
      // Set to the actual background color (e.g., "blue")
      style['--n-td-color'] = rowBgColor;
      style['--n-td-color-modal'] = rowBgColor;
      style['--n-td-color-popover'] = rowBgColor;
    }
  }
  
  return Object.keys(style).length > 0 ? style : undefined;
});

// Calculate scroll-x: When set, Naive UI enables horizontal scrolling for table body only
// According to Naive UI docs, scroll-x should be a number representing the scroll width
// When set, only the table body scrolls horizontally, header stays fixed
const scrollX = computed(() => {
  const totalWidth = processedColumns.value.reduce((total: number, col: any) => total + (Number(col.width) || 100), 0);
  // Return total width - Naive UI will make only the body scrollable horizontally
  // The wrapper and header will not scroll
  return totalWidth;
});

// Note: Naive UI DataTable does NOT have a scroll-y prop
// Vertical scrolling is controlled by the max-height prop
// When max-height is set, Naive UI automatically:
// 1. Makes header sticky/fixed
// 2. Makes only the table body scrollable (not the wrapper)
// 3. Handles all scrolling logic internally via n-scrollbar-container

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
  
  // Update container height when config changes
  nextTick(() => {
    if (containerRef.value) {
      containerHeight.value = containerRef.value.clientHeight;
    }
  });
}, { deep: true, immediate: true });

// Watch for data changes - only reset pagination if data structure significantly changed
// Data change animation configuration with defaults
const animationConfig = computed(() => {
  const config = props.config.dataChangeAnimation || {};
  return {
    enabled: config.enabled !== false, // Default: true
    type: config.type || 'pulse', // Default: pulse
    duration: config.duration || 500, // Default: 500ms
    easing: config.easing || 'ease-out', // Default: ease-out
    target: config.target || 'row', // Default: row
    highlightColor: config.highlightColor || 'rgba(59, 130, 246, 0.3)' // Default highlight color
  };
});

// Animation state
const isAnimating = ref(false);
const animationType = ref<string>('');
const animatedRows = ref<Set<string>>(new Set());

// Get animation style for table
const getAnimationStyle = computed(() => {
  if (!animationConfig.value.enabled || animationConfig.value.type === 'none' || !isAnimating.value) {
    return {};
  }
  
  const style: Record<string, string> = {};
  
  if (animationConfig.value.type === 'highlight') {
    // For highlight, we'll use CSS classes on rows
    style['--highlight-color'] = animationConfig.value.highlightColor;
  }
  
  return style;
});


// Trigger animation on data change
const triggerAnimation = (changedRowKeys: string[]) => {
  if (!animationConfig.value.enabled || animationConfig.value.type === 'none') {
    return;
  }
  
  animationType.value = animationConfig.value.type;
  isAnimating.value = true;
  
  // Track which rows to animate
  if (animationConfig.value.target === 'row' || animationConfig.value.target === 'all') {
    changedRowKeys.forEach(key => animatedRows.value.add(key));
  }
  
  // Reset animation after duration
  setTimeout(() => {
    isAnimating.value = false;
    animatedRows.value.clear();
    // Reset highlight background after animation
    if (animationConfig.value.type === 'highlight') {
      setTimeout(() => {
        animationType.value = '';
      }, 50);
    }
  }, animationConfig.value.duration);
};

// Track previous data to detect changes
const previousData = ref<any[]>([]);

watch(() => props.data, (newData, oldData) => {
  // Only reset pagination if data structure significantly changed
  // (e.g., length changed dramatically, not just minor updates)
  const newLength = Array.isArray(newData) ? newData.length : 0;
  const oldLength = Array.isArray(oldData) ? oldData.length : 0;
  
  // Detect changed rows for animation
  if (animationConfig.value.enabled && animationConfig.value.type !== 'none' && oldData && newData) {
    const changedRowKeys: string[] = [];
    
    // Compare data to find changed rows
    newData.forEach((newRow) => {
      const newRowKey = rowKey.value(newRow);
      const oldRow = oldData.find((r: any) => rowKey.value(r) === newRowKey);
      
      if (!oldRow || JSON.stringify(oldRow) !== JSON.stringify(newRow)) {
        changedRowKeys.push(newRowKey);
      }
    });
    
    // Also check for new rows
    newData.forEach((newRow) => {
      const newRowKey = rowKey.value(newRow);
      if (!oldData.find((r: any) => rowKey.value(r) === newRowKey)) {
        changedRowKeys.push(newRowKey);
      }
    });
    
    if (changedRowKeys.length > 0) {
      triggerAnimation(changedRowKeys);
    }
  }
  
  previousData.value = [...(newData || [])];
  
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

// Measure container height and header height on mount and when they change
onMounted(() => {
  let rerenderTimer: number | null = null;

  const updateHeights = () => {
    if (containerRef.value) {
      const w = containerRef.value.clientWidth;
      const h = containerRef.value.clientHeight;

      const prevSize = lastMeasuredContainerSize.value;
      const isContainerResize = !prevSize || prevSize.w !== w || prevSize.h !== h;
      lastMeasuredContainerSize.value = { w, h };

      if (isContainerResize) {
        if (rerenderTimer) {
          clearTimeout(rerenderTimer);
        }
        rerenderTimer = window.setTimeout(() => {
          tableRenderKey.value += 1;
        }, 0);
      }

      containerHeight.value = h;
      
      // Measure actual header height from the table
      nextTick(() => {
        const table = containerRef.value?.querySelector('table');
        if (table) {
          const thead = table.querySelector('thead');
          if (thead) {
            headerHeight.value = thead.offsetHeight;
          }
        }

        // Measure actual pagination bar height (can be 1 or 2 rows depending on width and options)
        if (props.config.pagination?.enabled) {
          const paginationEl =
            containerRef.value?.querySelector('.n-data-table__pagination') ||
            containerRef.value?.querySelector('.n-data-table-pagination') ||
            containerRef.value?.querySelector('.n-pagination');
          paginationBarHeight.value = paginationEl instanceof HTMLElement ? paginationEl.offsetHeight : 0;
        } else {
          paginationBarHeight.value = 0;
        }

        // Stable auto maxHeight computation (avoid feedback loop)
        // Only when user didn't explicitly set height/maxHeight.
        const cfg: any = props.config as any;
        const explicitMaxHeight = cfg?.styles?.maxHeight ?? cfg?.maxHeight;
        const explicitHeight = cfg?.styles?.height ?? cfg?.height;
        const shouldAuto = explicitMaxHeight == null && explicitHeight == null;

        if (!shouldAuto) {
          stableAutoMaxHeight.value = null;
          return;
        }

        const cH = containerRef.value?.clientHeight ?? 0;
        if (cH <= 0) {
          return;
        }

        const actualHeader = headerHeight.value || 0;
        const actualPagination = paginationBarHeight.value || 0;
        const candidate = Math.floor(cH - actualHeader - actualPagination);

        if (candidate >= 50) {
          const prev = stableAutoMaxHeight.value;
          // On real container resize, always accept the new value.
          // Otherwise, use threshold to avoid 1-2px jitter triggering continuous relayout.
          if (isContainerResize || prev == null || Math.abs(prev - candidate) >= 6) {
            stableAutoMaxHeight.value = candidate;
          }
        }
      });
    }
  };

  const scheduleStabilizedMeasurements = () => {
    updateHeights();
    nextTick(() => {
      updateHeights();
      requestAnimationFrame(() => {
        updateHeights();
        requestAnimationFrame(() => {
          updateHeights();
          tableRenderKey.value += 1;
        });
      });
    });
  };
  
  // Initial measurement
  scheduleStabilizedMeasurements();
  
  // Use ResizeObserver to track container size changes
  let resizeObserver: ResizeObserver | null = null;
  if (containerRef.value && window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      updateHeights();
    });
    resizeObserver.observe(containerRef.value);
  }
  
  // Cleanup on unmount
  return () => {
    if (resizeObserver) {
      resizeObserver.disconnect();
    }
    if (rerenderTimer) {
      clearTimeout(rerenderTimer);
      rerenderTimer = null;
    }
  };
});

watch(() => props.data, () => {
  nextTick(() => {
    requestAnimationFrame(() => {
      if (containerRef.value) {
        containerHeight.value = containerRef.value.clientHeight;
      }
      // Naive UI DataTable sometimes doesn't recompute scroll container correctly on data updates.
      // Force a rerender after the DOM has settled so the scrollbar can reach all rows.
      setTimeout(() => {
        tableRenderKey.value += 1;
      }, 0);
    });
  });
}, { deep: true });
</script>

<style scoped>
.table-container {
  width: 100%;
  height: 100%;
  min-height: 0; /* Allow flex child to shrink below content size */
  /* Container should NOT scroll - only table body scrolls */
  overflow: hidden;
  display: flex;
  flex-direction: column;
  /* Ensure container respects parent constraints */
  box-sizing: border-box;
}

.table-container :deep(.n-data-table) {
  width: 100%;
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.table-container.has-custom-styles :deep(.n-data-table) {
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  transition: opacity 0.2s ease-in-out;
}

/* Fixed header - sticky positioning */
/* Apply background to the entire header row, not individual cells */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-thead) {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--header-bg, var(--header-bg-color, transparent));
}

/* Apply background to header row */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-thead .n-data-table-tr) {
  background: var(--header-bg, var(--header-bg-color, transparent)) !important;
}

/* Ensure header stays fixed when scrolling */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-base-table-header) {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--header-bg, var(--header-bg-color, transparent));
}

/* Apply background to header row in base table structure */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-base-table-header .n-data-table-tr) {
  background: var(--header-bg, var(--header-bg-color, transparent)) !important;
}

.table-container.has-custom-styles :deep(.n-data-table .n-data-table-td) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 0.15s ease-in-out;
  /* Apply row styles from theme - these are set via row-props but CSS ensures they're applied */
  color: var(--row-text-color, inherit);
  font-size: var(--row-font-size, inherit);
  /* Use Naive UI's --n-td-color CSS variable (set via tableStyle) as base, fallback to --row-bg-color */
  background-color: var(--n-td-color, var(--row-bg-color, transparent)) !important;
}

.table-container.has-custom-styles :deep(.n-data-table .n-data-table-th) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Smooth transitions for row updates */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-tbody .n-data-table-tr) {
  transition: opacity 0.15s ease-in-out, transform 0.15s ease-in-out;
}

/* Table wrapper - Naive UI handles scrolling when scroll-x/scroll-y props are set */
/* Don't override Naive UI's scrolling behavior - let it handle body-only scrolling */
.table-container.has-custom-styles :deep(.n-data-table-wrapper) {
  flex: 1 1 0; /* Allow flex item to shrink below content size */
  min-height: 0 !important; /* Critical: allow flex item to shrink below content */
  min-width: 0 !important; /* Critical: allow flex item to shrink below content */
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  /* Remove overflow - Naive UI handles it when scroll-x/scroll-y props are set */
  overflow: visible !important;
}

.table-container :deep(.n-data-table-wrapper) {
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

/* Naive UI handles table sizing when scroll-x/scroll-y props are set */
/* The table body will be scrollable while header stays fixed */

/* Custom styling - ONLY for things that cannot be done via Naive UI props */
/* 1. Table background color - force transparency */
.table-container.has-custom-styles :deep(.n-data-table) {
  background-color: var(--table-bg-color, transparent) !important;
}

/* Ensure table body and wrapper are transparent */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-base-table-body) {
  background-color: transparent !important;
}

.table-container.has-custom-styles :deep(.n-data-table .n-data-table-tbody) {
  background-color: transparent !important;
}

/* Ensure non-striped rows use the base background color (odd rows in CSS, which are index 0, 2, 4, etc.) */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:nth-child(odd)) {
  background-color: var(--n-td-color, var(--row-bg-color, transparent)) !important;
}

.table-container.has-custom-styles :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:nth-child(odd) .n-data-table-td) {
  background-color: var(--n-td-color, var(--row-bg-color, transparent)) !important;
}

/* Apply all header styles via CSS variables (Naive UI doesn't have header-cell-style prop) */
/* Note: Background is applied to the header row, not individual cells */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-th) {
  /* Remove individual cell background - background is on the row */
  background: transparent !important;
  /* Text properties */
  color: var(--header-text-color, inherit);
  font-size: var(--header-font-size, inherit);
  font-weight: var(--header-font-weight, inherit);
  text-align: var(--header-text-align, inherit);
  letter-spacing: var(--header-letter-spacing, inherit);
  text-shadow: var(--header-text-shadow, none);
  /* Spacing */
  padding: var(--header-padding, inherit);
  /* Border properties - apply to row, not individual cells */
  border-bottom: none;
  border-image: none;
  border-radius: var(--header-border-radius, 0);
}

/* Apply border to the header row instead of individual cells */
.table-container :deep(.n-data-table .n-data-table-thead .n-data-table-tr) {
  border-bottom: var(--header-border-bottom, none);
  border-image: var(--header-border-image, none);
}

/* 2. Hover effects - cannot be set via row-props */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

/* 3. Striped row styling - apply via CSS for odd rows when striped is enabled */
/* Apply to rows with custom-striped-row class (from row-class-name) */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr.custom-striped-row) {
  background-color: var(--striped-bg-color, rgba(255, 255, 255, 0.05)) !important;
}

/* Apply striped background using nth-child for even rows (2nd, 4th, 6th = index 1, 3, 5) */
/* This ensures striped effect works even if row-props doesn't apply it */
/* Note: CSS nth-child is 1-indexed, so 2nd, 4th, 6th rows (index 1, 3, 5) are even */
/* Apply when striped-bg-color CSS variable is set (which means striped is enabled) */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:nth-child(even)) {
  /* Only apply if striped-bg-color is set (checked via CSS variable) */
  background-color: var(--striped-bg-color, transparent) !important;
}

/* Also apply to cells in striped rows for better coverage */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:nth-child(even) .n-data-table-td) {
  background-color: var(--striped-bg-color, transparent) !important;
}

/* Apply striped background when Naive UI's striped class is present */
.table-container :deep(.n-data-table--striped .n-data-table-tbody .n-data-table-tr:nth-child(odd)) {
  background-color: var(--striped-bg-color, rgba(255, 255, 255, 0.05)) !important;
}

/* Custom scrollbar styling - only applied when scrollbar styles are explicitly set */
/* When scrollbar styles are NOT set, Naive UI's default scrollbar will be shown */
/* When scrollbar styles ARE set, custom scrollbar is shown only on hover */

/* When custom scrollbar is active: Hide Naive UI's scrollbar rail and show native scrollbar */
.table-container.has-custom-scrollbar :deep(.n-data-table .n-scrollbar-rail) {
  display: none !important; /* Hide Naive UI's custom scrollbar component */
}

/* Custom scrollbar - Firefox */
/* Hide scrollbar by default, show on hover */
.table-container.has-custom-scrollbar :deep(.n-data-table .n-scrollbar-container) {
  scrollbar-width: none; /* Hide by default */
}

.table-container.has-custom-scrollbar:hover :deep(.n-data-table .n-scrollbar-container) {
  scrollbar-width: thin; /* Show on hover */
  scrollbar-color: var(--scrollbar-thumb-color, rgba(255, 255, 255, 0.4)) var(--scrollbar-track-color, rgba(255, 255, 255, 0.15));
}

/* Custom scrollbar - Webkit (Chrome, Safari, Edge) */
/* Override Naive UI's default scrollbar hiding to show custom scrollbar */
.table-container.has-custom-scrollbar :deep(.n-data-table .n-scrollbar-container)::-webkit-scrollbar {
  width: 10px;
  height: 10px;
  display: none; /* Hide by default */
}

/* Show scrollbar on container hover */
.table-container.has-custom-scrollbar:hover :deep(.n-data-table .n-scrollbar-container)::-webkit-scrollbar {
  display: block;
}

.table-container.has-custom-scrollbar :deep(.n-data-table .n-scrollbar-container)::-webkit-scrollbar-track {
  background: var(--scrollbar-track-color, rgba(255, 255, 255, 0.15));
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.table-container.has-custom-scrollbar :deep(.n-data-table .n-scrollbar-container)::-webkit-scrollbar-thumb {
  background: var(--scrollbar-thumb-color, rgba(255, 255, 255, 0.4));
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-height: 20px;
  min-width: 20px;
}

.table-container.has-custom-scrollbar :deep(.n-data-table .n-scrollbar-container)::-webkit-scrollbar-thumb:hover {
  background: var(--scrollbar-thumb-hover-color, rgba(255, 255, 255, 0.6));
  border-color: rgba(255, 255, 255, 0.2);
}

.table-container.has-custom-scrollbar :deep(.n-data-table .n-scrollbar-container)::-webkit-scrollbar-thumb:active {
  background: var(--scrollbar-thumb-hover-color, rgba(255, 255, 255, 0.7));
}

/* When custom scrollbar is NOT active: Ensure Naive UI's default scrollbar is shown */
/* Naive UI hides native scrollbar by default, so we just need to ensure its rail is visible */
.table-container:not(.has-custom-scrollbar) :deep(.n-data-table .n-scrollbar-rail) {
  display: block; /* Show Naive UI's default scrollbar */
}

/* Ensure native scrollbar stays hidden when using Naive UI's default scrollbar */
.table-container:not(.has-custom-scrollbar) :deep(.n-data-table .n-scrollbar-container) {
  scrollbar-width: none; /* Keep native scrollbar hidden */
}

.table-container:not(.has-custom-scrollbar) :deep(.n-data-table .n-scrollbar-container)::-webkit-scrollbar {
  display: none !important; /* Keep native scrollbar hidden */
}

/* Data change animations */
@keyframes data-change-pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.02);
  }
}

@keyframes data-change-fade {
  0% {
    opacity: 0.3;
  }
  100% {
    opacity: 1;
  }
}

@keyframes data-change-slide {
  0% {
    transform: translateX(-5px);
    opacity: 0.5;
  }
  100% {
    transform: translateX(0);
    opacity: 1;
  }
}

:deep(.data-change-animation-pulse) {
  animation: data-change-pulse 500ms ease-out;
}

:deep(.data-change-animation-fade) {
  animation: data-change-fade 500ms ease-out;
}

:deep(.data-change-animation-slide) {
  animation: data-change-slide 500ms ease-out;
}

:deep(.data-change-highlight) {
  background-color: var(--highlight-color, rgba(59, 130, 246, 0.3)) !important;
  transition: background-color 500ms ease-out;
}
</style>

