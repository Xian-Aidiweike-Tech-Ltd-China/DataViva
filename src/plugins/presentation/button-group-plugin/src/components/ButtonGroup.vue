<template>
  <div
    :class="['button-group-container', `layout-${config.layout?.type || 'horizontal'}`]"
    :style="containerStyleComputed"
  >
    <n-button
      v-for="button in visibleButtons"
      :key="button.id"
      :disabled="button.disabled"
      :size="button.buttonStyle?.size || 'medium'"
      :type="button.buttonStyle?.type || 'default'"
      :dashed="button.buttonStyle?.variant === 'dashed'"
      :text="button.buttonStyle?.variant === 'text'"
      :round="button.buttonStyle?.shape === 'round'"
      :circle="button.buttonStyle?.shape === 'circle'"
      :hong="isActive(button.id)"
      :style="getButtonStyle(button)"
      @click="handleButtonClick(button)"
      class="button-group-button"
    >
      <template v-if="button.icon">
        <span :style="getIconStyle(button)">{{ button.icon }}</span>
      </template>
      {{ button.label }}
    </n-button>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { NButton } from 'naive-ui';
import type { ButtonGroupConfig, ButtonConfig } from '../types';

interface Props {
  config: ButtonGroupConfig;
  activeButtonId?: string;
}

const props = withDefaults(defineProps<Props>(), {
  activeButtonId: ''
});

const emit = defineEmits<{
  (event: 'button-click', button: ButtonConfig): void;
  (event: 'custom-event', eventName: string, data: any): void;
}>();

const localActiveButtonId = ref<string>(props.activeButtonId || props.config.activeButtonId || '');

// Filter visible buttons
const visibleButtons = computed(() => {
  return props.config.buttons.filter(button => button.visible !== false);
});

// Container style computation
const containerStyleComputed = computed(() => {
  const rawGap = props.config.layout?.gap;
  const resolvedGap =
    rawGap === 0
      ? '0px'
      : typeof rawGap === 'number'
        ? `${rawGap}px`
        : (rawGap ?? '8px');

  const style: any = {
    display: 'flex',
    flexDirection: props.config.layout?.direction || 'row',
    gap: resolvedGap,
    flexWrap: props.config.layout?.wrap ? 'wrap' : 'nowrap',
    justifyContent: props.config.alignment?.horizontal || 'flex-start',
    alignItems: props.config.alignment?.vertical || 'center',
    ...props.config.containerStyle
  };
  
  return style;
});

// Check if button is active
function isActive(buttonId: string): boolean {
  if (!props.config.enableActiveState) return false;
  return localActiveButtonId.value === buttonId;
}

// Computed property for button styles - cached and only recalculated when dependencies change
const buttonStyles = computed(() => {
  const stylesMap = new Map<string, any>();
  
  visibleButtons.value.forEach(button => {
    if (!button.buttonStyle) {
      stylesMap.set(button.id, {});
      return;
    }
    
    const style: any = {};
    const active = isActive(button.id);
    
    // Apply custom colors
    if (button.buttonStyle.color && !active) {
      style.backgroundColor = button.buttonStyle.color;
    }
    if (button.buttonStyle.activeColor && active) {
      style.backgroundColor = button.buttonStyle.activeColor;
    }
    
    if (button.buttonStyle.textColor && !active) {
      style.color = button.buttonStyle.textColor;
    }
    if (button.buttonStyle.activeTextColor && active) {
      style.color = button.buttonStyle.activeTextColor;
    }
    
    if (button.buttonStyle.borderColor && !active) {
      style.borderColor = button.buttonStyle.borderColor;
    }
    if (button.buttonStyle.activeBorderColor && active) {
      style.borderColor = button.buttonStyle.activeBorderColor;
    }
    
    // Apply other styles
    if (button.buttonStyle.padding) style.padding = button.buttonStyle.padding;
    if (button.buttonStyle.fontSize) style.fontSize = button.buttonStyle.fontSize;
    if (button.buttonStyle.fontWeight) style.fontWeight = button.buttonStyle.fontWeight;
    if (button.buttonStyle.borderRadius) style.borderRadius = button.buttonStyle.borderRadius;
    
    // Box shadow
    if (active && button.buttonStyle.activeBoxShadow) {
      style.boxShadow = button.buttonStyle.activeBoxShadow;
    } else if (!active && button.buttonStyle.boxShadow) {
      style.boxShadow = button.buttonStyle.boxShadow;
    }
    
    stylesMap.set(button.id, style);
  });
  
  return stylesMap;
});

// Computed property for icon styles - cached and only recalculated when dependencies change
const iconStyles = computed(() => {
  const stylesMap = new Map<string, any>();
  
  visibleButtons.value.forEach(button => {
    if (!button.buttonStyle?.iconColor) {
      stylesMap.set(button.id, {});
      return;
    }
    
    stylesMap.set(button.id, {
      marginRight: '4px',
      fontSize: button.buttonStyle.iconSize || '16px',
      color: button.buttonStyle.iconColor
    });
  });
  
  return stylesMap;
});

// Get button style - now just retrieves from cached computed property
function getButtonStyle(button: ButtonConfig): any {
  return buttonStyles.value.get(button.id) || {};
}

// Get icon style - now just retrieves from cached computed property
function getIconStyle(button: ButtonConfig): any {
  return iconStyles.value.get(button.id) || {};
}

// Handle button click
function handleButtonClick(button: ButtonConfig) {
  if (button.disabled) return;
  
  // Update active state if enabled
  if (props.config.enableActiveState) {
    localActiveButtonId.value = button.id;
  }
  
  // Emit button-click event
  emit('button-click', button);

  const anyButton = button as any;
  const effectiveAction = anyButton.action || (anyButton.emitEvent || anyButton.eventName ? 'event' : anyButton.target ? 'navigate' : anyButton.customHandler ? 'custom' : 'callback');
  const effectiveEventName = anyButton.eventName || anyButton.emitEvent;
  
  // Handle different action types
  switch (effectiveAction) {
    case 'event':
      if (effectiveEventName) {
        emit('custom-event', effectiveEventName, {
          buttonId: button.id,
          label: button.label,
          timestamp: Date.now()
        });
      }
      break;
      
    case 'navigate':
      if (button.target) {
        emit('custom-event', 'navigate', {
          target: button.target,
          buttonId: button.id
        });
      }
      break;
      
    case 'custom':
      if (button.customHandler) {
        emit('custom-event', button.customHandler, {
          buttonId: button.id,
          label: button.label
        });
      }
      break;
      
    case 'callback':
      // Callback will be handled by parent
      emit('custom-event', 'callback', {
        buttonId: button.id,
        label: button.label
      });
      break;
  }
}
</script>

<style scoped>
.button-group-container {
  width: 100%;
  height: 100%;
}

.button-group-button {
  transition: all 0.3s ease;
}

.button-group-button:hover {
  transform: translateY(-1px);
}
</style>

