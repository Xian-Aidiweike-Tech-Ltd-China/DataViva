/**
 * Modal Plugin Type Definitions
 */

/**
 * Modal position configuration
 */
export interface ModalPosition {
  /** Horizontal position: 'left' | 'center' | 'right' | number (px) */
  x?: 'left' | 'center' | 'right' | number;
  /** Vertical position: 'top' | 'center' | 'bottom' | number (px) */
  y?: 'top' | 'center' | 'bottom' | number;
}

/**
 * Modal size configuration
 */
export interface ModalSize {
  /** Width: 'auto' | 'small' | 'medium' | 'large' | 'full' | string (CSS value) */
  width?: 'auto' | 'small' | 'medium' | 'large' | 'full' | string;
  /** Height: 'auto' | 'small' | 'medium' | 'large' | 'full' | string (CSS value) */
  height?: 'auto' | 'small' | 'medium' | 'large' | 'full' | string;
  /** Max width */
  maxWidth?: string;
  /** Max height */
  maxHeight?: string;
  /** Min width */
  minWidth?: string;
  /** Min height */
  minHeight?: string;
}

/**
 * Modal animation configuration
 */
export interface ModalAnimation {
  /** Animation type */
  type?: 'fade' | 'slide' | 'zoom' | 'bounce' | 'none';
  /** Animation duration in ms */
  duration?: number;
  /** Animation easing */
  easing?: string;
}

/**
 * Modal backdrop configuration
 */
export interface ModalBackdrop {
  /** Show backdrop */
  show?: boolean;
  /** Backdrop color */
  color?: string;
  /** Backdrop opacity (0-1) */
  opacity?: number;
  /** Hide backdrop on click to close modal */
  closeOnClick?: boolean;
}

/**
 * Child plugin configuration for modal content
 */
export interface ModalChildPluginConfig {
  /** Child plugin ID */
  id: string;
  /** Plugin type to render */
  pluginId: string;
  /** Plugin configuration */
  config?: any;
  /** Data source configuration */
  dataSource?: any;
  /** Position within modal (for absolute layouts) */
  position?: {
    x?: number;
    y?: number;
    w?: number;
    h?: number;
  };
  /** Grid positioning (for grid layouts) */
  gridColumn?: { start: number; end: number };
  gridRow?: { start: number; end: number };
}

/**
 * Modal layout configuration
 */
export interface ModalLayout {
  /** Layout type */
  type?: 'flex' | 'grid' | 'absolute';
  /** Flex direction (for flex layout) */
  direction?: 'row' | 'column';
  /** Gap between items */
  gap?: number;
  /** Justify content (for flex layout) */
  justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
  /** Align items (for flex layout) */
  alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
  /** Grid columns (for grid layout) */
  gridColumns?: number;
  /** Grid rows (for grid layout) */
  gridRows?: number;
}

/**
 * Modal configuration interface
 */
export interface ModalConfig {
  /** Modal title */
  title?: string;
  /** Show header */
  showHeader?: boolean;
  /** Show footer */
  showFooter?: boolean;
  /** Footer buttons configuration */
  footerButtons?: Array<{
    id: string;
    label: string;
    type?: 'primary' | 'secondary' | 'danger' | 'default';
    action?: string; // Event to emit on click
    closeOnClick?: boolean;
  }>;
  /** Modal position */
  position?: ModalPosition;
  /** Modal size */
  size?: ModalSize;
  /** Animation configuration */
  animation?: ModalAnimation;
  /** Backdrop configuration */
  backdrop?: ModalBackdrop;
  /** Close modal on ESC key */
  closeOnEsc?: boolean;
  /** Show close button in header */
  showCloseButton?: boolean;
  /** Z-index */
  zIndex?: number;
  /** Modal content layout */
  layout?: ModalLayout;
  /** Child plugins */
  children?: ModalChildPluginConfig[];
  /** Custom header styles */
  headerStyle?: Record<string, any>;
  /** Custom body styles */
  bodyStyle?: Record<string, any>;
  /** Custom footer styles */
  footerStyle?: Record<string, any>;
  /** Custom modal container styles */
  modalStyle?: Record<string, any>;
  /** Custom overlay styles */
  overlayStyle?: Record<string, any>;
  /** Center modal vertically and horizontally */
  centered?: boolean;
  /** Closable (can be closed) */
  closable?: boolean;
  /** Mask (backdrop) closable */
  maskClosable?: boolean;
  /** Destroy on close (remove from DOM) */
  destroyOnClose?: boolean;
  /** Modal ID for programmatic control */
  modalId?: string;
}

