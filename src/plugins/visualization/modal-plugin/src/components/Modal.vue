<template>
  <Teleport to="#modal-root">
    <div
      v-if="isVisible"
      class="modal-overlay"
      :style="overlayStyles"
      @click="handleBackdropClick"
    >
      <div
        class="modal-container"
        :style="modalStyles"
        @click.stop
      >
        <!-- Header -->
        <div
          v-if="config.showHeader"
          class="modal-header"
          :style="headerStyles"
        >
          <div class="modal-title">{{ config.title }}</div>
          <button
            v-if="config.showCloseButton"
            class="modal-close-button"
            @click="handleClose"
          >
            ×
          </button>
        </div>

        <!-- Body -->
        <div
          class="modal-body"
          ref="bodyElement"
          :style="bodyStyles"
        >
          <!-- Child plugins will be rendered here programmatically -->
        </div>

        <!-- Footer -->
        <div
          v-if="config.showFooter && config.footerButtons"
          class="modal-footer"
          :style="footerStyles"
        >
          <button
            v-for="button in config.footerButtons"
            :key="button.id"
            :class="`modal-button modal-button-${button.type || 'default'}`"
            @click="handleFooterButtonClick(button)"
          >
            {{ button.label }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import type { ModalConfig } from '../types';

interface Props {
  config: ModalConfig;
  isOpen: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isOpen: false
});

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'footer-button-click', button: any): void;
}>();

const bodyElement = ref<HTMLElement | null>(null);

// Check if modal should be visible
const isVisible = computed(() => props.isOpen);

// Overlay styles
const overlayStyles = computed(() => {
  const backdrop = props.config.backdrop || { show: true, color: 'rgba(0, 0, 0, 0.5)', opacity: 0.5 };
  
  const baseStyles: Record<string, any> = {
    position: 'fixed',
    top: '0',
    left: '0',
    right: '0',
    bottom: '0',
    display: 'flex',
    alignItems: props.config.centered ? 'center' : 'flex-start',
    justifyContent: props.config.centered ? 'center' : 'flex-start',
    zIndex: String(props.config.zIndex || 1100),
    backgroundColor: backdrop.show ? backdrop.color || 'rgba(0, 0, 0, 0.5)' : 'transparent',
    padding: props.config.centered ? '20px' : '0'
  };

  // Apply custom overlay styles
  if (props.config.overlayStyle) {
    Object.assign(baseStyles, props.config.overlayStyle);
  }

  return baseStyles;
});

// Modal container styles
const modalStyles = computed(() => {
  const size = getSizeValues(props.config.size || { width: 'medium', height: 'auto' });
  const position = props.config.position || { x: 'center', y: 'center' };
  
  const styles: Record<string, any> = {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#ffffff',
    borderRadius: '8px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    maxWidth: size.maxWidth || '90vw',
    maxHeight: size.maxHeight || '90vh',
    width: size.width || 'auto',
    height: size.height || 'auto',
    minWidth: size.minWidth || '300px',
    minHeight: size.minHeight || '200px',
    overflow: 'hidden',
    boxSizing: 'border-box'
  };

  // Position adjustments
  if (position.x === 'left') {
    styles.marginRight = 'auto';
  } else if (position.x === 'right') {
    styles.marginLeft = 'auto';
  } else if (typeof position.x === 'number') {
    styles.left = `${position.x}px`;
  }

  if (position.y === 'top') {
    styles.marginBottom = 'auto';
    if (!props.config.centered) {
      styles.marginTop = '20px';
    }
  } else if (position.y === 'bottom') {
    styles.marginTop = 'auto';
    if (!props.config.centered) {
      styles.marginBottom = '20px';
    }
  } else if (typeof position.y === 'number') {
    styles.top = `${position.y}px`;
  }

  // Apply custom modal styles
  if (props.config.modalStyle) {
    Object.assign(styles, props.config.modalStyle);
  }

  return styles;
});

// Header styles
const headerStyles = computed(() => {
  const base: Record<string, any> = {
    padding: '16px 20px',
    borderBottom: '1px solid #e0e0e0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: '0'
  };

  if (props.config.headerStyle) {
    Object.assign(base, props.config.headerStyle);
  }

  return base;
});

// Body styles
const bodyStyles = computed(() => {
  const base: Record<string, any> = {
    flex: '1 1 auto',
    padding: '20px',
    overflow: 'auto',
    minHeight: '0'
  };

  if (props.config.bodyStyle) {
    Object.assign(base, props.config.bodyStyle);
  }

  return base;
});

// Footer styles
const footerStyles = computed(() => {
  const base: Record<string, any> = {
    padding: '16px 20px',
    borderTop: '1px solid #e0e0e0',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '8px',
    flexShrink: '0'
  };

  if (props.config.footerStyle) {
    Object.assign(base, props.config.footerStyle);
  }

  return base;
});

// Helper function to get size values
function getSizeValues(size: any): { width?: string; height?: string; maxWidth?: string; maxHeight?: string; minWidth?: string; minHeight?: string } {
  const sizeMap: Record<string, string> = {
    small: '400px',
    medium: '600px',
    large: '800px',
    full: '100%'
  };

  return {
    width: typeof size.width === 'string' && sizeMap[size.width] ? sizeMap[size.width] : size.width,
    height: typeof size.height === 'string' && sizeMap[size.height] ? sizeMap[size.height] : size.height,
    maxWidth: size.maxWidth,
    maxHeight: size.maxHeight,
    minWidth: size.minWidth,
    minHeight: size.minHeight
  };
}

// Handle backdrop click
function handleBackdropClick(event: MouseEvent) {
  if (props.config.backdrop?.closeOnClick && props.config.maskClosable && event.target === event.currentTarget) {
    emit('close');
  }
}

// Handle close button click
function handleClose() {
  if (props.config.closable) {
    emit('close');
  }
}

// Handle footer button click
function handleFooterButtonClick(button: any) {
  emit('footer-button-click', button);
  if (button.closeOnClick !== false) {
    emit('close');
  }
}

// ESC key handler
let escKeyHandler: ((e: KeyboardEvent) => void) | null = null;

watch(() => props.isOpen, (isOpen) => {
  if (isOpen && props.config.closeOnEsc && props.config.closable) {
    escKeyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && props.isOpen) {
        emit('close');
      }
    };
    document.addEventListener('keydown', escKeyHandler);
  } else if (escKeyHandler) {
    document.removeEventListener('keydown', escKeyHandler);
    escKeyHandler = null;
  }
}, { immediate: true });

onBeforeUnmount(() => {
  if (escKeyHandler) {
    document.removeEventListener('keydown', escKeyHandler);
  }
});

// Expose body element for child plugin rendering
defineExpose({
  bodyElement
});
</script>

<style scoped>
.modal-overlay {
  animation: fade-in 0.3s ease-in-out;
}

.modal-container {
  animation: slide-in 0.3s ease-in-out;
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slide-in {
  from {
    transform: translateY(-20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.modal-header {
  user-select: none;
}

.modal-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.modal-close-button {
  background: none;
  border: none;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
  color: #666;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s;
}

.modal-close-button:hover {
  color: #333;
}

.modal-body {
  color: #333;
}

.modal-footer {
  gap: 8px;
}

.modal-button {
  padding: 8px 16px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background: #ffffff;
  cursor: pointer;
  transition: all 0.2s;
}

.modal-button-primary {
  background: #1890ff;
  color: #ffffff;
  border-color: #1890ff;
}

.modal-button-primary:hover {
  background: #40a9ff;
  border-color: #40a9ff;
}

.modal-button-default:hover {
  background: #fafafa;
}
</style>

