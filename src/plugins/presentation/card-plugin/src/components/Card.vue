<template>
  <div class="card-plugin" :style="getCardStyle" @click="handleClick">
    <!-- Icon -->
    <div v-if="effectiveIcon" class="card-icon" :style="getIconStyle">
      {{ effectiveIcon }}
    </div>
    
    <!-- Title and Subtitle wrapper -->
    <div class="card-title-wrapper" :style="getTitleWrapperStyle">
      <div class="card-title" :style="getTitleStyle">{{ effectiveTitle }}</div>
      <div v-if="effectiveSubtitle" class="card-subtitle" :style="getSubtitleStyle">{{ effectiveSubtitle }}</div>
    </div>
    
    <!-- Value -->
    <div 
      ref="valueElement"
      class="card-value" 
      :style="getValueStyle"
      @mouseenter="handleValueMouseEnter"
      @mouseleave="handleValueMouseLeave"
      @click="handleValueClick"
      @focus="handleValueFocus"
      @blur="handleValueBlur"
    >
      {{ cardData.value || 'N/A' }}
    </div>
    
    <!-- Description -->
    <div v-if="cardData.description" class="card-description" :style="getDescriptionStyle">{{ cardData.description }}</div>
    
    <!-- Custom Tooltip -->
    <div
      v-if="tooltipConfig.enabled && (tooltipConfig.target === 'value' || tooltipConfig.target === 'all')"
      ref="tooltipElement"
      class="card-tooltip"
      :class="{ visible: tooltipVisible && (tooltipConfig.target !== 'value' || isValueTruncated) }"
      :style="getTooltipStyle"
    >
      <div
        v-if="tooltipConfig.arrow?.enabled"
        class="card-tooltip-arrow"
      ></div>
      {{ getTooltipContent() }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import type { CardConfig } from '../types';

const props = defineProps<{ config: CardConfig; data?: any; }>();

// Import shared utility for nested value access
import { getNestedValue } from '../../../helpers/DataAccessUtils';

// CRITICAL: Store a persistent copy of cardStyle to prevent it from being lost
// This acts as a fallback if props.config.cardStyle is temporarily empty
const persistentCardStyle = ref<Record<string, any>>({});

// Watch for cardStyle changes and preserve it
watch(() => props.config.cardStyle, (newCardStyle) => {
  if (newCardStyle && typeof newCardStyle === 'object' && Object.keys(newCardStyle).length > 0) {
    // Update persistent copy when cardStyle is provided
    persistentCardStyle.value = { ...newCardStyle };
  }
  // If newCardStyle is empty/missing, keep existing persistentCardStyle
}, { immediate: true, deep: true });

const cardData = computed(() => {
  // Data should already be transformed by PluginDataTransformer according to dataFormat config
  // If dataFormat is configured, the data should already have the mapped fields
  // If not, we fall back to manual field mapping
  // props.data is a computed ref, so we need to unwrap it
  const rawData = props.data;
  // Unwrap computed ref - if it's a function, call it; if it has .value, use that; otherwise use directly
  const d = (typeof rawData === 'function')
    ? rawData() || {}
    : (rawData && typeof rawData === 'object' && 'value' in rawData)
      ? (rawData.value || {})
      : (rawData || {});
  
  // Helper function to check if a value is explicitly set in config
  const isExplicitlySet = (value: any) => {
    return value !== undefined && value !== null;
  };
  
  // Check which fields are explicitly set in config - they should NEVER be overridden by data
  const hasStaticTitle = isExplicitlySet(props.config.title);
  const hasStaticIcon = isExplicitlySet(props.config.icon);
  const hasStaticSubtitle = isExplicitlySet(props.config.subtitle);
  
  // If dataFormat is configured, the data should already be transformed
  // Check if transformed data already has the fields we need
  const hasTransformedTitle = d.name !== undefined || d.title !== undefined;
  const hasTransformedSubtitle = d.subtitle !== undefined;
  const hasTransformedIcon = d.icon !== undefined;
  
  // For value field: if dataFormat.valueField is configured, we should trust the transformation
  // But if the transformed value is '0' or empty, it might be a fallback, so check if we can extract from nested structure
  const configuredValueField = props.config.dataFormat?.valueField || props.config.dataBinding?.valueField;
  const hasTransformedValue = d.value !== undefined && d.value !== null && 
    (configuredValueField ? (d.value !== '' && d.value !== '0') : true);
  
  // Only set up field mappings for fields that aren't static and weren't already transformed
  const nameField = (hasStaticTitle || hasTransformedTitle) ? undefined : (props.config.dataFormat?.nameField || props.config.dataBinding?.titleField);
  const iconField = (hasStaticIcon || hasTransformedIcon) ? undefined : (props.config.dataFormat?.iconField || props.config.dataBinding?.iconField);
  const subtitleField = (hasStaticSubtitle || hasTransformedSubtitle) ? undefined : (props.config.dataFormat?.subtitleField || props.config.dataBinding?.subtitleField);
  // Always use valueField if configured, even if d.value exists (it might be a fallback/default)
  // If valueField is configured, prefer extracting from nested structure over top-level d.value
  const valueField = configuredValueField;
  const descriptionField = props.config.dataFormat?.descriptionField || props.config.dataBinding?.descriptionField;
  
  const result = {
    // Static config values take absolute priority - NEVER use data for these if set in config
    title: hasStaticTitle 
      ? props.config.title 
      : (hasTransformedTitle ? (d.name || d.title || 'Card Title') : (nameField ? (getNestedValue(d, nameField) ?? 'Card Title') : 'Card Title')),
    icon: hasStaticIcon 
      ? props.config.icon 
      : (hasTransformedIcon ? d.icon : (iconField ? getNestedValue(d, iconField) : undefined)),
    subtitle: hasStaticSubtitle 
      ? props.config.subtitle 
      : (hasTransformedSubtitle ? d.subtitle : (subtitleField ? getNestedValue(d, subtitleField) : undefined)),
    value: valueField
      ? (getNestedValue(d, valueField) ?? (hasTransformedValue && d.value !== undefined && d.value !== null ? d.value : (props.config.value !== undefined ? props.config.value : 'N/A')))
      : (hasTransformedValue
          ? (d.value !== undefined && d.value !== null ? d.value : (props.config.value !== undefined ? props.config.value : 'N/A'))
          : (props.config.value !== undefined ? props.config.value : 'N/A')),
    description: descriptionField 
      ? (getNestedValue(d, descriptionField) ?? props.config.description)
      : (d.description ?? props.config.description),
  };
  
  return result;
});

// Tooltip state and references
const valueElement = ref<HTMLElement | null>(null);
const tooltipElement = ref<HTMLElement | null>(null);
let tooltipTimeout: number | null = null;
let hideTimeout: number | null = null;
const tooltipVisible = ref(false);
const isValueTruncated = ref(false);
let resizeObserver: ResizeObserver | null = null;

// Check if value is truncated
const checkTruncation = () => {
  if (valueElement.value) {
    isValueTruncated.value = valueElement.value.scrollWidth > valueElement.value.clientWidth;
  }
};

// Get tooltip configuration
// If target is 'value' and tooltip config exists, auto-enable if not explicitly disabled
const tooltipConfig = computed(() => {
  const config = props.config.tooltip || {};
  // If target is 'value' and tooltip config is provided, enable by default
  if (config.target === 'value' && config.enabled === undefined) {
    return { ...config, enabled: true };
  }
  return { enabled: false, ...config };
});

// Get tooltip content
const getTooltipContent = (): string => {
  if (!tooltipConfig.value.enabled) return '';
  
  // If showing tooltip for truncated value, always show the full value
  if (tooltipConfig.value.target === 'value' && isValueTruncated.value) {
    return String(cardData.value.value || 'N/A');
  }
  
  // Static content
  if (tooltipConfig.value.content) {
    return tooltipConfig.value.content;
  }
  
  // Dynamic content from field
  if (tooltipConfig.value.contentField) {
    const field = tooltipConfig.value.contentField;
    if (cardData.value && (cardData.value as any)[field] !== undefined) {
      return String((cardData.value as any)[field]);
    }
    // Fallback to data directly
    if (props.data && props.data[field] !== undefined) {
      return String(props.data[field]);
    }
  }
  
  // Default: use value if target is value
  if (tooltipConfig.value.target === 'value' || tooltipConfig.value.target === 'all') {
    return String(cardData.value.value || 'N/A');
  }
  
  return '';
};

// Calculate tooltip position
const getTooltipPosition = (targetElement: HTMLElement): { top: string; left: string; arrowPosition?: string } => {
  const rect = targetElement.getBoundingClientRect();
  const tooltip = tooltipElement.value;
  if (!tooltip) return { top: '0px', left: '0px' };
  
  const tooltipRect = tooltip.getBoundingClientRect();
  const position = tooltipConfig.value.position || 'auto';
  const cardRect = (targetElement.closest('.card-plugin') as HTMLElement)?.getBoundingClientRect();
  
  let top = 0;
  let left = 0;
  let arrowPos = '';
  
  // Calculate position based on config
  if (position === 'top') {
    top = rect.top - tooltipRect.height - (tooltipConfig.value.arrow?.enabled ? (tooltipConfig.value.arrow.size || 8) : 0);
    left = rect.left + (rect.width - tooltipRect.width) / 2;
    arrowPos = 'bottom';
  } else if (position === 'bottom') {
    top = rect.bottom + (tooltipConfig.value.arrow?.enabled ? (tooltipConfig.value.arrow.size || 8) : 0);
    left = rect.left + (rect.width - tooltipRect.width) / 2;
    arrowPos = 'top';
  } else if (position === 'left') {
    top = rect.top + (rect.height - tooltipRect.height) / 2;
    left = rect.left - tooltipRect.width - (tooltipConfig.value.arrow?.enabled ? (tooltipConfig.value.arrow.size || 8) : 0);
    arrowPos = 'right';
  } else if (position === 'right') {
    top = rect.top + (rect.height - tooltipRect.height) / 2;
    left = rect.right + (tooltipConfig.value.arrow?.enabled ? (tooltipConfig.value.arrow.size || 8) : 0);
    arrowPos = 'left';
  } else {
    // Auto: choose best position
    const spaceTop = rect.top;
    const spaceBottom = window.innerHeight - rect.bottom;
    // spaceLeft calculated but not used in current logic
    const spaceRight = window.innerWidth - rect.right;
    
    if (spaceBottom >= tooltipRect.height) {
      top = rect.bottom + 8;
      left = rect.left + (rect.width - tooltipRect.width) / 2;
      arrowPos = 'top';
    } else if (spaceTop >= tooltipRect.height) {
      top = rect.top - tooltipRect.height - 8;
      left = rect.left + (rect.width - tooltipRect.width) / 2;
      arrowPos = 'bottom';
    } else if (spaceRight >= tooltipRect.width) {
      top = rect.top + (rect.height - tooltipRect.height) / 2;
      left = rect.right + 8;
      arrowPos = 'left';
    } else {
      top = rect.top + (rect.height - tooltipRect.height) / 2;
      left = rect.left - tooltipRect.width - 8;
      arrowPos = 'right';
    }
  }
  
  // Adjust to stay within viewport
  if (cardRect) {
    top = Math.max(cardRect.top, Math.min(top, window.innerHeight - tooltipRect.height - 10));
    left = Math.max(cardRect.left, Math.min(left, window.innerWidth - tooltipRect.width - 10));
  }
  
  return { 
    top: `${top - (cardRect?.top || 0)}px`, 
    left: `${left - (cardRect?.left || 0)}px`,
    arrowPosition: arrowPos
  };
};

// Show tooltip
const showTooltip = (targetElement: HTMLElement) => {
  if (!tooltipConfig.value.enabled) return;
  if (!valueElement.value) return;
  
  // For value target, only show tooltip if truncated
  if (tooltipConfig.value.target === 'value' && !isValueTruncated.value) {
    return;
  }
  
  const content = getTooltipContent();
  if (!content) return;
  
  // Clear any existing timeouts
  if (tooltipTimeout) {
    clearTimeout(tooltipTimeout);
    tooltipTimeout = null;
  }
  if (hideTimeout) {
    clearTimeout(hideTimeout);
    hideTimeout = null;
  }
  
  const delay = tooltipConfig.value.showDelay || 0;
  
  tooltipTimeout = window.setTimeout(() => {
    if (!tooltipElement.value || !targetElement) return;
    
    tooltipElement.value.textContent = content;
    tooltipVisible.value = true;
    
    nextTick(() => {
      if (!tooltipElement.value || !targetElement) return;
      const pos = getTooltipPosition(targetElement);
      tooltipElement.value.style.top = pos.top;
      tooltipElement.value.style.left = pos.left;
      
      // Update arrow position if enabled
      if (tooltipConfig.value.arrow?.enabled && pos.arrowPosition) {
        const arrow = tooltipElement.value.querySelector('.card-tooltip-arrow') as HTMLElement;
        if (arrow) {
          arrow.className = `card-tooltip-arrow arrow-${pos.arrowPosition}`;
          Object.assign(arrow.style, getArrowStyle(pos.arrowPosition));
        }
      }
    });
  }, delay);
};

// Hide tooltip
const hideTooltip = () => {
  if (tooltipTimeout) {
    clearTimeout(tooltipTimeout);
    tooltipTimeout = null;
  }
  
  const delay = tooltipConfig.value.hideDelay || 0;
  
  hideTimeout = window.setTimeout(() => {
    tooltipVisible.value = false;
    hideTimeout = null;
  }, delay);
};

// Watch for value changes to check truncation
watch(() => cardData.value.value, async () => {
  await nextTick();
  requestAnimationFrame(() => {
    checkTruncation();
  });
});

// Event handlers
const handleValueMouseEnter = () => {
  if (tooltipConfig.value.trigger === 'hover' && valueElement.value) {
    // Check truncation before showing tooltip
    checkTruncation();
    showTooltip(valueElement.value);
  }
};

const handleValueMouseLeave = () => {
  if (tooltipConfig.value.trigger === 'hover') {
    hideTooltip();
  }
};

const handleValueClick = () => {
  if (tooltipConfig.value.trigger === 'click' && valueElement.value) {
    if (tooltipVisible.value) {
      hideTooltip();
    } else {
      showTooltip(valueElement.value);
    }
  }
};

const handleValueFocus = () => {
  if (tooltipConfig.value.trigger === 'focus' && valueElement.value) {
    showTooltip(valueElement.value);
  }
};

const handleValueBlur = () => {
  if (tooltipConfig.value.trigger === 'focus') {
    hideTooltip();
  }
};

// Get tooltip style - Converted to computed property for Vue reactivity
const getTooltipStyle = computed(() => {
  const style = tooltipConfig.value.style || {};
  return {
    backgroundColor: style.backgroundColor || '#333',
    color: style.color || '#fff',
    fontSize: style.fontSize || '12px',
    fontWeight: style.fontWeight || 'normal',
    padding: style.padding || '8px 12px',
    borderRadius: style.borderRadius || '4px',
    border: style.border || 'none',
    boxShadow: style.boxShadow || '0 2px 8px rgba(0,0,0,0.15)',
    maxWidth: style.maxWidth || '300px',
    maxHeight: style.maxHeight || '200px',
    zIndex: style.zIndex || 10000,
  };
});

// Get arrow style
const getArrowStyle = (position: string) => {
  if (!tooltipConfig.value.arrow?.enabled) return {};
  
  const size = tooltipConfig.value.arrow.size || 8;
  const color = tooltipConfig.value.arrow.color || (tooltipConfig.value.style?.backgroundColor || '#333');
  
  const styles: Record<string, any> = {
    width: 0,
    height: 0,
    position: 'absolute',
  };
  
  if (position === 'top') {
    styles.borderTopColor = color;
    styles.borderTopWidth = `${size}px`;
    styles.borderLeft = `${size}px solid transparent`;
    styles.borderRight = `${size}px solid transparent`;
    styles.bottom = `-${size}px`;
    styles.left = '50%';
    styles.transform = 'translateX(-50%)';
  } else if (position === 'bottom') {
    styles.borderBottomColor = color;
    styles.borderBottomWidth = `${size}px`;
    styles.borderLeft = `${size}px solid transparent`;
    styles.borderRight = `${size}px solid transparent`;
    styles.top = `-${size}px`;
    styles.left = '50%';
    styles.transform = 'translateX(-50%)';
  } else if (position === 'left') {
    styles.borderLeftColor = color;
    styles.borderLeftWidth = `${size}px`;
    styles.borderTop = `${size}px solid transparent`;
    styles.borderBottom = `${size}px solid transparent`;
    styles.right = `-${size}px`;
    styles.top = '50%';
    styles.transform = 'translateY(-50%)';
  } else if (position === 'right') {
    styles.borderRightColor = color;
    styles.borderRightWidth = `${size}px`;
    styles.borderTop = `${size}px solid transparent`;
    styles.borderBottom = `${size}px solid transparent`;
    styles.left = `-${size}px`;
    styles.top = '50%';
    styles.transform = 'translateY(-50%)';
  }
  
  return styles;
};

onMounted(() => {
  // Check truncation after mount
  nextTick(() => {
    checkTruncation();
    
    // Set up resize observer to detect size changes
    if (valueElement.value) {
      resizeObserver = new ResizeObserver(() => {
        checkTruncation();
      });
      resizeObserver.observe(valueElement.value);
    }
    
    // Show tooltip immediately if trigger is 'always'
    if (tooltipConfig.value.trigger === 'always' && valueElement.value && 
        (tooltipConfig.value.target !== 'value' || isValueTruncated.value)) {
      showTooltip(valueElement.value);
    }
  });
});

onUnmounted(() => {
  if (tooltipTimeout) {
    clearTimeout(tooltipTimeout);
  }
  if (hideTimeout) {
    clearTimeout(hideTimeout);
  }
  if (resizeObserver && valueElement.value) {
    resizeObserver.unobserve(valueElement.value);
    resizeObserver.disconnect();
    resizeObserver = null;
  }
});

// CRITICAL: Make this a computed property so it's cached and only recalculates when config changes
// This prevents styles from being recalculated unnecessarily and ensures they persist
const getCardStyle = computed(() => {
  // Base card styles - layout mode determines overall structure
  const layout = props.config.layout || 'vertical';
  
  // CRITICAL: Use cardStyle from config, but fall back to persistentCardStyle if config is empty
  // This ensures styles are NEVER lost, even if props.config.cardStyle is temporarily empty
  const cardStyle = (props.config.cardStyle && Object.keys(props.config.cardStyle).length > 0)
    ? props.config.cardStyle
    : (persistentCardStyle.value && Object.keys(persistentCardStyle.value).length > 0
        ? persistentCardStyle.value
        : {});
  
  let containerStyle: any = {
    width: '100%', 
    height: '100%', 
    position: 'relative'
  };
  
  // Only set default backgroundColor if not provided in cardStyle
  if (!cardStyle.backgroundColor) {
    containerStyle.backgroundColor = 'rgba(255, 255, 255, 0.95)';
  }
  
  // Only set default padding if not provided in cardStyle
  if (!cardStyle.padding) {
    containerStyle.padding = '20px';
  }
  
  // If no individual alignments are set, use flexbox layout based on mode
  const hasIndividualAlignments = 
    props.config.iconAlignment || 
    props.config.titleAlignment || 
    props.config.valueAlignment;
  
  if (!hasIndividualAlignments) {
    // Use flexbox for automatic arrangement
    if (layout === 'horizontal') {
      containerStyle.display = 'flex';
      containerStyle.flexDirection = 'row';
      containerStyle.alignItems = 'center';
      containerStyle.justifyContent = 'flex-start';
      containerStyle.gap = '16px';
    } else {
      containerStyle.display = 'flex';
      containerStyle.flexDirection = 'column';
      containerStyle.alignItems = 'center';
      containerStyle.justifyContent = 'center';
      containerStyle.gap = '8px';
    }
  }
  
  // CRITICAL: cardStyle must come last to override any defaults
  // This ensures user-defined styles (borderRadius, padding, etc.) always take precedence
  return {
    ...containerStyle,
    ...cardStyle 
  };
});

const handleClick = () => {
  if (props.config.clickable) {
    emit('card-click', { action: props.config.onClick, data: cardData.value });
  }
};

const emit = defineEmits<{ (e: 'card-click', payload: any): void; }>();

// Computed properties for title, icon, and subtitle that prioritize config over computed cardData
const effectiveTitle = computed(() => {
  return props.config.title !== undefined && props.config.title !== null 
    ? props.config.title 
    : cardData.value.title;
});

const effectiveIcon = computed(() => {
  return props.config.icon !== undefined && props.config.icon !== null 
    ? props.config.icon 
    : cardData.value.icon;
});

const effectiveSubtitle = computed(() => {
  return props.config.subtitle !== undefined && props.config.subtitle !== null 
    ? props.config.subtitle 
    : cardData.value.subtitle;
});

// Helper function to convert alignment string to CSS positioning
const getAlignmentStyle = (alignment: string | undefined): any => {
  // If no alignment specified, return empty object to let parent flexbox handle it
  if (!alignment) return {};
  
  const style: any = { position: 'absolute' };
  
  // Handle position strings like 'top-left', 'bottom-center', etc.
  if (alignment.includes('-')) {
    const [vertical, horizontal] = alignment.split('-');
    
    if (vertical === 'top') {
      style.top = '0';
    } else if (vertical === 'bottom') {
      style.bottom = '0';
    } else {
      style.top = '50%';
    }
    
    if (horizontal === 'left') {
      style.left = '0';
    } else if (horizontal === 'right') {
      style.right = '0';
    } else {
      style.left = '50%';
    }
    
    // Apply transforms for centering
    const transforms = [];
    if (vertical !== 'top' && vertical !== 'bottom') transforms.push('translateY(-50%)');
    if (horizontal !== 'left' && horizontal !== 'right') transforms.push('translateX(-50%)');
    if (transforms.length > 0) style.transform = transforms.join(' ');
  } else {
    // Handle simple positions
    switch (alignment) {
      case 'left':
        style.left = '0';
        style.top = '50%';
        style.transform = 'translateY(-50%)';
        break;
      case 'right':
        style.right = '0';
        style.top = '50%';
        style.transform = 'translateY(-50%)';
        break;
      case 'center':
        style.top = '50%';
        style.left = '50%';
        style.transform = 'translate(-50%, -50%)';
        break;
      case 'top':
        style.top = '0';
        style.left = '50%';
        style.transform = 'translateX(-50%)';
        break;
      case 'bottom':
        style.bottom = '0';
        style.left = '50%';
        style.transform = 'translateX(-50%)';
        break;
      default:
        return {};
    }
  }
  
  return style;
};

// Default styles for elements (without margins - handled by layout)
const getDefaultIconStyle = () => ({
  fontSize: '32px'
});

const getDefaultTitleStyle = () => ({
  fontSize: '18px',
  fontWeight: '600',
  color: 'white'
});

const getDefaultSubtitleStyle = () => ({
  fontSize: '14px',
  fontWeight: '500',
  color: '#666'
});

const getDefaultValueStyle = () => ({
  fontSize: '42px',
  fontWeight: '700',
  color: '#1a73e8'
});

const getDefaultDescriptionStyle = () => ({
  fontSize: '12px',
  color: '#888'
});

// Icon alignment - Converted to computed property for Vue reactivity
const getIconStyle = computed(() => {
  const defaultStyle = getDefaultIconStyle();
  const configStyle = props.config.iconStyle || {};
  const alignmentStyle = getAlignmentStyle(props.config.iconAlignment);
  const configWidth = props.config.iconWidth || configStyle.width;
  return {
    ...defaultStyle,
    ...configStyle,
    ...(configWidth && { width: configWidth }),
    ...alignmentStyle
  };
});

// Title wrapper alignment (only for positioning, not styling) - Converted to computed property
const getTitleWrapperStyle = computed(() => {
  const alignmentStyle = getAlignmentStyle(props.config.titleAlignment);
  // Only add margin if using absolute positioning
  const marginStyle = Object.keys(alignmentStyle).length > 0 ? { marginBottom: '8px' } : {};
  
  // Add alignment based on layout mode if not using absolute positioning
  let alignItems = '';
  let textAlign = '';
  if (Object.keys(alignmentStyle).length === 0) {
    const layout = props.config.layout || 'vertical';
    if (layout === 'horizontal') {
      alignItems = 'flex-start';
      textAlign = 'left';
    } else {
      alignItems = 'center';
      textAlign = 'center';
    }
  }
  
  const configWidth = props.config.titleWidth;
  // Apply wrapper-specific styles if provided
  const wrapperStyle = props.config.titleWrapperStyle || {};
  
  return {
    ...marginStyle,
    alignItems,
    textAlign,
    ...(configWidth && { width: configWidth }),
    ...wrapperStyle,
    ...alignmentStyle
  };
});

// Value alignment - Converted to computed property
const getValueStyle = computed(() => {
  const defaultStyle = getDefaultValueStyle();
  const configStyle = props.config.valueStyle || {};
  const alignmentStyle = getAlignmentStyle(props.config.valueAlignment);
  const configWidth = props.config.valueWidth || configStyle.width;
  return {
    ...defaultStyle,
    ...configStyle,
    ...(configWidth && { width: configWidth }),
    ...alignmentStyle
  };
});

// Title style (for individual title styling) - Converted to computed property
const getTitleStyle = computed(() => {
  const defaultStyle = getDefaultTitleStyle();
  const configStyle = props.config.titleStyle || {};
  return {
    ...defaultStyle,
    ...configStyle
  };
});

// Subtitle style (for individual subtitle styling) - Converted to computed property
const getSubtitleStyle = computed(() => {
  const defaultStyle = getDefaultSubtitleStyle();
  const configStyle = props.config.subtitleStyle || {};
  return {
    ...defaultStyle,
    ...configStyle
  };
});

// Description alignment - Converted to computed property
const getDescriptionStyle = computed(() => {
  const defaultStyle = getDefaultDescriptionStyle();
  const configStyle = props.config.descriptionStyle || {};
  const configWidth = props.config.descriptionWidth || configStyle.width;
  return {
    ...defaultStyle,
    ...configStyle,
    ...(configWidth && { width: configWidth })
  };
});
</script>

<style scoped>
.card-plugin { 
  box-sizing: border-box; 
  /* border-radius removed - use cardStyle.borderRadius from config instead */
  /* box-shadow removed - use cardStyle.boxShadow from config instead */
  position: relative;
  width: 100%;
  height: 100%;
}

.card-title-wrapper {
  display: flex;
  flex-direction: column;
  /* align-items controlled via inline styles */
}

.card-title {
  /* Text alignment controlled via inline styles from wrapper */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-subtitle {
  /* Text alignment controlled via inline styles from wrapper */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-value {
  /* All styles controlled via inline styles */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-description {
  /* All styles controlled via inline styles */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

/* Custom tooltip styles */
.card-tooltip {
  position: absolute;
  pointer-events: none;
  z-index: 10000;
  opacity: 0;
  transition: opacity 0.2s ease-in-out;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-tooltip.visible {
  opacity: 1;
}

.card-tooltip-arrow {
  position: absolute;
  width: 0;
  height: 0;
  border-style: solid;
}

</style>
