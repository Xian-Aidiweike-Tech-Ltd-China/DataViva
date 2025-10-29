<template>
  <div class="card-plugin" :style="getCardStyle()" @click="handleClick">
    <!-- Icon -->
    <div v-if="effectiveIcon" class="card-icon" :style="getIconStyle()">
      {{ effectiveIcon }}
    </div>
    
    <!-- Title and Subtitle wrapper -->
    <div class="card-title-wrapper" :style="getTitleWrapperStyle()">
      <div class="card-title" :style="getTitleStyle()">{{ effectiveTitle }}</div>
      <div v-if="effectiveSubtitle" class="card-subtitle" :style="getSubtitleStyle()">{{ effectiveSubtitle }}</div>
    </div>
    
    <!-- Value -->
    <div class="card-value" :style="getValueStyle()">{{ cardData.value || 'N/A' }}</div>
    
    <!-- Description -->
    <div v-if="cardData.description" class="card-description" :style="getDescriptionStyle()">{{ cardData.description }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CardConfig } from '../types';

const props = defineProps<{ config: CardConfig; data?: any; }>();

const cardData = computed(() => {
  let d = props.data || {};
  
  // Handle unified data format
  if (d && typeof d === 'object' && 'data' in d && Array.isArray(d.data) && d.data.length > 0) {
    d = d.data[0].value || d;
  }
  
  // Helper function to check if a value is explicitly set in config
  const isExplicitlySet = (value: any) => {
    return value !== undefined && value !== null;
  };
  
  // Check which fields are explicitly set in config - they should NEVER be overridden by data
  const hasStaticTitle = isExplicitlySet(props.config.title);
  const hasStaticIcon = isExplicitlySet(props.config.icon);
  const hasStaticSubtitle = isExplicitlySet(props.config.subtitle);
  
  // Only set up field mappings for fields that aren't static
  const nameField = hasStaticTitle ? undefined : (props.config.dataFormat?.nameField || props.config.dataBinding?.titleField);
  const iconField = hasStaticIcon ? undefined : (props.config.dataFormat?.iconField || props.config.dataBinding?.iconField);
  const subtitleField = hasStaticSubtitle ? undefined : (props.config.dataFormat?.subtitleField || props.config.dataBinding?.subtitleField);
  const valueField = props.config.dataFormat?.valueField || props.config.dataBinding?.valueField;
  const descriptionField = props.config.dataFormat?.descriptionField || props.config.dataBinding?.descriptionField;
  
  const result = {
    // Static config values take absolute priority - NEVER use data for these if set in config
    title: hasStaticTitle 
      ? props.config.title 
      : (nameField && d[nameField] !== undefined ? d[nameField] : 'Card Title'),
    icon: hasStaticIcon 
      ? props.config.icon 
      : (iconField && d[iconField] !== undefined ? d[iconField] : undefined),
    subtitle: hasStaticSubtitle 
      ? props.config.subtitle 
      : (subtitleField && d[subtitleField] !== undefined ? d[subtitleField] : undefined),
    value: valueField && d[valueField] !== undefined
      ? d[valueField]
      : (props.config.value !== undefined ? props.config.value : 'N/A'),
    description: descriptionField && d[descriptionField] !== undefined
      ? d[descriptionField] 
      : props.config.description,
  };
  
  return result;
});

const getCardStyle = () => {
  // Base card styles - layout mode determines overall structure
  const layout = props.config.layout || 'vertical';
  
  let containerStyle: any = {
    backgroundColor: 'rgba(255, 255, 255, 0.95)', 
    padding: '20px', 
    width: '100%', 
    height: '100%', 
    position: 'relative'
  };
  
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
  
  return {
    ...containerStyle,
    ...props.config.cardStyle 
  };
};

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

// Icon alignment
const getIconStyle = () => {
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
};

// Title wrapper alignment (only for positioning, not styling)
const getTitleWrapperStyle = () => {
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
};

// Value alignment
const getValueStyle = () => {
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
};

// Title style (for individual title styling)
const getTitleStyle = () => {
  const defaultStyle = getDefaultTitleStyle();
  const configStyle = props.config.titleStyle || {};
  return {
    ...defaultStyle,
    ...configStyle
  };
};

// Subtitle style (for individual subtitle styling)
const getSubtitleStyle = () => {
  const defaultStyle = getDefaultSubtitleStyle();
  const configStyle = props.config.subtitleStyle || {};
  return {
    ...defaultStyle,
    ...configStyle
  };
};

// Description alignment
const getDescriptionStyle = () => {
  const defaultStyle = getDefaultDescriptionStyle();
  const configStyle = props.config.descriptionStyle || {};
  const configWidth = props.config.descriptionWidth || configStyle.width;
  return {
    ...defaultStyle,
    ...configStyle,
    ...(configWidth && { width: configWidth })
  };
};
</script>

<style scoped>
.card-plugin { 
  box-sizing: border-box; 
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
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

</style>
