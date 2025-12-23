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
      :key="animationKey"
      class="card-value" 
      :class="getAnimationClasses"
      :style="[getValueStyle, getAnimationStyle]"
      :data-animation-key="animationKey"
      @mouseenter="handleValueMouseEnter"
      @mouseleave="handleValueMouseLeave"
      @click="handleValueClick"
      @focus="handleValueFocus"
      @blur="handleValueBlur"
    >
      <span class="card-value-text">{{ formattedValue }}</span>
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

const props = defineProps<{ config: CardConfig; parent?: any; data?: any; }>();

// Import shared utility for nested value access
import { getNestedValue } from '../../../helpers/DataAccessUtils';
// Import value formatter
import { formatValue } from '../utils/valueFormatter';
import {
  DEFAULT_CARD_BACKGROUND_POSITION,
  DEFAULT_CARD_BACKGROUND_REPEAT,
  DEFAULT_CARD_BACKGROUND_SIZE,
  getDefaultDescriptionStyle,
  getDefaultIconStyle,
  getDefaultSubtitleStyle,
  getDefaultTitleStyle,
  getDefaultValueStyle
} from '../config/defaults';

// CRITICAL: Store a persistent copy of cardStyle to prevent it from being lost
// This acts as a fallback if props.config.cardStyle is temporarily empty
const persistentCardStyle = ref<Record<string, any>>({});

