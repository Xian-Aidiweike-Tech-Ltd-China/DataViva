<template>
  <div 
    ref="containerRef"
    class="table-container"
    :class="{ 
      'has-striped': hasCustomStripedBg && styles.striped === true,
      'has-custom-header': hasCustomHeaderStyling,
      'has-custom-pagination': hasCustomPaginationStyling,
      'has-custom-styles': hasCustomStyling,
      'has-custom-scrollbar': hasCustomScrollbar
    }"
    :style="[containerCardStyle, containerStyle, hasCustomStyling ? customContainerStyle : undefined]"
  >
    <n-data-table
      :key="tableRenderKey"
      :columns="processedColumns"
      :data="processedData"
      :pagination="paginationConfig"
      :bordered="styles.bordered === true"
      :striped="styles.striped === true"
      :size="styles.size || undefined"
      :loading="styles.loading === true"
      :max-height="tableMaxHeight"
      :height="tableHeight"
      :row-key="rowKey"
      :scroll-x="scrollX || undefined"
      :row-class-name="getRowClassName"
      :row-props="getRowProps"
      :class-name="tableClassName"
      :style="[hasCustomStyling ? tableStyle : undefined, getAnimationStyle]"
      :checked-row-keys="checkedRowKeys"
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
const checkedRowKeys = ref<any[]>([]);
const selectedRows = ref<any[]>([]);
const containerRef = ref<HTMLElement | null>(null);
const containerHeight = ref<number | null>(null);
const containerWidth = ref<number | null>(null);
const headerHeight = ref<number | null>(null);
const paginationBarHeight = ref<number | null>(null);
const paginationTotalHeight = ref<number | null>(null);
const horizontalScrollbarHeight = ref<number | null>(null);
const stableAutoMaxHeight = ref<number | null>(null);
const lastMeasuredContainerSize = ref<{ w: number; h: number } | null>(null);
const tableRenderKey = ref(0);

const hasCustomStripedBg = computed(() => {
  const config = props.config as any;
  return !!extractStyleValue(config, 'stripedBackgroundColor');
});

const dataForFilterOptions = computed(() => {
  const d = (props.data && props.data.length > 0) ? props.data : (props.config.data || []);
  return Array.isArray(d) ? d : [];
});

watch(
  () => [props.config.filtering?.enabled === true, dataForFilterOptions.value.length] as const,
  ([enabled, len], [prevEnabled, prevLen]) => {
    if (enabled && (!prevEnabled || prevLen === 0) && len > 0) {
      // Force remount so Naive UI header picks up newly generated filterOptions
      tableRenderKey.value += 1;
    }
  }
);

