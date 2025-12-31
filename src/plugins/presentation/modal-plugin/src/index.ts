import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';
import { getDefaultModalConfig, modalInternalDefaults } from './config/defaults';
import { normalizeModalConfig } from './utils';
import { themeRegistry } from '@/utils/theme-registry';
import getModalThemeContribution from '../theme-contribution';

themeRegistry.registerThemeContributor(PLUGIN_METADATA.id, getModalThemeContribution);

type CssLength = string | number;

interface ModalSize {
  width?: CssLength;
  height?: CssLength;
  minWidth?: CssLength;
  minHeight?: CssLength;
  maxWidth?: CssLength;
  maxHeight?: CssLength;
}

interface ModalPosition {
  x?: number | 'center';
  y?: number | 'center';
  initialX?: number;
  initialY?: number;
  bounds?: 'viewport' | { top?: number; left?: number; right?: number; bottom?: number } | string;
  snap?: number;
}

interface ModalBackdrop {
  show?: boolean;
  color?: string;
  opacity?: number;
  closeOnClick?: boolean;
  blur?: number;
}

// @ts-ignore - Interface kept for potential future use
interface ModalAnimation {
  type?: 'none' | 'fade' | 'scale' | 'slide';
  direction?: 'up' | 'down' | 'left' | 'right';
  duration?: number;
  easing?: string;
}

interface ModalLayout {
  type?: 'flex' | 'grid' | 'absolute';
  direction?: 'row' | 'column';
  gap?: number;
  justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
  // Grid layout options
  gridColumns?: number;
  gridRows?: number;
}

interface ChildPluginConfig {
  id?: string;
  pluginId: string;
  config?: any;
  dataSource?: any;
  // Grid positioning
  gridColumn?: { start: number; end: number };
  gridRow?: { start: number; end: number };
  // Absolute positioning (preferred, matches panel plugin)
  absolute?: {
    top?: string | number;
    left?: string | number;
    right?: string | number;
    bottom?: string | number;
    width?: string | number;
    height?: string | number;
    zIndex?: number;
  };
  // Legacy position property (for backward compatibility)
  position?: {
    top?: string | number;
    left?: string | number;
    right?: string | number;
    bottom?: string | number;
    width?: string | number;
    height?: string | number;
    zIndex?: number;
  };
  // Flex positioning (for flex layout)
  flex?: {
    order?: number;
    flex?: string;
    alignSelf?: string;
  };
  showEvent?: string; // Event name that shows this child
  hideEvent?: string; // Event name that hides this child
  visible?: boolean; // Default visibility state
}

interface ChildPluginInstance {
  pluginId: string;
  instanceId: string;
  basePluginType: string;
  instance: any;
  config: ChildPluginConfig;
  container: HTMLElement;
  dataSourceCallback?: () => void;
  visible: boolean; // Current visibility state
}

export interface ModalConfig {
  modalId: string;
  open?: boolean;
  title?: string;
  showHeader?: boolean;
  showCloseButton?: boolean;
  size?: ModalSize;
  mode?: 'fixed' | 'draggable';
  position?: ModalPosition;
  backdrop?: ModalBackdrop;
  closeOnEsc?: boolean;
  closable?: boolean;
  zIndex?: number;
  className?: string;
  style?: Record<string, string | number>;
  overlayClassName?: string;
  overlayStyle?: Record<string, string | number>;
  // Unified styles container (preferred)
  styles?: {
    containerStyles?: Record<string, any>;
    headerStyles?: Record<string, any>;
    contentStyles?: Record<string, any>;
    footerStyles?: Record<string, any>;
    backdropStyles?: Record<string, any>;
  };
  // Legacy style fields (kept for backward compatibility + theme contributions)
  containerStyle?: Record<string, any>;
  headerStyle?: Record<string, any>;
  contentStyle?: Record<string, any>;
  footerStyle?: Record<string, any>;
  backdropStyle?: Record<string, any>;
  aria?: {
    label?: string;
    labelledby?: string;
    describedby?: string;
    role?: 'dialog' | 'alertdialog';
  };
  footer?: {
    show?: boolean;
    align?: 'start' | 'center' | 'end' | 'space-between';
  };
  // Layout for children
  layout?: ModalLayout;
  // Events to listen for
  openEventName?: string;   // e.g., 'open-modal-1'
  closeEventName?: string;  // e.g., 'close-modal-1'
  // Children plugins
  children?: ChildPluginConfig[];
}

// Use defaults from config/defaults.ts
const DEFAULT_CONFIG = getDefaultModalConfig();

function toPx(val?: CssLength): string | undefined {
  if (val === undefined) return undefined;
  return typeof val === 'number' ? `${val}px` : val;
}

function applyStyleObject(el: HTMLElement | null, style?: Record<string, any>): void {
  if (!el || !style) return;
  Object.entries(style).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    (el.style as any)[k] = String(v);
  });
}

// Global registry to track which modals are opening for each event name
// This prevents multiple modals with the same openEventName from opening simultaneously
const openingModals = new Map<string, Set<string>>(); // eventName -> Set of instanceIds