const svgToDataUri = (svg: string): string => {
  const normalized = svg
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(normalized)}`;
};

const getBackgroundStyle = computed(() => {
  const bg = props.config.background;
  if (!bg || !bg.type) return {};

  const size = bg.size ?? DEFAULT_CARD_BACKGROUND_SIZE;
  const position = bg.position ?? DEFAULT_CARD_BACKGROUND_POSITION;
  const repeat = bg.repeat ?? DEFAULT_CARD_BACKGROUND_REPEAT;

  if (bg.type === 'image') {
    if (!bg.src) return {};
    return {
      backgroundImage: `url("${bg.src}")`,
      backgroundSize: size,
      backgroundPosition: position,
      backgroundRepeat: repeat
    };
  }

  if (bg.type === 'svg') {
    const src = bg.svg ? svgToDataUri(bg.svg) : bg.src;
    if (!src) return {};
    return {
      backgroundImage: `url("${src}")`,
      backgroundSize: size,
      backgroundPosition: position,
      backgroundRepeat: repeat
    };
  }

  return {};
});

// Watch for cardStyle changes and preserve it
watch(() => props.config.cardStyle, (newCardStyle) => {
  if (newCardStyle && typeof newCardStyle === 'object' && Object.keys(newCardStyle).length > 0) {
    // Update persistent copy when cardStyle is provided
    persistentCardStyle.value = { ...newCardStyle };
  }
  // If newCardStyle is empty/missing, keep existing persistentCardStyle
}, { immediate: true, deep: true });

// Store last valid value to prevent showing 0 during refresh
const lastValidValue = ref<string | number | null | undefined>(undefined);

const cardData = computed(() => {
  // Data should already be transformed by PluginDataTransformer according to dataFormat config
  // If dataFormat is configured, the data should already have the mapped fields
  // If not, we fall back to manual field mapping
  // props.data is a computed ref, so we need to unwrap it
  const rawData = props.data;
  // Unwrap only REAL Vue refs/computed refs. Do NOT treat a plain data object like { value: 27 }
  // as a ref, otherwise value extraction + animation detection will break.
  const d = (typeof rawData === 'function')
    ? rawData() || {}
    : (rawData && typeof rawData === 'object' && (rawData as any).__v_isRef)
      ? ((rawData as any).value || {})
      : (rawData || {});
  
  // Helper function to check if a value is explicitly set in config
  const isExplicitlySet = (value: any) => {
    return value !== undefined && value !== null;
  };
  
  // Helper function to check if a value is valid (not empty/undefined/null)
  // Explicitly allows 0 and '0' as valid values
  const isValidValue = (value: any): boolean => {
    // Explicitly check for 0 and '0' first (these are valid)
    if (value === 0 || value === '0') {
      return true;
    }
    // Reject undefined, null, or empty string
    if (value === undefined || value === null || value === '') {
      return false;
    }
    // All other values are valid
    return true;
  };
  
  // CRITICAL: Icon, title, and subtitle should ONLY come from config, NOT from API data
  // Only the value field should be extracted from the API using valueField
  // This ensures that static dashboard configuration takes precedence over dynamic API data
  
  // Check which fields are explicitly set in config - they should NEVER be overridden by data
  const hasStaticTitle = isExplicitlySet(props.config.title);
  const hasStaticIcon = isExplicitlySet(props.config.icon);
  const hasStaticSubtitle = isExplicitlySet(props.config.subtitle);
  
  // For value field: prefer fieldMapping (echarts-aligned), fallback to legacy dataFormat/dataBinding
  // This is the ONLY field that should come from the API
  const valueField = (props.config as any).fieldMapping?.valueField || props.config.dataFormat?.valueField || props.config.dataBinding?.valueField || 'value';
  const nameField = (props.config as any).fieldMapping?.nameField || (props.config.dataFormat as any)?.nameField || (props.config.dataBinding as any)?.nameField || 'name';
  const iconField = (props.config as any).fieldMapping?.iconField || props.config.dataFormat?.iconField || props.config.dataBinding?.iconField || 'icon';
  const subtitleField = (props.config as any).fieldMapping?.subtitleField || props.config.dataFormat?.subtitleField || props.config.dataBinding?.subtitleField || 'subtitle';
  
  let extractedValue: any;
  let extractedName: any;
  let extractedIcon: any;
  let extractedSubtitle: any;
  
  if (valueField) {
    extractedValue = getNestedValue(d, valueField);
    // Fallback to d.value if valueField doesn't exist
    if (extractedValue === undefined || extractedValue === null) {
      extractedValue = d.value;
    }
  }
  
  if (nameField) {
    extractedName = getNestedValue(d, nameField);
    // Fallback to d.name if nameField doesn't exist
    if (extractedName === undefined || extractedName === null) {
      extractedName = d.name;
    }
  }
  
  if (iconField) {
    extractedIcon = getNestedValue(d, iconField);
    // Fallback to d.icon if iconField doesn't exist
    if (extractedIcon === undefined || extractedIcon === null) {
      extractedIcon = d.icon;
    }
  }
  
  if (subtitleField) {
    extractedSubtitle = getNestedValue(d, subtitleField);
    // Fallback to d.subtitle if subtitleField doesn't exist
    if (extractedSubtitle === undefined || extractedSubtitle === null) {
      extractedSubtitle = d.subtitle;
    }
  }
  
  // Compat: when CardPlugin pre-transforms UnifiedDataSet via transformDataForPlugin,
  // the payload shape is typically { value, name, icon, subtitle }.
  // In that case, fieldMapping.valueField may still be a nested path (e.g. noise.value),
  // so getNestedValue(data, 'noise.value') returns undefined. Fall back to top-level keys.
  if (extractedValue === undefined && d && typeof d === 'object' && 'value' in (d as any)) {
    extractedValue = (d as any).value;
  }
  if (extractedName === undefined && d && typeof d === 'object' && 'name' in (d as any)) {
    extractedName = (d as any).name;
  }
  if (extractedIcon === undefined && d && typeof d === 'object' && 'icon' in (d as any)) {
    extractedIcon = (d as any).icon;
  }
  if (extractedSubtitle === undefined && d && typeof d === 'object' && 'subtitle' in (d as any)) {
    extractedSubtitle = (d as any).subtitle;
  }
  
  // Use extracted value if valid, otherwise fall back to last valid value, then config, then 'N/A'
  // This prevents showing 0 or empty values during refresh
  let displayValue: string | number;
  if (isValidValue(extractedValue)) {
    displayValue = extractedValue;
    // Update last valid value
    lastValidValue.value = extractedValue;
  } else if (lastValidValue.value !== undefined && lastValidValue.value !== null) {
    // Use last valid value during refresh to prevent showing 0/N/A
    displayValue = lastValidValue.value;
  } else if (props.config.value !== undefined && props.config.value !== null) {
    displayValue = props.config.value;
  } else {
    displayValue = 'N/A';
  }
  
  // Description field can optionally come from API if configured
  const descriptionField =
    (props.config as any).fieldMapping?.descriptionField ||
    props.config.dataFormat?.descriptionField ||
    props.config.dataBinding?.descriptionField;
  
  const result = {
    // Title: ONLY from config, never from API
    // If not set in config, use default
    title: hasStaticTitle 
      ? props.config.title 
      : 'Card Title',
    
    // Icon: ONLY from config, never from API
    // If not set in config, don't show icon
    icon: hasStaticIcon 
      ? props.config.icon 
      : extractedIcon,
    
    // Subtitle: ONLY from config, never from API
    // If not set in config, don't show subtitle
    subtitle: hasStaticSubtitle 
      ? props.config.subtitle 
      : extractedSubtitle,
    
    // Value: Use displayValue which handles refresh states
    value: displayValue,
    
    // Description: Can come from API if descriptionField is configured, otherwise from config
    description: descriptionField 
      ? (getNestedValue(d, descriptionField) ?? props.config.description)
      : (d.description ?? props.config.description),
  };
  
  return result;
});

watch(
  () => cardData.value.value,
  (next, prev) => {
    const valueField = (props.config as any).fieldMapping?.valueField || props.config.dataFormat?.valueField;
    if (import.meta.env.DEV && valueField === 'noise.value' && next !== prev) {
      const rawData = props.data as any;
      const d = (typeof rawData === 'function')
        ? rawData() || {}
        : (rawData && typeof rawData === 'object' && (rawData as any).__v_isRef)
          ? ((rawData as any).value || {})
          : (rawData || {});
      const extracted = getNestedValue(d, valueField);
      console.log('[Card.vue][fieldMapping=noise.value] displayed value changed', {
        prev,
        next,
        extracted
      });
    }
  }
);

// Format the value using valueFormat configuration if provided
const formattedValue = computed(() => {
  const rawValue = cardData.value.value;
  
  // If no value format is configured, return the value as-is (with fallback to 'N/A')
  if (!props.config.valueFormat) {
    return rawValue !== undefined && rawValue !== null && rawValue !== '' 
      ? String(rawValue) 
      : 'N/A';
  }
  
  // Apply formatting using the value formatter
  return formatValue(rawValue, props.config.valueFormat);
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
  if (config.enabled === undefined) {
    return { ...config, enabled: true };
  }
  return { enabled: false, ...config };
});

// Get tooltip content
const getTooltipContent = (): string => {
  if (!tooltipConfig.value.enabled) return '';
  
  // If showing tooltip for truncated value, always show the full formatted value
  if (tooltipConfig.value.target === 'value' && isValueTruncated.value) {
    return formattedValue.value;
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
  
  // Default: use formatted value if target is value
  if (tooltipConfig.value.target === 'value' || tooltipConfig.value.target === 'all') {
    return formattedValue.value;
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
    top: toPx(top - (cardRect?.top || 0)),
    left: toPx(left - (cardRect?.left || 0)),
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

// Data change animation configuration with defaults
const animationConfig = computed(() => {
  const config = props.config.dataChangeAnimation || {};
  return {
    enabled: config.enabled !== false, // Default: true
    type: config.type || 'pulse', // Default: pulse
    duration: config.duration || 500, // Default: 500ms
    easing: config.easing || 'ease-out', // Default: ease-out
    target: config.target || 'value', // Default: value
    highlightColor: config.highlightColor || 'rgba(59, 130, 246, 0.3)' // Default highlight color
  };
});

// Animation state
const isAnimating = ref(false);
const animationType = ref<string>('');

// Get animation classes
const getAnimationClasses = computed(() => {
  if (!animationConfig.value.enabled || animationConfig.value.type === 'none') {
    return {};
  }
  
  const classes: Record<string, boolean> = {};
  if (isAnimating.value && animationType.value) {
    classes[`data-change-animation-${animationType.value}`] = true;
  }
  return classes;
});

// Get animation style
const getAnimationStyle = computed(() => {
  if (!animationConfig.value.enabled || animationConfig.value.type === 'none' || !isAnimating.value) {
    return {};
  }
  
  const style: Record<string, string> = {};

  // Use CSS variables to drive animations from classes.
  // This is more reliable than rewriting inline `animation` repeatedly.
  style['--dca-duration'] = `${animationConfig.value.duration}ms`;
  style['--dca-easing'] = animationConfig.value.easing;
  style['--dca-highlight-color'] = animationConfig.value.highlightColor;
  
  return style;
});

// Animation timeout reference for cleanup
let animationTimeout: number | null = null;
// Animation key to force CSS animation restart
const animationKey = ref(0);

// Trigger animation on data change
const triggerAnimation = () => {
  if (!animationConfig.value.enabled || animationConfig.value.type === 'none') {
    return;
  }

  if (import.meta.env.DEV) {
    console.log('[Card.vue][dataChangeAnimation] triggerAnimation()', {
      type: animationConfig.value.type,
      duration: animationConfig.value.duration,
      easing: animationConfig.value.easing,
      target: animationConfig.value.target,
      wasAnimating: isAnimating.value,
      key: animationKey.value
    });
  }
  
  // If already animating, restart the animation to show the new change
  // Reset state first to allow restart
  if (isAnimating.value) {
    // Clear existing timeout
    if (animationTimeout !== null) {
      clearTimeout(animationTimeout);
      animationTimeout = null;
    }
    // Reset animation state to allow restart
    isAnimating.value = false;
    animationType.value = '';
    
    // Use nextTick to ensure DOM is ready before restarting
    nextTick(() => {
      animationType.value = animationConfig.value.type;
      isAnimating.value = true;
      animationKey.value++;
      
      // Reset animation after duration
      animationTimeout = window.setTimeout(() => {
        isAnimating.value = false;
        animationTimeout = null;
        
        // Reset highlight background after animation
        if (animationConfig.value.type === 'highlight') {
          setTimeout(() => {
            animationType.value = '';
          }, 50);
        } else {
          // Reset animation type after a brief delay
          setTimeout(() => {
            animationType.value = '';
          }, 50);
        }
      }, animationConfig.value.duration);
    });
    return;
  }
  
  // Not currently animating, start new animation
  animationType.value = animationConfig.value.type;
  isAnimating.value = true;
  animationKey.value++;
  
  // Reset animation after duration
  animationTimeout = window.setTimeout(() => {
    isAnimating.value = false;
    animationTimeout = null;
    
    // Reset highlight background after animation
    if (animationConfig.value.type === 'highlight') {
      setTimeout(() => {
        animationType.value = '';
      }, 50);
    } else {
      // Reset animation type after a brief delay
      setTimeout(() => {
        animationType.value = '';
      }, 50);
    }
  }, animationConfig.value.duration);
};

// Watch for value changes to check truncation and trigger animation
const previousValue = ref<string | number | null | undefined>(cardData.value.value);
const isInitialized = ref(false);
// Track the actual extracted value (not the display value) to detect real changes
const previousExtractedValue = ref<string | number | null | undefined>(undefined);

// Helper to check if a value is valid (same as in cardData computed)
const isValidValue = (value: any): boolean => {
  if (value === 0 || value === '0') {
    return true;
  }
  if (value === undefined || value === null || value === '') {
    return false;
  }
  return true;
};

watch(() => {
  // Watch the raw data to detect actual value changes, not display fallbacks
  const rawData = props.data;
  const d = (typeof rawData === 'function')
    ? rawData() || {}
    : (rawData && typeof rawData === 'object' && (rawData as any).__v_isRef)
      ? ((rawData as any).value || {})
      : (rawData || {});
  
  const configuredValueField = (props.config as any).fieldMapping?.valueField || props.config.dataFormat?.valueField || props.config.dataBinding?.valueField;
  let extractedValue: any;
  if (configuredValueField) {
    extractedValue = getNestedValue(d, configuredValueField);
    // Fallback to d.value if configuredValueField doesn't exist
    if (extractedValue === undefined || extractedValue === null) {
      extractedValue = d.value;
    }
  } else {
    extractedValue = d.value;
  }
  
  return extractedValue;
}, async (newExtractedValue) => {
  await nextTick();
  requestAnimationFrame(() => {
    checkTruncation();
  });
  
  // Mark as initialized after first render
  if (!isInitialized.value) {
    isInitialized.value = true;
    // Only store valid values as previous
    if (isValidValue(newExtractedValue)) {
      previousExtractedValue.value = newExtractedValue;
    }
    previousValue.value = cardData.value.value;
    return; // Skip animation on initial render
  }
  
  // Only trigger animation when transitioning from one valid value to another valid value
  // This ensures animations work even if there's a brief invalid state during refresh
  const newValueIsValid = isValidValue(newExtractedValue);
  const previousValueIsValid = isValidValue(previousExtractedValue.value);
  
  if (newValueIsValid && previousValueIsValid) {
    // Both values are valid - check if they're different
    const hasValueChanged = newExtractedValue !== previousExtractedValue.value;
    
    if (hasValueChanged) {
      if (import.meta.env.DEV) {
        console.log('[Card.vue][dataChangeAnimation] value changed', {
          prev: previousExtractedValue.value,
          next: newExtractedValue,
          target: animationConfig.value.target,
          type: animationConfig.value.type
        });
      }
      // Only trigger animation if target is 'value' or 'all'
      if (animationConfig.value.target === 'value' || animationConfig.value.target === 'all') {
        triggerAnimation();
      }
      // Update previous value since we have a valid new value
      previousExtractedValue.value = newExtractedValue;
    }
  } else if (newValueIsValid && !previousValueIsValid) {
    // Transitioning from invalid to valid - update previous but don't animate
    // (this handles the case where we're recovering from a refresh)
    previousExtractedValue.value = newExtractedValue;
  } else if (newValueIsValid) {
    // New value is valid but previous wasn't set - update it
    previousExtractedValue.value = newExtractedValue;
  }
  // If new value is invalid, don't update previousExtractedValue - keep the last valid value
  
  // Always update previousValue for display tracking
  previousValue.value = cardData.value.value;
}, { immediate: false });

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

function toPx(value: any): any {
  return typeof value === 'number' ? `${value}px` : value;
}

function normalizeStyleObject(style: any): any {
  if (!style || typeof style !== 'object' || Array.isArray(style)) return style;
  const pxKeys = new Set([
    'borderRadius',
    'borderTopLeftRadius',
    'borderTopRightRadius',
    'borderBottomLeftRadius',
    'borderBottomRightRadius',
    'borderWidth',
    'borderTopWidth',
    'borderRightWidth',
    'borderBottomWidth',
    'borderLeftWidth',
    'outlineWidth',
    'outlineOffset',
    'textIndent',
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
    'wordSpacing',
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

// Get tooltip style - Converted to computed property for Vue reactivity
const getTooltipStyle = computed(() => {
  const style = tooltipConfig.value.style || {};
  return {
    backgroundColor: style.backgroundColor || '#333',
    color: style.color || '#fff',
    fontSize: toPx(style.fontSize) || '12px',
    fontWeight: style.fontWeight || 'normal',
    padding: toPx(style.padding) || '8px 12px',
    borderRadius: toPx(style.borderRadius) || '4px',
    border: style.border || 'none',
    boxShadow: style.boxShadow || '0 2px 8px rgba(0,0,0,0.15)',
    maxWidth: toPx(style.maxWidth) || '300px',
    maxHeight: toPx(style.maxHeight) || '200px',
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
    styles.borderTopWidth = toPx(size);
    styles.borderLeft = `${toPx(size)} solid transparent`;
    styles.borderRight = `${toPx(size)} solid transparent`;
    styles.bottom = `-${toPx(size)}`;
    styles.left = '50%';
    styles.transform = 'translateX(-50%)';
  } else if (position === 'bottom') {
    styles.borderBottomColor = color;
    styles.borderBottomWidth = toPx(size);
    styles.borderLeft = `${toPx(size)} solid transparent`;
    styles.borderRight = `${toPx(size)} solid transparent`;
    styles.top = `-${toPx(size)}`;
    styles.left = '50%';
    styles.transform = 'translateX(-50%)';
  } else if (position === 'left') {
    styles.borderLeftColor = color;
    styles.borderLeftWidth = toPx(size);
    styles.borderTop = `${toPx(size)} solid transparent`;
    styles.borderBottom = `${toPx(size)} solid transparent`;
    styles.right = `-${toPx(size)}`;
    styles.top = '50%';
    styles.transform = 'translateY(-50%)';
  } else if (position === 'right') {
    styles.borderRightColor = color;
    styles.borderRightWidth = toPx(size);
    styles.borderTop = `${toPx(size)} solid transparent`;
    styles.borderBottom = `${toPx(size)} solid transparent`;
    styles.left = `-${toPx(size)}`;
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
  if (animationTimeout !== null) {
    clearTimeout(animationTimeout);
    animationTimeout = null;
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
  
  // CRITICAL: Do NOT set default backgroundColor here - it should come from theme or config
  // Setting a default here would override theme's transparent background
  // Theme and config should provide backgroundColor if needed
  
  // Only set default padding if not provided in cardStyle (padding is less critical)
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
    ...normalizeStyleObject(containerStyle),
    ...normalizeStyleObject(getBackgroundStyle.value),
    ...normalizeStyleObject(cardStyle)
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
  const configTitle = props.config.title;
  const cardDataTitle = cardData.value.title;
  const result = configTitle !== undefined && configTitle !== null 
    ? configTitle 
    : cardDataTitle;
  
  // Debug logging to trace title source
  if (configTitle === '跑道气象监测' || cardDataTitle === '跑道气象监测') {
    console.warn(`[Card.vue] effectiveTitle - configTitle: "${configTitle}", cardDataTitle: "${cardDataTitle}", result: "${result}"`);
  }
  
  return result;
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

// Icon alignment - Converted to computed property for Vue reactivity
const getIconStyle = computed(() => {
  const defaultStyle = getDefaultIconStyle();
  const configStyle = props.config.iconStyle || {};
  const alignmentStyle = getAlignmentStyle(props.config.iconAlignment);
  const configWidth = props.config.iconWidth || configStyle.width;
  return {
    ...normalizeStyleObject(defaultStyle),
    ...normalizeStyleObject(configStyle),
    ...(configWidth && { width: toPx(configWidth) }),
    ...normalizeStyleObject(alignmentStyle)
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
    ...normalizeStyleObject(marginStyle),
    ...normalizeStyleObject({ alignItems, textAlign }),
    ...(configWidth && { width: toPx(configWidth) }),
    ...normalizeStyleObject(wrapperStyle),
    ...normalizeStyleObject(alignmentStyle)
  };
});

// Value alignment - Converted to computed property
const getValueStyle = computed(() => {
  const defaultStyle = getDefaultValueStyle();
  const configStyle = props.config.valueStyle || {};
  const alignmentStyle = getAlignmentStyle(props.config.valueAlignment);
  const configWidth = props.config.valueWidth || configStyle.width;
  return {
    ...normalizeStyleObject(defaultStyle),
    ...normalizeStyleObject(configStyle),
    ...(configWidth && { width: toPx(configWidth) }),
    ...normalizeStyleObject(alignmentStyle)
  };
});

// Title style (for individual title styling) - Converted to computed property
const getTitleStyle = computed(() => {
  const defaultStyle = getDefaultTitleStyle();
  const configStyle = props.config.titleStyle || {};
  return {
    ...normalizeStyleObject(defaultStyle),
    ...normalizeStyleObject(configStyle)
  };
});

// Subtitle style (for individual subtitle styling) - Converted to computed property
const getSubtitleStyle = computed(() => {
  const defaultStyle = getDefaultSubtitleStyle();
  const configStyle = props.config.subtitleStyle || {};
  return {
    ...normalizeStyleObject(defaultStyle),
    ...normalizeStyleObject(configStyle)
  };
});

// Description alignment - Converted to computed property
const getDescriptionStyle = computed(() => {
  const defaultStyle = getDefaultDescriptionStyle();
  const configStyle = props.config.descriptionStyle || {};
  const configWidth = props.config.descriptionWidth || configStyle.width;
  return {
    ...normalizeStyleObject(defaultStyle),
    ...normalizeStyleObject(configStyle),
    ...(configWidth && { width: toPx(configWidth) })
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
  will-change: filter, opacity;
}

.card-value-text {
  display: inline-block;
  transform-origin: center;
  will-change: transform;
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

/* Data change animations */
@keyframes data-change-pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.08);
  }
}

@keyframes data-change-highlight {
  0% {
    background-color: var(--dca-highlight-color, rgba(59, 130, 246, 0.30));
  }
  100% {
    background-color: transparent;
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
    transform: translateY(-5px);
    opacity: 0.5;
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}

.data-change-animation-pulse .card-value-text {
  animation: data-change-pulse var(--dca-duration, 500ms) var(--dca-easing, ease-out);
  animation-iteration-count: 1;
}

.data-change-animation-fade {
  animation: data-change-fade var(--dca-duration, 500ms) var(--dca-easing, ease-out);
  animation-iteration-count: 1;
}

.data-change-animation-slide {
  animation: data-change-slide var(--dca-duration, 500ms) var(--dca-easing, ease-out);
  animation-iteration-count: 1;
}

.data-change-animation-highlight {
  animation: data-change-highlight var(--dca-duration, 500ms) var(--dca-easing, ease-out);
  animation-iteration-count: 1;
}

</style>