// Computed properties
const processedColumns = computed(() => {
  const configColumns = Array.isArray(props.config.columns) ? props.config.columns : [];
  const filteringEnabled = props.config.filtering?.enabled === true;
  const filterMultiple = props.config.filtering?.multiple !== false;
  const selectionEnabled = props.config.selection?.enabled === true;
  const selectionType = props.config.selection?.type || 'checkbox';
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

  const rawData = dataForFilterOptions.value;

  const baseColumns = sourceColumns.map(column => {
    const processed: any = {
      ...column,
      render: column.render ? createRenderFunction(column) : undefined,
      sorter: column.sortable ? createSorterFunction(column) : undefined,
      filterOptions: undefined
    };

    if (filteringEnabled && column.filterable) {
      const explicitOptions = column.filterOptions;
      if (Array.isArray(explicitOptions) && explicitOptions.length > 0) {
        processed.filterOptions = explicitOptions;
      } else {
        // Auto-generate filter options from data for this column.
        // Naive UI expects: { label, value }
        const values = Array.isArray(rawData)
          ? Array.from(new Set(rawData.map((r: any) => r?.[column.key]).filter((v: any) => v !== undefined && v !== null)))
          : [];

        processed.filterOptions = values.map((v: any) => ({
          label: String(v),
          value: v
        }));
      }

      processed.filterMultiple = filterMultiple;

      // Naive UI expects a filter function to enable filtering UI interactions.
      // We do filtering ourselves in processedData based on update:filters, so this is a no-op.
      processed.filter = () => true;
    }

    // Remove type if it conflicts with Naive UI's column types
    if (processed.type && !['selection', 'expand', 'index'].includes(processed.type)) {
      delete processed.type;
    }
    return processed;
  });

  if (!selectionEnabled) {
    return baseColumns as any;
  }

  // Inject selection column as the first column for Naive UI
  const selectionColumn: any = {
    type: 'selection',
    multiple: selectionType !== 'radio'
  };

  return [selectionColumn, ...baseColumns] as any;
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

// Naive UI uses max-height to enable vertical scrolling (sticky header + scrollable body).
// If user only provides `height`, treat it as `max-height` so the table becomes scrollable.
const tableMaxHeight = computed(() => {
  const paginationEnabled = props.config.pagination?.enabled === true;
  const pH = paginationEnabled ? paginationReservedHeight.value : 0;

  const explicit = styles.value.maxHeight ?? styles.value.height;
  const cH = containerHeight.value;

  // Source of truth order:
  // 1) If we can measure real container height (after grid/layout constraints), use it.
  // 2) Otherwise fallback to explicit config (height/maxHeight).
  const base = (typeof cH === 'number' && cH > 0)
    ? (explicit != null ? Math.min(Number(explicit), cH) : cH)
    : (explicit != null ? Number(explicit) : undefined);

  if (base == null || Number.isNaN(base)) return undefined;
  return Math.max(50, base - pH);
});

const paginationFallbackHeight = computed(() => {
  // Naive UI pagination height fallback (px) when DOM measurement is unavailable or 0.
  // Values are chosen to match common Naive UI control heights.
  const size = styles.value.size;
  if (size === 'small') return 28;
  if (size === 'large') return 36;
  return 32;
});

const paginationReservedHeight = computed(() => {
  const measured = paginationTotalHeight.value ?? paginationBarHeight.value ?? 0;
  const gutter = 4;
  if (measured && measured > 0) return measured + gutter;

  // Fallback also includes a typical margin-top used to separate table and pagination.
  // If your theme changes this margin, the measured path will take precedence.
  const marginTopFallback = 8;
  return paginationFallbackHeight.value + marginTopFallback + gutter;
});

// Only pass `height` through when maxHeight is explicitly set.
// Otherwise, passing height may prevent Naive UI from enabling the desired scroll behavior.
const tableHeight = computed(() => {
  return styles.value.maxHeight ? styles.value.height : undefined;
});

const hasCustomStyling = computed(() => {
  const config = props.config as any;
  const baseStyles = config.styles || {};

  const hasAny = !!(
    config.cardStyle ||
    config.containerStyles ||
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

const hasCustomHeaderStyling = computed(() => {
  const config = props.config as any;
  const baseStyles = config.styles || {};

  const headerStyle = config.headerStyle || baseStyles.headerStyle;
  const headerBg = extractStyleValue(config, 'headerBackgroundColor');

  return !!(headerStyle || headerBg);
});

const hasCustomPaginationStyling = computed(() => {
  const config = props.config as any;
  const ps = config.paginationStyles;
  return !!(ps && (ps.marginTop != null || ps.justify || ps.backgroundColor || ps.padding || ps.borderRadius));
});

function toPx(value: any): any {
  return typeof value === 'number' ? `${value}px` : value;
}

function normalizeStyleObject(style: any): any {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return style;
  const pxKeys = new Set([
    'borderRadius',
    'borderWidth',
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
    'padding',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'margin',
    'marginTop',
    'marginRight',
    'marginBottom',
    'marginLeft',
    'width',
    'minWidth',
    'maxWidth',
    'height',
    'minHeight',
    'maxHeight',
    'fontSize',
    'lineHeight',
    'letterSpacing',
    'gap',
    'columnGap',
    'rowGap',
    'top',
    'right',
    'bottom',
    'left'
  ]);

  const out: Record<string, any> = { ...style };
  Object.keys(out).forEach((k) => {
    if (!pxKeys.has(k)) return;
    out[k] = toPx(out[k]);
  });
  return out;
}

function parsePx(value: any): number {
  if (value == null) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const n = Number.parseFloat(value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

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
  if (!size && compact === true) {
    size = 'small';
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
    // Keep booleans undefined unless explicitly set to true/false by config/theme
    striped: striped,
    bordered: bordered,
    compact: compact,
    size,
    loading: baseStyles.loading !== undefined ? baseStyles.loading : config.loading,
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

const containerCardStyle = computed(() => {
  const config = props.config as any;
  const base = (config.cardStyle && typeof config.cardStyle === 'object') ? config.cardStyle : {};
  const override = (config.containerStyles && typeof config.containerStyles === 'object') ? config.containerStyles : {};
  const merged = { ...base, ...override };
  return Object.keys(merged).length > 0 ? merged : undefined;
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
    // Naive UI DataTable hover variables (ensure hover works even when td background is overridden)
    style['--n-td-color-hover'] = hoverBgColor;
    style['--n-td-color-hover-modal'] = hoverBgColor;
    style['--n-td-color-hover-popover'] = hoverBgColor;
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
    style['--header-font-size'] = toPx(headerStyle.fontSize);
  }
  if (headerStyle.fontWeight !== undefined) {
    style['--header-font-weight'] = headerStyle.fontWeight;
  }
  if (headerStyle.padding) {
    style['--header-padding'] = toPx(headerStyle.padding);
  }
  if (headerStyle.textAlign) {
    style['--header-text-align'] = headerStyle.textAlign;
  }
  if (headerStyle.letterSpacing) {
    style['--header-letter-spacing'] = toPx(headerStyle.letterSpacing);
  }
  if (headerStyle.borderBottom) {
    style['--header-border-bottom'] = headerStyle.borderBottom;
  }
  if (headerStyle.borderImage) {
    style['--header-border-image'] = headerStyle.borderImage;
  }
  if (headerStyle.borderRadius) {
    style['--header-border-radius'] = toPx(headerStyle.borderRadius);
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
    style['--row-font-size'] = toPx(rowStyle.fontSize);
  }
  if ((rowStyle as any).lineHeight) {
    style['--row-line-height'] = toPx((rowStyle as any).lineHeight);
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

  const config = props.config as any;
  const ps = config.paginationStyles;
  if (ps) {
    if (ps.marginTop != null) {
      style['--pagination-margin-top'] = toPx(ps.marginTop);
    }
    if (ps.justify) style['--pagination-justify'] = ps.justify;
    if (ps.backgroundColor) style['--pagination-bg'] = ps.backgroundColor;
    if (ps.padding) style['--pagination-padding'] = toPx(ps.padding);
    if (ps.borderRadius) style['--pagination-radius'] = toPx(ps.borderRadius);
  }
  
  const h = props.config.styles?.height;
  if (typeof h === 'number') {
    style.height = toPx(h);
  }
  
  const mh = props.config.styles?.maxHeight;
  if (typeof mh === 'number') {
    style.maxHeight = toPx(mh);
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
    if (stripedBgColor && striped === true && index % 2 === 1) {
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
    const normalizedRowStyle = normalizeStyleObject(rowStyle);
    
    // Apply row style properties using Naive UI's native prop
    if (normalizedRowStyle.color) {
      style.color = normalizedRowStyle.color;
    }
    if (normalizedRowStyle.fontSize) {
      style.fontSize = normalizedRowStyle.fontSize;
    }
    if ((normalizedRowStyle as any).lineHeight) {
      style.lineHeight = (normalizedRowStyle as any).lineHeight;
    }
    if (normalizedRowStyle.backgroundColor) {
      style.backgroundColor = normalizedRowStyle.backgroundColor;
    }
    
    // Apply striped background if configured (odd rows: index 1, 3, 5, etc.)
    // Note: Naive UI uses 0-based indexing, so index 1 is the second row (first odd row)
    if (stripedBgColor && striped === true && index % 2 === 1) {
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
  checkedRowKeys.value = keys;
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
      containerWidth.value = w;
      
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
          const paginationWrapper =
            containerRef.value?.querySelector('.n-data-table__pagination') ||
            containerRef.value?.querySelector('.n-data-table-pagination');
          const paginationInner = containerRef.value?.querySelector('.n-pagination');

          const el = (paginationWrapper instanceof HTMLElement)
            ? paginationWrapper
            : (paginationInner instanceof HTMLElement ? paginationInner : null);

          paginationBarHeight.value = el ? el.offsetHeight : 0;

          if (el) {
            const cs = window.getComputedStyle(el);
            const mtOverride = (props.config as any)?.paginationStyles?.marginTop;
            const mt = mtOverride != null ? parsePx(mtOverride) : (Number.parseFloat(cs.marginTop || '0') || 0);
            paginationTotalHeight.value = el.offsetHeight + mt;
          } else {
            paginationTotalHeight.value = 0;
          }
        } else {
          paginationBarHeight.value = 0;
          paginationTotalHeight.value = 0;
        }

        // Measure horizontal scrollbar rail height (present when scroll-x causes overflow)
        // This helps reserve enough vertical space so the pagination won't overlap the bottom-right.
        const hRail =
          containerRef.value?.querySelector('.n-scrollbar-rail--horizontal') ||
          containerRef.value?.querySelector('.n-data-table-base-table .n-scrollbar-rail--horizontal');
        horizontalScrollbarHeight.value = hRail instanceof HTMLElement ? hRail.offsetHeight : 0;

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
        const actualHScrollbar = horizontalScrollbarHeight.value || 0;
        const candidate = Math.floor(cH - actualHeader - actualPagination - actualHScrollbar);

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

watch(() => paginationBarHeight.value, (next, prev) => {
  if (next != null && next > 0 && next !== prev) {
    nextTick(() => {
      requestAnimationFrame(() => {
        tableRenderKey.value += 1;
      });
    });
  }
});

watch(() => paginationTotalHeight.value, (next, prev) => {
  if (next != null && next > 0 && next !== prev) {
    nextTick(() => {
      requestAnimationFrame(() => {
        tableRenderKey.value += 1;
      });
    });
  }
});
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
.table-container.has-custom-header :deep(.n-data-table .n-data-table-thead) {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--header-bg, var(--header-bg-color, transparent));
}

/* Apply background to header row */
.table-container.has-custom-header :deep(.n-data-table .n-data-table-thead .n-data-table-tr) {
  background: var(--header-bg, var(--header-bg-color, transparent)) !important;
}

/* Ensure header stays fixed when scrolling */
.table-container.has-custom-header :deep(.n-data-table .n-data-table-base-table-header) {
  position: sticky;
  top: 0;
  z-index: 10;
  background: var(--header-bg, var(--header-bg-color, transparent));
}

/* Apply background to header row in base table structure */
.table-container.has-custom-header :deep(.n-data-table .n-data-table-base-table-header .n-data-table-tr) {
  background: var(--header-bg, var(--header-bg-color, transparent)) !important;
}

.table-container.has-custom-styles :deep(.n-data-table .n-data-table-td) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 0.15s ease-in-out;
  /* Apply row styles from theme - these are set via row-props but CSS ensures they're applied */
  color: var(--row-text-color, var(--n-td-text-color));
  font-size: var(--row-font-size, inherit);
  line-height: var(--row-line-height, inherit);
  /* Use Naive UI's --n-td-color CSS variable (set via tableStyle) as base, fallback to --row-bg-color */
  background-color: var(--n-td-color, var(--row-bg-color, transparent)) !important;
}

.table-container.has-custom-styles :deep(.n-data-table-tbody .n-data-table-tr) {
  transition: background-color 0.15s ease-in-out;
  /* Apply row styles from theme - these are set via row-props but CSS ensures they're applied */
  color: var(--row-text-color, var(--n-td-text-color));
  font-size: var(--row-font-size, inherit);
  line-height: var(--row-line-height, inherit);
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

.table-container :deep(.n-data-table .n-scrollbar),
.table-container :deep(.n-data-table .n-scrollbar-container),
.table-container :deep(.n-data-table .n-data-table-base-table),
.table-container :deep(.n-data-table .n-data-table-base-table-body) {
  flex: 1 1 0;
  min-height: 0;
}

.table-container :deep(.n-data-table__pagination),
.table-container :deep(.n-data-table-pagination),
.table-container :deep(.n-pagination) {
  flex: 0 0 auto;
  flex-shrink: 0;
}

.table-container.has-custom-pagination :deep(.n-data-table__pagination),
.table-container.has-custom-pagination :deep(.n-data-table-pagination),
.table-container.has-custom-pagination :deep(.n-pagination) {
  margin-top: var(--pagination-margin-top, 8px);
  justify-content: var(--pagination-justify, flex-end);
  background-color: var(--pagination-bg, transparent);
  padding: var(--pagination-padding, 0);
  border-radius: var(--pagination-radius, 0);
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
.table-container.has-custom-header :deep(.n-data-table .n-data-table-th) {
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
.table-container.has-custom-header :deep(.n-data-table .n-data-table-thead .n-data-table-tr) {
  border-bottom: var(--header-border-bottom, none);
  border-image: var(--header-border-image, none);
}

/* 2. Hover effects - cannot be set via row-props */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover .n-data-table-td) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

/* 3. Striped row styling - apply via CSS for odd rows when striped is enabled */
/* Apply to rows with custom-striped-row class (from row-class-name) */
.table-container.has-striped :deep(.n-data-table .n-data-table-tbody .n-data-table-tr.custom-striped-row) {
  background-color: var(--striped-bg-color, rgba(255, 255, 255, 0.05)) !important;
}

/* Apply striped background using nth-child for even rows (2nd, 4th, 6th = index 1, 3, 5) */
/* This ensures striped effect works even if row-props doesn't apply it */
/* Note: CSS nth-child is 1-indexed, so 2nd, 4th, 6th rows (index 1, 3, 5) are even */
/* Apply when striped is enabled */
.table-container.has-striped :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:nth-child(even)) {
  background-color: var(--striped-bg-color, transparent) !important;
}

/* Also apply to cells in striped rows for better coverage */
.table-container.has-striped :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:nth-child(even) .n-data-table-td) {
  background-color: var(--striped-bg-color, transparent) !important;
}

/* Ensure hover always wins over striped / td background overrides */
.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

.table-container :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover .n-data-table-td) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

/* Apply striped background when Naive UI's striped class is present */
.table-container.has-striped :deep(.n-data-table--striped .n-data-table-tbody .n-data-table-tr:nth-child(odd)) {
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

/* Final hover overrides: ensure hoverBackgroundColor is visible even when td background is forced */
.table-container.has-custom-styles :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}

.table-container.has-custom-styles :deep(.n-data-table .n-data-table-tbody .n-data-table-tr:hover .n-data-table-td) {
  background-color: var(--hover-bg-color, rgba(0, 0, 0, 0.05)) !important;
}
</style>