export default class ModalPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  private config: ModalConfig = { ...DEFAULT_CONFIG, modalId: 'modal' } as ModalConfig;
  private overlayEl: HTMLDivElement | null = null;
  private modalEl: HTMLDivElement | null = null;
  private headerEl: HTMLDivElement | null = null;
  private bodyEl: HTMLDivElement | null = null;
  private footerEl: HTMLDivElement | null = null;
  private closeBtn: HTMLButtonElement | null = null;
  private closeBtnHandler: ((e: MouseEvent) => void) | null = null;
  private dragState: { startX: number; startY: number; origLeft: number; origTop: number; dragging: boolean } | null = null;
  private dragHandlers: { onPointerDown?: (e: PointerEvent) => void; onPointerMove?: (e: PointerEvent) => void; onPointerUp?: () => void } | null = null;
  private lastActiveEl: Element | null = null;
  private childPlugins: ChildPluginInstance[] = [];
  private lastOpenEntityData: any = null;
  private eventUnsubscribers: (() => void)[] = [];
  private isOpening: boolean = false;
  private isClosing: boolean = false;
  private overlayClickHandler: ((e: MouseEvent) => void) | null = null;
  private subscriptionsSetup: boolean = false;
  private lastOpenEventName: string | null = null;

  async initialize(config?: any): Promise<void> {
    // Rebuild defaults each time to avoid accidental shared references
    const normalizedConfig = normalizeModalConfig(config);
    this.config = normalizeModalConfig({ ...(this.config || {}), ...getDefaultModalConfig(), ...normalizedConfig }) as ModalConfig;
    // Don't set up event subscriptions here - let render() handle it
    // This prevents duplicate subscriptions if initialize() and render() are both called
  }

  async render(container: HTMLElement, _data: any, config?: any): Promise<void> {
    this.container = container;
    if (config) {
      // Preserve the id from config if it exists (this is the unique instance ID from dashboard JSON)
      const instanceId = (config as any).id;
      const normalizedConfig = normalizeModalConfig(config);
      this.config = normalizeModalConfig({ ...this.config, ...normalizedConfig }) as ModalConfig;
      // Ensure id is preserved in config for instance identification
      if (instanceId && !(this.config as any).id) {
        (this.config as any).id = instanceId;
      }
    }
    
    // Only re-setup event subscriptions if openEventName changed or subscriptions not set up
    // This prevents duplicate subscriptions when render() is called multiple times
    const defaultEventKey = ((this.config as any).id || this.config.modalId);
    const currentOpenEventName = this.config.openEventName || `open-modal-${defaultEventKey}`;
    if (currentOpenEventName !== this.lastOpenEventName || !this.subscriptionsSetup) {
      this.setupEventSubscriptions();
      this.lastOpenEventName = currentOpenEventName;
    }

    // Render into #modal-root layer
    const portal = document.getElementById('modal-root');
    if (!portal) throw new Error('Modal root element #modal-root not found');

    // Create overlay if needed
    if (!this.overlayEl) {
      this.overlayEl = document.createElement('div');
      this.overlayEl.className = `modal-overlay${this.config.overlayClassName ? ` ${this.config.overlayClassName}` : ''}`;
      this.overlayEl.style.position = 'fixed';
      this.overlayEl.style.inset = '0';
      this.overlayEl.style.display = this.config.open ? 'flex' : 'none';
      portal.appendChild(this.overlayEl);
      if (this.config.backdrop?.show !== false) {
        this.applyOverlayStyle();
      }
      // Remove old overlay click handler if it exists
      if (this.overlayClickHandler) {
        this.overlayEl.removeEventListener('click', this.overlayClickHandler);
      }
      
      // Use click instead of mousedown to avoid interference with close button
      this.overlayClickHandler = (e: MouseEvent) => {
        if (!this.config.closable) return;
        if (!(this.config.backdrop?.closeOnClick ?? modalInternalDefaults.backdropCloseOnClick)) return;
        
        // Get the actual target element
        const target = e.target as Node;
        
        // Don't close if clicking on the modal or any of its children (including close button)
        if (this.modalEl && this.modalEl.contains(target)) {
          return; // Click was on modal or its children, don't close
        }
        
        // Only close if clicking directly on the overlay itself
        if (target === this.overlayEl) {
          this.close();
        }
      };
      
      this.overlayEl.addEventListener('click', this.overlayClickHandler);
    }

      // Create modal element (only once)
      if (!this.modalEl) {
        this.modalEl = document.createElement('div');
        this.modalEl.className = `modal${this.config.className ? ` ${this.config.className}` : ''}`;
        this.modalEl.setAttribute('role', this.config.aria?.role || 'dialog');
        this.modalEl.setAttribute('aria-modal', 'true');
        if (this.config.aria?.label) this.modalEl.setAttribute('aria-label', this.config.aria.label);
        if (this.config.aria?.labelledby) this.modalEl.setAttribute('aria-labelledby', this.config.aria.labelledby);
        if (this.config.aria?.describedby) this.modalEl.setAttribute('aria-describedby', this.config.aria.describedby);
        this.modalEl.style.position = 'fixed';
        this.modalEl.style.zIndex = String((this.config.zIndex || 2000) + 1);
        this.modalEl.style.pointerEvents = 'all';
        this.modalEl.tabIndex = -1;
        // Set modal as flex column container - this is crucial for proper scrolling
        this.modalEl.style.display = 'flex';
        this.modalEl.style.flexDirection = 'column';
        this.modalEl.style.overflow = 'hidden'; // Prevent modal itself from scrolling

      // Header
      if (this.config.showHeader !== false) {
        // Only create header if it doesn't exist
        if (!this.headerEl) {
          this.headerEl = document.createElement('div');
          this.headerEl.className = 'modal-header';
          // Header should not shrink and should be fixed height
          this.headerEl.style.flexShrink = '0';
          // Set grab cursor for draggable modals (use !important to override any CSS)
          if (this.config.mode === 'draggable') {
            this.headerEl.style.setProperty('cursor', 'grab', 'important');
          }
          const titleEl = document.createElement('div');
          titleEl.className = 'modal-title';
          titleEl.textContent = this.config.title || '';
          this.headerEl.appendChild(titleEl);
          
          if (this.config.showCloseButton !== false && this.config.closable !== false) {
            // Only create close button if it doesn't exist
            if (!this.closeBtn) {
              this.closeBtn = document.createElement('button');
              this.closeBtn.className = 'modal-close';
              this.closeBtn.type = 'button';
              this.closeBtn.textContent = '×';
              this.closeBtn.setAttribute('aria-label', 'Close');
              this.headerEl.appendChild(this.closeBtn);
              
              // Create handler function ONCE when button is created
              // Use arrow function to preserve 'this' context
              this.closeBtnHandler = (e: MouseEvent) => {
                // In capture phase, currentTarget is the element the listener is attached to (our close button)
                // Only process if this handler is attached to our close button
                if (e.currentTarget !== this.closeBtn) {
                  return; // Not our button, ignore
                }
                
                // Check if this modal is actually visible - if not, ignore the click
                if (!this.overlayEl || this.overlayEl.style.display === 'none') {
                  // Modal is not visible, ignore click
                  return;
                }
                
                // Prevent duplicate execution
                if (this.isClosing) {
                  e.preventDefault();
                  e.stopPropagation();
                  e.stopImmediatePropagation();
                  return;
                }
                
                // Stop all event propagation to prevent other handlers from firing
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                
                this.isClosing = true;
                
                // Immediately hide the modal
                if (this.overlayEl) {
                  this.overlayEl.style.display = 'none';
                }
                this.config.open = false;
                
                // restore focus
                if (this.lastActiveEl instanceof HTMLElement) {
                  try { this.lastActiveEl.focus(); } catch {}
                }
                
                // Reset flag after a short delay
                setTimeout(() => {
                  this.isClosing = false;
                }, 100);
              };
              
              // Attach handler ONCE when button is created
              // Use capture phase to ensure our handler runs first
              this.closeBtn.addEventListener('click', this.closeBtnHandler, true);
            }
            // If button already exists, don't re-attach the handler
            // The handler is already attached from when the button was created
          }
          this.modalEl.appendChild(this.headerEl);
        } else {
          // Update title if header already exists
          const titleEl = this.headerEl.querySelector('.modal-title');
          if (titleEl) {
            titleEl.textContent = this.config.title || '';
          }
        }
      }
      
      // Also set cursor on modal element itself if draggable and no header
      if (this.config.mode === 'draggable' && !this.headerEl) {
        this.modalEl.style.setProperty('cursor', 'grab', 'important');
      }

      // Body (child plugins are rendered into container)
      this.bodyEl = document.createElement('div');
      this.bodyEl.className = 'modal-body';
      // Body should take remaining space and scroll when content overflows
      this.bodyEl.style.cssText = `
        padding: 16px;
        overflow-y: auto;
        overflow-x: hidden;
        flex: 1 1 0%;
        min-height: 0;
        width: 100%;
        box-sizing: border-box;
      `;
      // Use container as the children container
      // Apply layout configuration (default to flex column if not specified)
      const layout = this.config.layout || { type: 'flex', direction: 'column', gap: 16 };
      
      // Setup container with layout-specific styles (simplified approach)
      if (layout.type === 'grid') {
        this.setupContainer(container, {
          display: 'grid',
          gridTemplateColumns: `repeat(${layout.gridColumns || 2}, 1fr)`,
          gridTemplateRows: `repeat(${layout.gridRows || 2}, 1fr)`,
          gap: `${layout.gap || 16}px`
        });
      } else if (layout.type === 'absolute') {
        this.setupContainer(container, {
          position: 'relative'
        });
      } else {
        // Default to flex layout
        const flexDirection = layout.direction || 'column';
        const customStyles: Record<string, string> = {
          display: 'flex',
          flexDirection: flexDirection,
          gap: `${layout.gap || 16}px`
        };
        if (layout.justifyContent) customStyles.justifyContent = layout.justifyContent;
        if (layout.alignItems) customStyles.alignItems = layout.alignItems;
        this.setupContainer(container, customStyles);
      }
      this.bodyEl.appendChild(container);
      this.modalEl.appendChild(this.bodyEl);

      // Footer (optional, empty host)
      if (this.config.footer?.show) {
        this.footerEl = document.createElement('div');
        this.footerEl.className = 'modal-footer';
        // Footer should not shrink and should be fixed height
        this.footerEl.style.flexShrink = '0';
        if (this.config.footer.align) {
          const map: Record<string, string> = {
            'start': 'flex-start', 'center': 'center', 'end': 'flex-end', 'space-between': 'space-between'
          };
          (this.footerEl.style as any).justifyContent = map[this.config.footer.align] || 'flex-end';
        }
        this.modalEl.appendChild(this.footerEl);
      }

      this.overlayEl!.appendChild(this.modalEl);
      
      // Render children if any (only on first creation)
      if (this.config.children && this.config.children.length > 0) {
        await this.renderChildPlugins(container);
      }
    } else {
      // Modal already exists, check if we need to render children
      if (this.config.children && this.config.children.length > 0 && this.childPlugins.length === 0 && this.container) {
        await this.renderChildPlugins(this.container);
      }
    }

    this.applyModalStyleAndPosition();
    this.applyAnimation(true);
    this.attachKeyboardHandlers();
    if (this.config.mode === 'draggable') this.enableDragging();

    // Initial open/close state
    if (this.config.open) {
      this.open().catch(err => {
        console.error(`[${this.metadata.id}] Error opening modal:`, err);
      });
    } else {
      this.hide();
    }
  }

  async update(_data: any, config?: any): Promise<void> {
    // Only update config if explicitly provided - preserve existing styling during data-only refreshes (simplified approach)
    const previousChildren = this.config.children ? [...this.config.children] : [];
    if (!this.shouldPreserveConfig(config)) {
      // Merge config with data source defaults (simplified approach)
      const normalizedInput = normalizeModalConfig(config);
      const mergedConfig = this.mergeConfig(normalizedInput);
      this.config = normalizeModalConfig({ ...this.config, ...mergedConfig }) as ModalConfig;
    }
    
    // Check if children changed and re-render if needed
    const childrenChanged = JSON.stringify(previousChildren) !== JSON.stringify(this.config.children || []);
    if (childrenChanged && this.config.children && this.config.children.length > 0 && this.container) {
      // Clear existing children
      for (const child of this.childPlugins) {
        try {
          const { renderEngine } = await import('@/core/render-engine');
          await renderEngine.destroy(child.pluginId);
          if (child.container.parentNode) {
            child.container.parentNode.removeChild(child.container);
          }
          if (child.dataSourceCallback) {
            child.dataSourceCallback();
          }
        } catch (error) {
          console.error(`[${this.metadata.id}] Error destroying child plugin ${child.instanceId}:`, error);
        }
      }
      this.childPlugins = [];
      
      // Render new children
      await this.renderChildPlugins(this.container);
    }
    
    this.applyOverlayStyle();
    this.applyModalStyleAndPosition();
    if (this.config.open) {
      this.open().catch(err => {
        console.error(`[${this.metadata.id}] Error opening modal:`, err);
      });
    } else {
      this.hide();
    }
  }

  resize(): void {
    // Re-center if fixed and using center
    if (this.config.mode === 'fixed') {
      this.applyModalStyleAndPosition();
    }
  }

  setTheme(theme: string | object): void {
    this.theme = theme;
  }

  async destroy(): Promise<void> {
    this.teardownEventSubscriptions();
    // Destroy child plugins
    const { renderEngine } = await import('@/core/render-engine');
    for (const child of this.childPlugins) {
      try {
        await renderEngine.destroy(child.pluginId);
        if (child.container.parentNode) {
          child.container.parentNode.removeChild(child.container);
        }
        if (child.dataSourceCallback) {
          child.dataSourceCallback();
        }
      } catch (error) {
        console.error(`[${this.metadata.id}] Error destroying child plugin ${child.instanceId}:`, error);
      }
    }
    this.childPlugins = [];
    
    this.teardownEventSubscriptions();
    this.detachKeyboardHandlers();
    
    // Remove close button listener if it exists
    if (this.closeBtn && this.closeBtnHandler) {
      this.closeBtn.removeEventListener('click', this.closeBtnHandler, true);
    }
    
    // Remove overlay click handler if it exists
    if (this.overlayEl && this.overlayClickHandler) {
      this.overlayEl.removeEventListener('click', this.overlayClickHandler);
    }
    
    if (this.modalEl && this.modalEl.parentElement) this.modalEl.parentElement.removeChild(this.modalEl);
    if (this.overlayEl && this.overlayEl.parentElement) this.overlayEl.parentElement.removeChild(this.overlayEl);
    this.modalEl = null;
    this.overlayEl = null;
    this.headerEl = null;
    this.bodyEl = null;
    this.footerEl = null;
    this.closeBtn = null;
    this.closeBtnHandler = null;
    this.overlayClickHandler = null;
    this.dragState = null;
  }

  // --- Internal helpers ---
  private async open(): Promise<void> {
    if (!this.overlayEl || !this.modalEl) return;
    
    // Ensure child plugins are rendered before showing modal
    // This prevents showing "Loading plugin" when modal opens for the first time
    if (this.config.children && this.config.children.length > 0 && this.childPlugins.length === 0 && this.container) {
      try {
        // Child plugins not rendered yet, render them now before opening
        await this.renderChildPlugins(this.container);
      } catch (err) {
        console.error(`[${this.metadata.id}] Error rendering child plugins before opening modal:`, err);
        // Still show modal even if child plugins fail
      }
    }
    
    this.lastActiveEl = document.activeElement;
    this.overlayEl.style.display = 'flex';
    // Recalculate position when opening to ensure proper centering
    // Use requestAnimationFrame to ensure DOM has updated
    requestAnimationFrame(() => {
      this.applyModalStyleAndPosition();
      this.modalEl?.focus();
    });
  }

  private hide(): void {
    if (!this.overlayEl) return;
    this.overlayEl.style.display = 'none';
  }

  private close(): void {
    if (!this.config.closable) return;
    // Prevent multiple close calls
    if (this.overlayEl && this.overlayEl.style.display === 'none') {
      return; // Already closed
    }
    this.config.open = false;
    this.hide();
    // restore focus
    if (this.lastActiveEl instanceof HTMLElement) {
      try { this.lastActiveEl.focus(); } catch {}
    }
  }

  private applyOverlayStyle(): void {
    if (!this.overlayEl) return;
    const backdrop = this.config.backdrop ?? {};
    const color = backdrop.color ?? modalInternalDefaults.backdropColor;
    this.overlayEl.style.zIndex = String(this.config.zIndex ?? modalInternalDefaults.zIndex);
    
    // Apply overlayStyle first if it exists
    if (this.config.overlayStyle) {
      Object.entries(this.config.overlayStyle).forEach(([k, v]) => (this.overlayEl!.style as any)[k] = String(v));
    }

    // Apply unified/legacy backdrop styles
    applyStyleObject(this.overlayEl, (this.config as any).backdropStyle);
    
    // Check if overlayStyle is set in config or if modal is draggable
    const hasOverlayStyle = this.config.overlayStyle && Object.keys(this.config.overlayStyle).length > 0;
    const isDraggable = this.config.mode === 'draggable';
    
    if (hasOverlayStyle || isDraggable) {
      // Set overlay background to "none" and pointer-events to "none"
      this.overlayEl.style.background = 'none';
      this.overlayEl.style.pointerEvents = 'none';
    } else {
      // Default: overlay blocks events (pointer-events defaults to 'auto')
      // Don't set opacity by default (no opacity: 0.5)
      this.overlayEl.style.pointerEvents = 'auto';
      if (backdrop.color) {
        this.overlayEl.style.backgroundColor = color;
      }
      if (backdrop.opacity !== undefined) {
        this.overlayEl.style.opacity = String(backdrop.opacity);
      }
    }
    
    if (backdrop.blur) {
      (this.overlayEl.style as any).backdropFilter = `blur(${backdrop.blur}px)`;
    }
  }

  private applyModalStyleAndPosition(): void {
    if (!this.modalEl) return;
    const size = this.config.size || {};
    const style = this.config.style || {};
    const px = (v?: CssLength) => toPx(v) ?? '';
    this.modalEl.style.width = px(size.width) || '';
    this.modalEl.style.height = px(size.height) || '';
    this.modalEl.style.maxWidth = px(size.maxWidth) || '90vw';
    this.modalEl.style.maxHeight = px(size.maxHeight) || '90vh';
    this.modalEl.style.minWidth = px(size.minWidth) || '';
    this.modalEl.style.minHeight = px(size.minHeight) || '';
    Object.entries(style).forEach(([k, v]) => (this.modalEl!.style as any)[k] = String(v));
    // Always ensure modal has pointer-events: all
    this.modalEl.style.pointerEvents = 'all';

    // Apply unified/legacy modal container styles
    applyStyleObject(this.modalEl, (this.config as any).containerStyle);

    // Apply section styles if present
    applyStyleObject(this.headerEl, (this.config as any).headerStyle);
    applyStyleObject(this.bodyEl, (this.config as any).contentStyle);
    applyStyleObject(this.footerEl, (this.config as any).footerStyle);

    const pos = this.config.position || {};
    // Resolve bounding box for positioning.
    // Default behavior (when no explicit bounds is provided): center within dashboard modal portal (#modal-root) if available.
    // Explicit override: bounds === 'viewport' centers within viewport.
    const bounds = ((pos as any).bounds ?? undefined) as any;
    const viewportRect = { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const portalRect = (() => {
      try {
        const portal = document.getElementById('modal-root');
        if (!portal) return null;
        const rect = portal.getBoundingClientRect();
        if (!rect || !Number.isFinite(rect.width) || !Number.isFinite(rect.height)) return null;
        // Guard against 0-size rects (can happen if portal is hidden/not yet laid out)
        if (rect.width <= 0 || rect.height <= 0) return null;
        return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
      } catch {
        return null;
      }
    })();

    const usePortalAsDefault = !bounds && !!portalRect;
    const baseRect =
      bounds === 'viewport'
        ? viewportRect
        : (bounds === 'container' || usePortalAsDefault) && portalRect
          ? portalRect
          : viewportRect;
    const vw = baseRect.width;
    const vh = baseRect.height;
    const originLeft = baseRect.left;
    const originTop = baseRect.top;
    
    // Get modal dimensions - prefer configured size, fallback to rendered size
    const getModalWidth = (): number => {
      const rect = this.modalEl!.getBoundingClientRect();
      // Prefer actual rendered size (accounts for maxWidth/maxHeight constraints)
      if (rect.width && rect.width > 0) return rect.width;
      const width = px(size.width);
      if (width) {
        const num = parseFloat(width);
        if (!isNaN(num)) return num;
      }
      return 600; // fallback
    };
    
    const getModalHeight = (): number => {
      const rect = this.modalEl!.getBoundingClientRect();
      // Prefer actual rendered size (accounts for maxWidth/maxHeight constraints)
      if (rect.height && rect.height > 0) return rect.height;
      const height = px(size.height);
      if (height) {
        const num = parseFloat(height);
        if (!isNaN(num)) return num;
      }
      return 400; // fallback
    };
    
    const modalWidth = getModalWidth();
    const modalHeight = getModalHeight();
    
    // Calculate position: center modal in the resolved bounds rect.
    // Formula: left = origin + (boundsWidth / 2) - (modalWidth / 2)
    const resolve = (
      _axis: 'x' | 'y',
      val?: number | 'center',
      modalSize = 0,
      viewSize = 0,
      origin = 0
    ) => {
      if (val === 'center' || val === undefined) {
        // Center the modal: position top-left so modal center aligns with viewport center
        return Math.max(0, origin + (viewSize - modalSize) / 2);
      }
      if (typeof val === 'number') return Math.max(0, origin + val);
      // Default to center
      return Math.max(0, origin + (viewSize - modalSize) / 2);
    };
    
    // Default to 'center' if position values are not specified
    let left = resolve('x', pos.x, modalWidth, vw, originLeft);
    let top = resolve('y', pos.y, modalHeight, vh, originTop);

    if (this.config.mode === 'draggable') {
      if (typeof pos.initialX === 'number') left = pos.initialX;
      if (typeof pos.initialY === 'number') top = pos.initialY;
    }

    this.modalEl.style.left = `${left}px`;
    this.modalEl.style.top = `${top}px`;
  }

  /**
   * Apply animation to modal
   */
  private applyAnimation(show: boolean): void {
    if (!this.modalEl || !this.overlayEl) return;
    
    // Get animation config from backdrop or default
    const animationType = (this.config.backdrop as any)?.animation?.type || 'fade';
    const duration = (this.config.backdrop as any)?.animation?.duration || 300;
    const easing = (this.config.backdrop as any)?.animation?.easing || 'ease-in-out';
    
    if (animationType === 'none') {
      return;
    }
    
    // Apply transition styles
    const transition = `${duration}ms ${easing}`;
    
    if (animationType === 'fade') {
      this.modalEl.style.transition = `opacity ${transition}`;
      this.overlayEl.style.transition = `opacity ${transition}`;
      if (show) {
        this.modalEl.style.opacity = '0';
        this.overlayEl.style.opacity = '0';
        requestAnimationFrame(() => {
          this.modalEl!.style.opacity = '1';
          this.overlayEl!.style.opacity = '1';
        });
      }
    } else if (animationType === 'scale') {
      this.modalEl.style.transition = `opacity ${transition}, transform ${transition}`;
      this.overlayEl.style.transition = `opacity ${transition}`;
      if (show) {
        this.modalEl.style.opacity = '0';
        this.modalEl.style.transform = 'scale(0.9)';
        this.overlayEl.style.opacity = '0';
        requestAnimationFrame(() => {
          this.modalEl!.style.opacity = '1';
          this.modalEl!.style.transform = 'scale(1)';
          this.overlayEl!.style.opacity = '1';
        });
      }
    } else if (animationType === 'slide') {
      const direction = (this.config.backdrop as any)?.animation?.direction || 'up';
      let transformValue = '';
      switch (direction) {
        case 'up': transformValue = 'translateY(20px)'; break;
        case 'down': transformValue = 'translateY(-20px)'; break;
        case 'left': transformValue = 'translateX(20px)'; break;
        case 'right': transformValue = 'translateX(-20px)'; break;
      }
      this.modalEl.style.transition = `opacity ${transition}, transform ${transition}`;
      this.overlayEl.style.transition = `opacity ${transition}`;
      if (show) {
        this.modalEl.style.opacity = '0';
        this.modalEl.style.transform = transformValue;
        this.overlayEl.style.opacity = '0';
        requestAnimationFrame(() => {
          this.modalEl!.style.opacity = '1';
          this.modalEl!.style.transform = 'translate(0, 0)';
          this.overlayEl!.style.opacity = '1';
        });
      }
    }
  }

  private disableDragging(): void {
    if (!this.modalEl || !this.dragHandlers) return;
    const handle = this.headerEl || this.modalEl;
    if (this.dragHandlers.onPointerDown) {
      handle.removeEventListener('pointerdown', this.dragHandlers.onPointerDown);
    }
    if (this.dragHandlers.onPointerMove) {
      document.removeEventListener('pointermove', this.dragHandlers.onPointerMove);
    }
    if (this.dragHandlers.onPointerUp) {
      document.removeEventListener('pointerup', this.dragHandlers.onPointerUp);
    }
    // Reset cursor when disabling dragging
    if (handle) {
      handle.style.cursor = '';
    }
    document.body.style.cursor = '';
    this.dragHandlers = null;
  }

  private enableDragging(): void {
    if (!this.modalEl) return;
    
    // Remove existing handlers first to avoid duplicates
    this.disableDragging();
    
    const handle = this.headerEl || this.modalEl;
    
    // Set grab cursor on hover for draggable modals (use !important to override any CSS)
    handle.style.setProperty('cursor', 'grab', 'important');
    
    const onPointerMove = (e: PointerEvent) => {
      if (!this.dragState?.dragging || !this.modalEl) return;
      
      // Change cursor to grabbing while dragging
      if (handle) {
        handle.style.cursor = 'grabbing';
      }
      document.body.style.cursor = 'grabbing';
      
      const dx = e.clientX - this.dragState.startX;
      const dy = e.clientY - this.dragState.startY;
      const snap = this.config.position?.snap || 0;
      let nextLeft = this.dragState.origLeft + dx;
      let nextTop = this.dragState.origTop + dy;
      if (snap > 0) {
        nextLeft = Math.round(nextLeft / snap) * snap;
        nextTop = Math.round(nextTop / snap) * snap;
      }
      // Constrain to viewport
      const vw = window.innerWidth; const vh = window.innerHeight;
      const rect = this.modalEl.getBoundingClientRect();
      nextLeft = Math.min(Math.max(0, nextLeft), Math.max(0, vw - rect.width));
      nextTop = Math.min(Math.max(0, nextTop), Math.max(0, vh - rect.height));
      this.modalEl.style.left = `${nextLeft}px`;
      this.modalEl.style.top = `${nextTop}px`;
    };
    
    const onPointerUp = () => {
      if (this.modalEl) (this.modalEl as any).style.willChange = '';
      if (this.dragState) this.dragState.dragging = false;
      
      // Reset cursor
      if (handle) {
        handle.style.cursor = 'grab';
      }
      document.body.style.cursor = '';
      
      if (this.dragHandlers?.onPointerMove) {
        document.removeEventListener('pointermove', this.dragHandlers.onPointerMove);
      }
    };
    
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      
      // Change cursor to grabbing on mouse down
      if (handle) {
        handle.style.cursor = 'grabbing';
      }
      document.body.style.cursor = 'grabbing';
      
      this.dragState = {
        startX: e.clientX,
        startY: e.clientY,
        origLeft: parseFloat(this.modalEl!.style.left || '0'),
        origTop: parseFloat(this.modalEl!.style.top || '0'),
        dragging: true
      };
      (this.modalEl as any).style.willChange = 'transform';
      if (this.dragHandlers?.onPointerMove) {
        document.addEventListener('pointermove', this.dragHandlers.onPointerMove);
      }
      if (this.dragHandlers?.onPointerUp) {
        document.addEventListener('pointerup', this.dragHandlers.onPointerUp, { once: true });
      }
    };
    
    // Store handlers for cleanup
    this.dragHandlers = { onPointerDown, onPointerMove, onPointerUp };
    handle.addEventListener('pointerdown', onPointerDown);
  }

  private attachKeyboardHandlers(): void {
    if (!this.config.closeOnEsc) return;
    this.onKeydown = this.onKeydown.bind(this);
    document.addEventListener('keydown', this.onKeydown);
  }
  private detachKeyboardHandlers(): void {
    if (this.onKeydown) document.removeEventListener('keydown', this.onKeydown);
  }
  private onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape' && this.config.closeOnEsc && this.config.closable) {
      this.close();
    }
  }

  private setupEventSubscriptions(): void {
    // Prevent duplicate subscription setup
    // Check BEFORE teardown to preserve the flag
    if (this.subscriptionsSetup && this.eventUnsubscribers.length > 0) {
      // Subscriptions already set up, skip
      const instanceId = (this.config as any).id || this.config.modalId || 'unknown';
      if (import.meta.env.VITE_DEBUG_DASHBOARD === 'true') {
        console.log(`[ModalPlugin ${instanceId}] Subscriptions already set up, skipping duplicate setup`);
      }
      return;
    }
    
    // Clean up existing subscriptions first (but preserve subscriptionsSetup flag)
    this.eventUnsubscribers.forEach(unsubscribe => {
      try {
        unsubscribe();
      } catch (error) {
        console.warn(`[ModalPlugin ${this.config.modalId}] Error unsubscribing:`, error);
      }
    });
    this.eventUnsubscribers = [];
    // Don't reset subscriptionsSetup here - only reset it in teardownEventSubscriptions when explicitly called
    
    const defaultEventKey = ((this.config as any).id || this.config.modalId);
    const openName = this.config.openEventName || `open-modal-${defaultEventKey}`;
    const closeName = this.config.closeEventName || `close-modal-${defaultEventKey}`;
    
    // Get unique instance identifier
    const instanceId = (this.config as any).id || this.config.modalId || 'unknown';
    if (import.meta.env.VITE_DEBUG_DASHBOARD === 'true') {
      console.log(`[ModalPlugin ${instanceId}] Setting up event subscriptions:`, {
        openEventName: openName,
        closeEventName: closeName,
        instanceId: instanceId,
        subscriptionsAlreadySetup: this.subscriptionsSetup
      });
    }
    
    // Store instanceId at subscription time to ensure consistency
    const subscriptionInstanceId = instanceId;
    
    const openUnsubscribe = this.subscribeToBroadcasts(openName, (payload) => {
      // Use the instanceId from subscription time to ensure consistency
      const currentInstanceId = subscriptionInstanceId;
      
      // Prevent duplicate opens - check BEFORE setting the flag
      if (this.isOpening) {
        console.warn(`[ModalPlugin ${currentInstanceId}] Open event already processing, ignoring duplicate`);
        return;
      }
      
      // Check if modal is already open - if so, don't open again
      if (this.overlayEl && this.overlayEl.style.display !== 'none') {
        console.warn(`[ModalPlugin ${currentInstanceId}] Modal already open, ignoring duplicate open event`);
        return;
      }
      
      // Check if another modal with the same openEventName is already opening or open
      // Use a global registry to track opening modals by event name
      // CRITICAL: Check and register atomically to prevent race conditions
      if (!openingModals.has(openName)) {
        openingModals.set(openName, new Set());
      }
      
      const openingInstances = openingModals.get(openName)!;
      
      // Check if any other instance is already opening for this event
      if (openingInstances.size > 0) {
        const otherInstances = Array.from(openingInstances).filter(id => id !== currentInstanceId);
        if (otherInstances.length > 0) {
          console.warn(`[ModalPlugin ${currentInstanceId}] Another modal instance (${otherInstances.join(', ')}) is already opening for event ${openName}, ignoring`);
          return;
        }
        // If this instance is already in the registry, it means we're processing a duplicate event
        if (openingInstances.has(currentInstanceId)) {
          console.warn(`[ModalPlugin ${currentInstanceId}] This instance is already in the opening registry, ignoring duplicate event`);
          return;
        }
      }
      
      // Register this instance as opening BEFORE opening to prevent race conditions
      openingInstances.add(currentInstanceId);
      
      this.isOpening = true;
      console.log(`[ModalPlugin ${currentInstanceId}] Open event received: ${openName}`, payload, {
        instanceId: currentInstanceId,
        modalId: this.config.modalId,
        overlayDisplay: this.overlayEl?.style.display,
        openingInstancesCount: openingInstances.size
      });
      this.config.open = true;
      
      // If payload contains entity data, update child plugins.
      // Support multiple payload shapes for compatibility:
      // - { entity: {...} } (preferred)
      // - { data: {...} }   (common in dashboard JSON)
      // - { ... }           (fallback: treat payload itself as entity context)
      const rawEntityPayload =
        (payload && (payload as any).entity) ??
        (payload && (payload as any).data) ??
        (payload && typeof payload === 'object' ? payload : null);

      const entityCtx =
        rawEntityPayload && typeof rawEntityPayload === 'object'
          ? ({
              ...(rawEntityPayload as any),
              ...((rawEntityPayload as any).properties || {}),
              ...((rawEntityPayload as any).data || {}),
              data: (rawEntityPayload as any).data ?? (rawEntityPayload as any),
              __rawEntity: rawEntityPayload
            } as any)
          : null;

      if (entityCtx) {
        console.log(`[ModalPlugin ${currentInstanceId}] Updating child plugins with entity data:`, entityCtx);
        this.lastOpenEntityData = entityCtx;
        this.updateChildPluginsWithData(entityCtx);
      }
      
      this.open().catch(err => {
        console.error(`[${this.metadata.id}] Error opening modal from event:`, err);
      });
      
      // Reset flag and unregister from opening registry after modal is actually opened
      setTimeout(() => {
        this.isOpening = false;
        // Unregister this instance from the opening registry
        const instances = openingModals.get(openName);
        if (instances) {
          instances.delete(currentInstanceId);
          if (instances.size === 0) {
            openingModals.delete(openName);
          }
        }
      }, 300);
    }, { scope: 'dashboard' });
    
    const closeUnsubscribe = this.subscribeToBroadcasts(closeName, () => {
      console.log(`[ModalPlugin ${this.config.modalId}] Close event received: ${closeName}`);
      this.close();
    }, { scope: 'dashboard' });
    
    // Store unsubscribe functions
    if (openUnsubscribe) this.eventUnsubscribers.push(openUnsubscribe);
    if (closeUnsubscribe) this.eventUnsubscribers.push(closeUnsubscribe);
    
    // Mark subscriptions as set up
    this.subscriptionsSetup = true;
  }

  private teardownEventSubscriptions(): void {
    // Unsubscribe from all events
    this.eventUnsubscribers.forEach(unsubscribe => {
      try {
        unsubscribe();
      } catch (error) {
        console.warn(`[ModalPlugin ${this.config.modalId}] Error unsubscribing:`, error);
      }
    });
    this.eventUnsubscribers = [];
    this.subscriptionsSetup = false;
  }

  /**
   * Update child plugins with entity data when modal opens
   */
  private async updateChildPluginsWithData(entityData: any): Promise<void> {
    if (!this.childPlugins || this.childPlugins.length === 0) {
      return;
    }

    console.log(`[ModalPlugin ${this.config.modalId}] updateChildPluginsWithData entityData:`, entityData);

    const { renderEngine } = await import('@/core/render-engine');
    const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');
    const { normalizePluginNodeConfig } = await import('@/plugins/presentation/helpers/normalizePluginNodeConfig');
    const { transformDataForPluginAsync } = await import('@/plugins/presentation/helpers/PluginDataTransformer');

    const resolvePath = (obj: any, path: string): any => {
      if (!obj || typeof path !== 'string' || path.length === 0) return undefined;
      const parts = path.split('.').filter(Boolean);
      let cur: any = obj;
      for (const part of parts) {
        if (cur && typeof cur === 'object' && part in cur) {
          cur = (cur as any)[part];
        } else {
          return undefined;
        }
      }
      return cur;
    };

    const resolveTemplateValue = (value: any, ctx: any): any => {
      if (typeof value !== 'string') return value;
      const m = value.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
      if (!m) return value;
      return resolvePath(ctx, m[1]);
    };

    const resolveQueryObject = (value: any, ctx: any): any => {
      if (Array.isArray(value)) {
        return value.map(v => resolveQueryObject(v, ctx));
      }
      if (value && typeof value === 'object') {
        const out: any = {};
        for (const [k, v] of Object.entries(value)) {
          out[k] = resolveQueryObject(v, ctx);
        }
        return out;
      }
      return resolveTemplateValue(value, ctx);
    };

    const resolveDashboardDataSourceByRef = async (ref: string): Promise<any | null> => {
      try {
        const dashboardStore = await import('@/stores/dashboard');
        const dashboard = dashboardStore.useDashboardStore().currentDashboard as any;
        const dataSources = dashboard && dashboard.dataSources;
        if (dataSources && typeof dataSources === 'object' && ref in dataSources) {
          return dataSources[ref];
        }
      } catch (e) {
        // ignore
      }
      return null;
    };

    const deepMerge = (target: any, source: any): any => {
      if (!source || typeof source !== 'object' || Array.isArray(source)) {
        return target;
      }
      if (!target || typeof target !== 'object' || Array.isArray(target)) {
        target = {};
      }
      for (const [k, v] of Object.entries(source)) {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          (target as any)[k] = deepMerge((target as any)[k], v);
        } else {
          (target as any)[k] = v;
        }
      }
      return target;
    };

    const updateSingleChild = async (childInstance: ChildPluginInstance): Promise<void> => {
      if (!childInstance.instance) return;

      const normalizedChildConfig = normalizePluginNodeConfig(childInstance.config);
      const hasTransforms = Array.isArray(normalizedChildConfig.transforms) && normalizedChildConfig.transforms.length > 0;

      const valueField = (normalizedChildConfig as any)?.fieldMapping?.valueField;
      if (typeof valueField === 'string') {
        console.log(
          `[ModalPlugin ${this.config.modalId}] child=${(childInstance.config as any)?.id} pluginId=${childInstance.basePluginType} valueField=${valueField} resolved=`,
          resolvePath(entityData, valueField),
          { fieldMapping: (normalizedChildConfig as any)?.fieldMapping }
        );
      } else {
        console.log(
          `[ModalPlugin ${this.config.modalId}] child=${(childInstance.config as any)?.id} pluginId=${childInstance.basePluginType} fieldMapping=`,
          (normalizedChildConfig as any)?.fieldMapping
        );
      }

      const callbackConfig = deepMerge(
        deepMerge({}, (childInstance.config as any).config || {}),
        {
          fieldMapping: normalizedChildConfig.fieldMapping,
          transforms: normalizedChildConfig.transforms
        }
      );

      const rawDataSource = (childInstance.config as any)?.dataSource;
      if (rawDataSource && typeof rawDataSource === 'object' && typeof (rawDataSource as any).ref === 'string') {
        const ref = (rawDataSource as any).ref;
        const dsConfig = await resolveDashboardDataSourceByRef(ref);
        if (dsConfig) {
          const queryTemplate = (rawDataSource as any).query;
          const resolvedQuery = queryTemplate !== undefined
            ? resolveQueryObject(queryTemplate, entityData || {})
            : undefined;

          const unifiedData = await dataSourceManager.fetchData(dsConfig, resolvedQuery);
          const extractedData = (childInstance.basePluginType === 'echarts')
            ? unifiedData
            : this.extractDataFromUnifiedDataSet(unifiedData, childInstance.config);

          console.log(
            `[ModalPlugin ${this.config.modalId}] child=${(childInstance.config as any)?.id} dataSource ref=${ref} resolvedQuery=`,
            resolvedQuery,
            'extractedData=',
            extractedData
          );

          await renderEngine.update(childInstance.pluginId, undefined, callbackConfig);
          await renderEngine.update(childInstance.pluginId, extractedData, undefined);
          return;
        }
      }

      if (hasTransforms) {
        const transformed = await transformDataForPluginAsync(entityData, {
          dataFormat: normalizedChildConfig.fieldMapping,
          dataMapping: normalizedChildConfig.transforms
        });
        await renderEngine.update(childInstance.pluginId, transformed, undefined);
        return;
      }

      console.log(
        `[ModalPlugin ${this.config.modalId}] child=${(childInstance.config as any)?.id} renderEngine.update data=`,
        entityData,
        'callbackConfig=',
        callbackConfig
      );

      await renderEngine.update(childInstance.pluginId, undefined, callbackConfig);
      await renderEngine.update(childInstance.pluginId, entityData, undefined);
    };

    const results = await Promise.allSettled(this.childPlugins.map(updateSingleChild));
    results.forEach((r, idx) => {
      if (r.status === 'rejected') {
        console.error(
          `[ModalPlugin] Failed to update child plugin ${(this.childPlugins[idx]?.config as any)?.id}:`,
          r.reason
        );
      }
    });
  }

  /**
   * Setup visibility event listeners for a child plugin
   */
  private setupChildVisibilityListeners(childInstance: ChildPluginInstance): void {
    const { showEvent, hideEvent } = childInstance.config;

    // Handle show events
    if (showEvent) {
      this.subscribeToBroadcasts(showEvent, () => {
        this.showChild(childInstance);
      }, { scope: 'dashboard' });
    }

    // Handle hide events
    if (hideEvent) {
      this.subscribeToBroadcasts(hideEvent, () => {
        this.hideChild(childInstance);
      }, { scope: 'dashboard' });
    }
  }

  /**
   * Show a child plugin
   */
  private showChild(childInstance: ChildPluginInstance): void {
    if (!childInstance.container) return;
    // Use block display - plugins handle their own internal styling
    childInstance.container.style.display = 'block';
    childInstance.visible = true;
    
    // Resize the plugin if it has a resize method
    if (childInstance.instance && typeof childInstance.instance.resize === 'function') {
      try {
        childInstance.instance.resize();
      } catch (error) {
        console.warn(`[${this.metadata.id}] Error resizing child plugin ${childInstance.instanceId}:`, error);
      }
    }
  }

  /**
   * Hide a child plugin
   */
  private hideChild(childInstance: ChildPluginInstance): void {
    if (!childInstance.container) return;
    childInstance.container.style.display = 'none';
    childInstance.visible = false;
  }

  /**
   * Setup automatic content switching for button-group children
   * When a button-group child emits an event, automatically show/hide content children
   * that listen to that event via their showEvent/hideEvent properties
   */
  private setupButtonGroupContentSwitching(): void {
    if (!this.config.children || this.config.children.length === 0) {
      return;
    }

    // Find all button-group children and extract their button event names
    const buttonGroupChildren = this.config.children.filter(child => child.pluginId === 'button-group');
    
    if (buttonGroupChildren.length === 0) {
      return;
    }

    // Collect all unique event names from button-group buttons
    const buttonEventNames = new Set<string>();
    
    for (const buttonGroupChild of buttonGroupChildren) {
      const buttons = buttonGroupChild.config?.buttons || [];
      for (const button of buttons) {
        if (button.action === 'event' && button.eventName) {
          buttonEventNames.add(button.eventName);
        }
      }
    }

    // For each button event, subscribe to it and switch content accordingly
    for (const eventName of buttonEventNames) {
      this.subscribeToBroadcasts(eventName, (payload) => {
        console.warn(`[${this.metadata.id}] Button event received: ${eventName}`, payload);
        this.handleButtonContentSwitch(eventName);
      }, { scope: 'dashboard' });
    }
  }

  /**
   * Handle content switching when a button event is triggered
   * Shows children that have this event as their showEvent
   * Hides children that have this event as their hideEvent
   * Also hides all other content views (except button-groups) to ensure only one view is visible at a time
   */
  private handleButtonContentSwitch(eventName: string): void {
    // First, hide all content children (except button-groups) that should be hidden
    for (const childInstance of this.childPlugins) {
      // Skip button-group children themselves
      if (childInstance.basePluginType === 'button-group') {
        continue;
      }

      // Hide child if event matches hideEvent
      if (childInstance.config.hideEvent === eventName) {
        this.hideChild(childInstance);
      }
    }

    // Then show the child that matches the showEvent
    // And hide all other content children to ensure only one view is visible
    for (const childInstance of this.childPlugins) {
      // Skip button-group children themselves
      if (childInstance.basePluginType === 'button-group') {
        continue;
      }

      // Show child if event matches showEvent
      if (childInstance.config.showEvent === eventName) {
        this.showChild(childInstance);
      } else if (childInstance.visible) {
        // Hide other visible content children that don't match the showEvent
        // This ensures only the selected view is visible
        this.hideChild(childInstance);
      }
    }
  }

  /**
   * Render child plugins inside the modal body
   */
  private async renderChildPlugins(container: HTMLElement): Promise<void> {
    if (!this.config.children || this.config.children.length === 0) {
      return;
    }

    // Import RenderEngine
    const { renderEngine } = await import('@/core/render-engine');
    const { normalizePluginNodeConfig } = await import('@/plugins/presentation/helpers/normalizePluginNodeConfig');

    // Get layout configuration
    const layout = this.config.layout || { type: 'flex', direction: 'column', gap: 16 };
    
    // Set up container layout (same as panel plugin)
    const existingStyles = container.style.cssText;
    if (layout.type === 'grid') {
      container.style.cssText = existingStyles + `
        display: grid;
        grid-template-columns: repeat(${layout.gridColumns || 2}, 1fr);
        grid-template-rows: repeat(${layout.gridRows || 2}, 1fr);
        gap: ${layout.gap || 16}px;
        height: 100%;
        width: 100%;
        box-sizing: border-box;
      `;
    } else if (layout.type === 'absolute') {
      container.style.cssText = existingStyles + `
        position: relative;
        height: 100%;
        width: 100%;
        box-sizing: border-box;
      `;
    } else if (layout.type === 'flex') {
      // Use calculateFlexLayoutStyles to automatically calculate padding from gap
      const { calculateFlexLayoutStyles } = await import('@/core/layout/utils/layout-calculator');
      // Map layout properties to FlexLayoutConfig format
      // Note: ModalLayout uses 'start'/'end' instead of 'flex-start'/'flex-end'
      const mapJustifyContent = (value?: string): 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly' | undefined => {
        if (!value) return undefined;
        if (value === 'start') return 'flex-start';
        if (value === 'end') return 'flex-end';
        return value as 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
      };
      const mapAlignItems = (value?: string): 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline' | undefined => {
        if (!value) return undefined;
        if (value === 'start') return 'flex-start';
        if (value === 'end') return 'flex-end';
        return value as 'flex-start' | 'center' | 'flex-end' | 'stretch' | 'baseline';
      };
      const flexConfig = {
        type: 'flex' as const,
        direction: layout.direction,
        gap: layout.gap,
        justifyContent: mapJustifyContent(layout.justifyContent),
        alignItems: mapAlignItems(layout.alignItems)
      };
      const flexStyles = calculateFlexLayoutStyles(flexConfig);
      
      // Merge flex styles with existing container styles
      // Preserve existing padding and merge with gap-calculated padding
      const existingPaddingTop = container.style.paddingTop;
      const existingPaddingBottom = container.style.paddingBottom;
      const existingPaddingLeft = container.style.paddingLeft;
      const existingPaddingRight = container.style.paddingRight;
      
      // Apply flex styles (this will set gap-calculated padding)
      Object.assign(container.style, flexStyles);
      
      // Merge padding: if container already has padding, add gap padding to it
      const flexDirection = layout.direction || 'column';
      if (flexDirection === 'column') {
        // For column direction, merge top/bottom padding
        // Always check and apply gap padding, even if existing padding is empty
        const gapPaddingTop = parseFloat(String(flexStyles.paddingTop || '0').replace('px', '')) || 0;
        const gapPaddingBottom = parseFloat(String(flexStyles.paddingBottom || '0').replace('px', '')) || 0;
        
        if (existingPaddingTop) {
          // Merge existing padding with gap padding
          const existingTop = parseFloat(existingPaddingTop) || 0;
          container.style.paddingTop = `${existingTop + gapPaddingTop}px`;
        } else if (gapPaddingTop > 0) {
          // Apply gap padding even if no existing padding
          container.style.paddingTop = `${gapPaddingTop}px`;
        }
        
        if (existingPaddingBottom) {
          // Merge existing padding with gap padding
          const existingBottom = parseFloat(existingPaddingBottom) || 0;
          container.style.paddingBottom = `${existingBottom + gapPaddingBottom}px`;
        } else if (gapPaddingBottom > 0) {
          // Apply gap padding even if no existing padding
          container.style.paddingBottom = `${gapPaddingBottom}px`;
        }
        
        // Preserve left/right padding if they exist
        if (existingPaddingLeft) container.style.paddingLeft = existingPaddingLeft;
        if (existingPaddingRight) container.style.paddingRight = existingPaddingRight;
      } else {
        // For row direction, merge left/right padding
        // Always check and apply gap padding, even if existing padding is empty
        const gapPaddingLeft = parseFloat(String(flexStyles.paddingLeft || '0').replace('px', '')) || 0;
        const gapPaddingRight = parseFloat(String(flexStyles.paddingRight || '0').replace('px', '')) || 0;
        
        if (existingPaddingLeft) {
          // Merge existing padding with gap padding
          const existingLeft = parseFloat(existingPaddingLeft) || 0;
          container.style.paddingLeft = `${existingLeft + gapPaddingLeft}px`;
        } else if (gapPaddingLeft > 0) {
          // Apply gap padding even if no existing padding
          container.style.paddingLeft = `${gapPaddingLeft}px`;
        }
        
        if (existingPaddingRight) {
          // Merge existing padding with gap padding
          const existingRight = parseFloat(existingPaddingRight) || 0;
          container.style.paddingRight = `${existingRight + gapPaddingRight}px`;
        } else if (gapPaddingRight > 0) {
          // Apply gap padding even if no existing padding
          container.style.paddingRight = `${gapPaddingRight}px`;
        }
        
        // Preserve top/bottom padding if they exist
        if (existingPaddingTop) container.style.paddingTop = existingPaddingTop;
        if (existingPaddingBottom) container.style.paddingBottom = existingPaddingBottom;
      }
      
      container.style.height = '100%';
      container.style.width = '100%';
      container.style.boxSizing = 'border-box';
    }
    
    // Group consecutive button-group plugins to render them on the same row (only for flex layouts)
    let buttonGroupRowStart = -1;
    let buttonGroupRowEnd = -1;
    
    if (layout.type === 'flex' && layout.direction === 'column') {
      for (let i = 0; i < this.config.children.length; i++) {
        const child = this.config.children[i];
        if (child.pluginId === 'button-group') {
          if (buttonGroupRowStart === -1) {
            buttonGroupRowStart = i;
          }
          buttonGroupRowEnd = i;
        } else if (buttonGroupRowStart !== -1) {
          // End of consecutive button groups
          break;
        }
      }
    }
    
    // Create a row container for consecutive button groups at the start (flex column layout only)
    let buttonGroupRowContainer: HTMLDivElement | null = null;
    if (layout.type === 'flex' && layout.direction === 'column' && buttonGroupRowStart === 0 && buttonGroupRowEnd > buttonGroupRowStart) {
      buttonGroupRowContainer = document.createElement('div');
      buttonGroupRowContainer.className = 'modal-button-group-row';
      buttonGroupRowContainer.style.cssText = `
        width: 100%;
        display: flex;
        flex-direction: row;
        gap: 16px;
        align-items: center;
        margin-bottom: 16px;
        flex: 0 0 auto;
      `;
      container.appendChild(buttonGroupRowContainer);
    }

    for (let i = 0; i < this.config.children.length; i++) {
      const childConfig: any = this.config.children[i];
      try {
        const normalizedChildNodeConfig = normalizePluginNodeConfig(childConfig);

        // Generate unique instance ID
        const uniqueInstanceId = childConfig.id || `${this.metadata.id}-child-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const pluginType = childConfig.pluginId;
        
        // Determine container styles based on layout type (same as panel plugin)
        // Also determine if this child is in a button group row (for flex column layouts)
        const isInButtonGroupRow = layout.type === 'flex' && layout.direction === 'column' && 
                                   buttonGroupRowContainer && i >= buttonGroupRowStart && i <= buttonGroupRowEnd;
        
        // Apply positioning styles based on layout type
        let positioningStyles = '';
        let sizingStyles = '';
        let minHeightValue = '0';
        let minWidthValue = '0';
        
        if (layout.type === 'absolute') {
          // Absolute positioning layout - prefer 'absolute' property, fallback to 'position' for backward compatibility
          const absPos = childConfig.absolute || childConfig.position || {};
          positioningStyles = `
            position: absolute;
            ${absPos.top !== undefined ? `top: ${typeof absPos.top === 'number' ? absPos.top + 'px' : absPos.top};` : ''}
            ${absPos.left !== undefined ? `left: ${typeof absPos.left === 'number' ? absPos.left + 'px' : absPos.left};` : ''}
            ${absPos.right !== undefined ? `right: ${typeof absPos.right === 'number' ? absPos.right + 'px' : absPos.right};` : ''}
            ${absPos.bottom !== undefined ? `bottom: ${typeof absPos.bottom === 'number' ? absPos.bottom + 'px' : absPos.bottom};` : ''}
            ${absPos.width !== undefined ? `width: ${typeof absPos.width === 'number' ? absPos.width + 'px' : absPos.width};` : ''}
            ${absPos.height !== undefined ? `height: ${typeof absPos.height === 'number' ? absPos.height + 'px' : absPos.height};` : ''}
            ${absPos.zIndex !== undefined ? `z-index: ${absPos.zIndex};` : ''}
          `;
          sizingStyles = ''; // Absolute positioning handles sizing
        } else if (layout.type === 'grid') {
          // Grid positioning
          let gridStyles = '';
          if (childConfig.gridColumn && childConfig.gridRow) {
            gridStyles = `
              grid-column: ${childConfig.gridColumn.start} / ${childConfig.gridColumn.end};
              grid-row: ${childConfig.gridRow.start} / ${childConfig.gridRow.end};
            `;
          }
          positioningStyles = gridStyles;
          sizingStyles = `
            width: 100%;
            height: 100%;
            max-height: 100%;
            max-width: 100%;
          `;
          minHeightValue = '100px';
          minWidthValue = '100px';
        } else {
          // Flex layout (default): apply margin for gap spacing
          const isControlPlugin = pluginType === 'button-group' || pluginType === 'filter';
          const flexConfig = childConfig.flex || {};
          const flexDirection = layout.direction || 'column';
          
          // Calculate gap margin
          // Note: Use isNaN check instead of || to preserve explicit gap: 0 values
          const gapValue = layout.gap !== undefined 
            ? (typeof layout.gap === 'number' 
                ? layout.gap 
                : (() => {
                    const parsed = parseFloat(String(layout.gap).replace('px', ''));
                    return isNaN(parsed) ? 16 : parsed; // Use default only if parsing fails
                  })())
            : 16;
          const gapHalf = gapValue / 2;
          
          // Apply margin based on flex direction (skip margin for button-group-row items)
          let marginStyles = '';
          if (!isInButtonGroupRow) {
            if (flexDirection === 'column') {
              marginStyles = `margin-top: ${gapHalf}px; margin-bottom: ${gapHalf}px;`;
            } else {
              marginStyles = `margin-left: ${gapHalf}px; margin-right: ${gapHalf}px;`;
            }
          }
          
          if (flexDirection === 'column') {
            if (isInButtonGroupRow) {
              sizingStyles = `
                ${flexConfig.flex || 'flex: 1 1 0%;'}
                width: 100%;
                min-height: auto;
              `;
            } else if (isControlPlugin) {
              sizingStyles = `
                flex: 0 0 auto;
                width: 100%;
                min-height: auto;
                ${marginStyles}
              `;
            } else {
              sizingStyles = `
                ${flexConfig.flex || 'flex: 1 1 0%;'}
                width: 100%;
                min-height: 0;
                max-height: 100%;
                ${marginStyles}
              `;
            }
          } else {
            // Row direction
            if (isControlPlugin) {
              sizingStyles = `
                flex: 0 0 auto;
                height: 100%;
                min-width: auto;
                ${marginStyles}
              `;
            } else {
              sizingStyles = `
                ${flexConfig.flex || 'flex: 1 1 0%;'}
                height: 100%;
                min-width: 0;
                max-width: 100%;
                ${marginStyles}
              `;
            }
          }
          
          // Apply flex-specific properties
          if (flexConfig.order !== undefined) {
            sizingStyles += `\norder: ${flexConfig.order};`;
          }
          if (flexConfig.alignSelf) {
            sizingStyles += `\nalign-self: ${flexConfig.alignSelf};`;
          }
          
          minHeightValue = '0';
          minWidthValue = '0';
        }
        
        // Create container for child plugin
        const childContainer = document.createElement('div');
        childContainer.className = 'modal-child-plugin-container';
        childContainer.style.cssText = `
          border-radius: 4px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          position: ${layout.type === 'absolute' ? 'absolute' : 'relative'};
          ${positioningStyles}
          ${sizingStyles}
          min-width: ${minWidthValue} !important;
          min-height: ${minHeightValue} !important;
        `;
        
        if (!pluginType) {
          throw new Error(`Child plugin config missing pluginId for child: ${childConfig.id || 'unknown'}`);
        }

        // Create composite plugin ID for RenderEngine
        // Pattern: "pluginType-modal-instance-{id}" 
        // The extractBasePluginType will extract "table" from "table-modal-instance-123"
        const modalInstanceKey = ((this.config as any).id || this.config.modalId);
        const compositePluginId = `${pluginType}-modal-${modalInstanceKey}-instance-${uniqueInstanceId}`;

        // Handle data source if provided
        let childData: any = undefined;
        let dataSourceConfig = childConfig.dataSource || null;
        let dataSourceQuery: any = undefined;
        let dataSourceCallbackCleanup: (() => void) | undefined;

        if (childConfig.dataSource) {
          try {
            const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');
            const resolvePath = (obj: any, path: string): any => {
              if (!obj || typeof path !== 'string' || path.length === 0) return undefined;
              const parts = path.split('.').filter(Boolean);
              let cur: any = obj;
              for (const part of parts) {
                if (cur && typeof cur === 'object' && part in cur) {
                  cur = cur[part];
                } else {
                  return undefined;
                }
              }
              return cur;
            };
            const resolveTemplateValue = (value: any, ctx: any): any => {
              if (typeof value !== 'string') return value;
              const m = value.match(/^\{\{\s*([^}]+?)\s*\}\}$/);
              if (!m) return value;
              const rawPath = m[1];
              return resolvePath(ctx, rawPath);
            };
            const resolveQueryObject = (value: any, ctx: any): any => {
              if (Array.isArray(value)) {
                return value.map(v => resolveQueryObject(v, ctx));
              }
              if (value && typeof value === 'object') {
                const out: any = {};
                for (const [k, v] of Object.entries(value)) {
                  out[k] = resolveQueryObject(v, ctx);
                }
                return out;
              }
              return resolveTemplateValue(value, ctx);
            };
            const entityCtx = this.lastOpenEntityData || {};
            
            // Resolve data source reference if it's a string
            dataSourceConfig = childConfig.dataSource;
            if (
              childConfig.dataSource &&
              typeof childConfig.dataSource === 'object' &&
              typeof (childConfig.dataSource as any).ref === 'string'
            ) {
              const ref = (childConfig.dataSource as any).ref;
              const dashboardStore = await import('@/stores/dashboard');
              const dashboard = dashboardStore.useDashboardStore().currentDashboard;
              if (dashboard && (dashboard as any).dataSources) {
                const dataSources = (dashboard as any).dataSources;
                if (dataSources[ref]) {
                  dataSourceConfig = dataSources[ref];
                } else {
                  console.warn(`[${this.metadata.id}] Data source ${ref} not found`);
                  continue;
                }
              } else {
                console.warn(`[${this.metadata.id}] Dashboard dataSources not available`);
                continue;
              }
              if ((childConfig.dataSource as any).query !== undefined) {
                dataSourceQuery = resolveQueryObject((childConfig.dataSource as any).query, entityCtx);
              }
            } else if (typeof childConfig.dataSource === 'string') {
              const dashboardStore = await import('@/stores/dashboard');
              const dashboard = dashboardStore.useDashboardStore().currentDashboard;
              if (dashboard && (dashboard as any).dataSources) {
                const dataSources = (dashboard as any).dataSources;
                if (dataSources[childConfig.dataSource]) {
                  dataSourceConfig = dataSources[childConfig.dataSource];
                } else {
                  console.warn(`[${this.metadata.id}] Data source ${childConfig.dataSource} not found`);
                  continue;
                }
              } else {
                console.warn(`[${this.metadata.id}] Dashboard dataSources not available`);
                continue;
              }
            }
            
            const unifiedData = await dataSourceManager.fetchData(dataSourceConfig, dataSourceQuery);
            
            if (unifiedData) {
              if (childConfig.pluginId === 'echarts') {
                childData = unifiedData;
              } else {
                childData = this.extractDataFromUnifiedDataSet(unifiedData, childConfig);
              }
            }

            // Set up polling for data updates
            const callbackInstanceId = uniqueInstanceId;
            const callbackChildId = childConfig.id;
            const callbackPluginType = childConfig.pluginId;
            
            await dataSourceManager.setupDataUpdateCallback(dataSourceConfig, async (newData) => {
              let extractedData;
              if (callbackPluginType === 'echarts') {
                extractedData = newData;
              } else {
                extractedData = this.extractDataFromUnifiedDataSet(newData, childConfig);
              }
              
              const childInstance = this.childPlugins.find(c => 
                c.instanceId === callbackInstanceId || 
                (c.config.id === callbackChildId && c.config.pluginId === callbackPluginType)
              );
              if (childInstance) {
                const callbackConfig = {
                  ...(childConfig.config || {}),
                  fieldMapping: normalizedChildNodeConfig.fieldMapping,
                  transforms: normalizedChildNodeConfig.transforms
                };
                await renderEngine.update(childInstance.pluginId, undefined, callbackConfig);
                await renderEngine.update(childInstance.pluginId, extractedData, undefined);
              }
            });
          } catch (error) {
            console.error(`[${this.metadata.id}] Failed to fetch data for child plugin ${childConfig.id}:`, error);
          }
        }

        // For table plugins, extract data from config if no data source is provided
        let dataToRender = childData;
        if (!childData && childConfig.pluginId === 'table') {
          // Table can have data in config.data, extract it for the data parameter
          if (childConfig.config?.data && Array.isArray(childConfig.config.data)) {
            dataToRender = childConfig.config.data;
            console.warn(`[${this.metadata.id}] Extracted table data from config:`, dataToRender.length, 'rows');
          } else {
            // No data found, pass empty array
            dataToRender = [];
            console.warn(`[${this.metadata.id}] No data found for table plugin ${childConfig.id}`);
          }
        }

        // Build final config - ensure data is in config for table plugin fallback
        const finalConfig = {
          ...childConfig.config,
          dataSource: dataSourceConfig,
          fieldMapping: normalizedChildNodeConfig.fieldMapping,
          transforms: normalizedChildNodeConfig.transforms,
        };
        
        // For table plugins, always ensure data is in config (even if empty array)
        // This is the fallback the table plugin uses: this.getData() || this.config.data
        if (childConfig.pluginId === 'table') {
          if (dataToRender && Array.isArray(dataToRender) && dataToRender.length > 0) {
            finalConfig.data = dataToRender;
          } else if (!finalConfig.data) {
            // Ensure data property exists even if empty
            finalConfig.data = [];
          }
        }

        // Render the child plugin
        const renderResult = await renderEngine.render(
          compositePluginId,
          childContainer,
          dataToRender !== undefined ? dataToRender : undefined,
          {
            config: finalConfig,
            theme: this.theme
          }
        );

        if (!renderResult.success) {
          throw new Error(renderResult.error || 'Failed to render child plugin');
        }

        // Set initial visibility
        const defaultVisible = childConfig.visible !== undefined ? childConfig.visible : true;
        // Use block display - plugins handle their own internal styling
        // The container already has flex properties from containerStyles
        childContainer.style.display = defaultVisible ? 'block' : 'none';

        // Store child plugin instance reference
        const childInstance: ChildPluginInstance = {
          pluginId: compositePluginId,
          instanceId: uniqueInstanceId,
          basePluginType: pluginType,
          instance: renderResult.instance,
          config: childConfig,
          container: childContainer,
          dataSourceCallback: dataSourceCallbackCleanup,
          visible: defaultVisible
        };
        this.childPlugins.push(childInstance);

        // Setup visibility event listeners if configured
        if (childConfig.showEvent || childConfig.hideEvent) {
          this.setupChildVisibilityListeners(childInstance);
        }

        // Append to row container if in button group row, otherwise to main container
        if (isInButtonGroupRow && buttonGroupRowContainer) {
          buttonGroupRowContainer.appendChild(childContainer);
        } else {
          container.appendChild(childContainer);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`[${this.metadata.id}] Failed to render child plugin ${childConfig.id}:`, error);
        console.error(`[${this.metadata.id}] Error details:`, errorMessage);
        
        // Create error placeholder
        const errorDiv = document.createElement('div');
        errorDiv.className = 'modal-child-plugin-error';
        errorDiv.style.cssText = `
          width: 100%;
          height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #ffebee;
          color: #c62828;
          border: 1px solid #ffcdd2;
          border-radius: 4px;
          margin-bottom: 16px;
          padding: 16px;
          text-align: center;
        `;
        errorDiv.innerHTML = `
          <div>
            <strong>Error loading plugin: ${childConfig.pluginId}</strong><br/>
            <small>${errorMessage}</small>
          </div>
        `;
        container.appendChild(errorDiv);
      }
    }
    
    // After all children are rendered, setup button-group content switching
    this.setupButtonGroupContentSwitching();
  }

  /**
   * Extract data from UnifiedDataSet to plugin-specific format
   */
  private extractDataFromUnifiedDataSet(unifiedData: any, childConfig: ChildPluginConfig): any {
    if (!unifiedData || !unifiedData.data) {
      console.warn(`[${this.metadata.id}] No data in UnifiedDataSet for child ${childConfig.id}`);
      return null;
    }

    // For table plugins, extract data array
    if (childConfig.pluginId === 'table') {
      const originalData = unifiedData.data[0]?.value || {};

      // Check if this is already an array of objects
      if (Array.isArray(originalData)) {
        const dataArray = originalData;
        const columns = dataArray.length > 0 ? Object.keys(dataArray[0]).map(key => ({
          key: key,
          title: key,
          type: typeof dataArray[0][key] === 'number' ? 'number' : 'string'
        })) : [];

        return {
          data: dataArray,
          columns: columns
        };
      }

      // Legacy format: Convert object data to array format
      const dataArray: any[] = [];
      const keys = Object.keys(originalData);
      
      if (keys.length > 0) {
        const arrayKeys = keys.filter(key => Array.isArray(originalData[key]));
        if (arrayKeys.length > 0) {
          const maxLength = Math.max(...arrayKeys.map(key => originalData[key].length));
          
          for (let i = 0; i < maxLength; i++) {
            const row: any = {};
            keys.forEach(key => {
              if (Array.isArray(originalData[key])) {
                row[key] = originalData[key][i] || '';
              } else {
                row[key] = originalData[key];
              }
            });
            dataArray.push(row);
          }
        } else {
          dataArray.push(originalData);
        }
      }

      const columns = keys.map(key => ({
        key: key,
        title: key,
        type: Array.isArray(originalData[key]) ? 'array' : 'string'
      }));

      return {
        data: dataArray,
        columns: columns
      };
    }

    // For other plugins, return the original data
    return unifiedData.data[0]?.value || unifiedData;
  }
}


