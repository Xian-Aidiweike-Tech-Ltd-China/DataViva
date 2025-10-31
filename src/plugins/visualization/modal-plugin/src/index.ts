import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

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

interface ModalAnimation {
  type?: 'none' | 'fade' | 'scale' | 'slide';
  direction?: 'up' | 'down' | 'left' | 'right';
  duration?: number;
  easing?: string;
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
  // Events to listen for
  openEventName?: string;   // e.g., 'open-modal-1'
  closeEventName?: string;  // e.g., 'close-modal-1'
}

const DEFAULT_CONFIG: Required<Pick<ModalConfig,
  'open' | 'showHeader' | 'showCloseButton' | 'mode' | 'backdrop' | 'closeOnEsc' | 'closable' | 'zIndex'>> & Partial<ModalConfig> = {
  open: false,
  showHeader: true,
  showCloseButton: true,
  mode: 'fixed',
  backdrop: { show: true, color: 'rgba(0,0,0,0.5)', closeOnClick: true },
  closeOnEsc: true,
  closable: true,
  zIndex: 2000
};

function toPx(val?: CssLength): string | undefined {
  if (val === undefined) return undefined;
  return typeof val === 'number' ? `${val}px` : val;
}

export default class ModalPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'modal',
    name: 'Modal Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Highly customizable modal with fixed and draggable modes',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        modalId: { type: 'string' },
        open: { type: 'boolean' },
        title: { type: 'string' },
        showHeader: { type: 'boolean' },
        showCloseButton: { type: 'boolean' },
        size: { type: 'object' },
        mode: { type: 'string', enum: ['fixed', 'draggable'] },
        position: { type: 'object' },
        backdrop: { type: 'object' },
        closeOnEsc: { type: 'boolean' },
        closable: { type: 'boolean' },
        zIndex: { type: 'number' },
        className: { type: 'string' },
        style: { type: 'object' },
        overlayClassName: { type: 'string' },
        overlayStyle: { type: 'object' },
        aria: { type: 'object' },
        footer: { type: 'object' },
        openEventName: { type: 'string' },
        closeEventName: { type: 'string' }
      },
      required: ['modalId']
    }
  };

  private config: ModalConfig = { ...DEFAULT_CONFIG, modalId: 'modal' } as ModalConfig;
  protected container: HTMLElement | undefined;
  private overlayEl: HTMLDivElement | null = null;
  private modalEl: HTMLDivElement | null = null;
  private headerEl: HTMLDivElement | null = null;
  private bodyEl: HTMLDivElement | null = null;
  private footerEl: HTMLDivElement | null = null;
  private dragState: { startX: number; startY: number; origLeft: number; origTop: number; dragging: boolean } | null = null;
  private dragHandlers: { onPointerDown?: (e: PointerEvent) => void; onPointerMove?: (e: PointerEvent) => void; onPointerUp?: () => void } | null = null;
  private lastActiveEl: Element | null = null;
  private isInitialized = false;

  async initialize(config?: any): Promise<void> {
    this.config = { ...(this.config || {}), ...DEFAULT_CONFIG, ...config };
    this.isInitialized = true;
    this.setupEventSubscriptions();
  }

  async render(container: HTMLElement, _data: any, config?: any): Promise<void> {
    this.container = container;
    if (config) this.config = { ...this.config, ...config };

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
      this.overlayEl.addEventListener('mousedown', (e) => {
        if (!this.config.closable) return;
        if (e.target === this.overlayEl && (this.config.backdrop?.closeOnClick ?? true)) {
          this.close();
        }
      });
    }

    // Create modal element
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

      // Header
      if (this.config.showHeader !== false) {
        this.headerEl = document.createElement('div');
        this.headerEl.className = 'modal-header';
        const titleEl = document.createElement('div');
        titleEl.className = 'modal-title';
        titleEl.textContent = this.config.title || '';
        this.headerEl.appendChild(titleEl);
        if (this.config.showCloseButton !== false && this.config.closable !== false) {
          const closeBtn = document.createElement('button');
          closeBtn.className = 'modal-close';
          closeBtn.type = 'button';
          closeBtn.textContent = '×';
          closeBtn.addEventListener('click', () => this.close());
          this.headerEl.appendChild(closeBtn);
        }
        this.modalEl.appendChild(this.headerEl);
      }

      // Body (child plugins are rendered by framework into container given; we provide a host)
      this.bodyEl = document.createElement('div');
      this.bodyEl.className = 'modal-body';
      // Move the plugin-rendered container into body
      // We render children inside container; ensure container is attached
      // The platform will mount this plugin into `container`, so we relocate that area into modal body
      this.bodyEl.appendChild(container);
      this.modalEl.appendChild(this.bodyEl);

      // Footer (optional, empty host)
      if (this.config.footer?.show) {
        this.footerEl = document.createElement('div');
        this.footerEl.className = 'modal-footer';
        if (this.config.footer.align) {
          const map: Record<string, string> = {
            'start': 'flex-start', 'center': 'center', 'end': 'flex-end', 'space-between': 'space-between'
          };
          (this.footerEl.style as any).justifyContent = map[this.config.footer.align] || 'flex-end';
        }
        this.modalEl.appendChild(this.footerEl);
      }

      this.overlayEl!.appendChild(this.modalEl);
    }

    this.applyModalStyleAndPosition();
    this.applyAnimation(true);
    this.attachKeyboardHandlers();
    if (this.config.mode === 'draggable') this.enableDragging();

    // Initial open/close state
    if (this.config.open) this.open(); else this.hide();
  }

  async update(_data: any, config?: any): Promise<void> {
    if (config) this.config = { ...this.config, ...config };
    this.applyOverlayStyle();
    this.applyModalStyleAndPosition();
    if (this.config.open) this.open(); else this.hide();
  }

  resize(): void {
    // Re-center if fixed and using center
    if (this.config.mode === 'fixed') {
      this.applyModalStyleAndPosition();
    }
  }

  setTheme(_theme: string | object): void {}

  async destroy(): Promise<void> {
    this.teardownEventSubscriptions();
    this.detachKeyboardHandlers();
    if (this.modalEl && this.modalEl.parentElement) this.modalEl.parentElement.removeChild(this.modalEl);
    if (this.overlayEl && this.overlayEl.parentElement) this.overlayEl.parentElement.removeChild(this.overlayEl);
    this.modalEl = null;
    this.overlayEl = null;
    this.headerEl = null;
    this.bodyEl = null;
    this.footerEl = null;
    this.dragState = null;
  }

  // --- Internal helpers ---
  private open(): void {
    if (!this.overlayEl || !this.modalEl) return;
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
    const color = backdrop.color ?? 'rgba(0,0,0,0.5)';
    this.overlayEl.style.zIndex = String(this.config.zIndex ?? 2000);
    
    // Apply overlayStyle first if it exists
    if (this.config.overlayStyle) {
      Object.entries(this.config.overlayStyle).forEach(([k, v]) => (this.overlayEl!.style as any)[k] = String(v));
    }
    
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

    const pos = this.config.position || {};
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    
    // Get modal dimensions - prefer configured size, fallback to rendered size
    const getModalWidth = (): number => {
      const width = px(size.width);
      if (width) {
        const num = parseFloat(width);
        if (!isNaN(num)) return num;
      }
      const rect = this.modalEl!.getBoundingClientRect();
      return rect.width || 600; // fallback
    };
    
    const getModalHeight = (): number => {
      const height = px(size.height);
      if (height) {
        const num = parseFloat(height);
        if (!isNaN(num)) return num;
      }
      const rect = this.modalEl!.getBoundingClientRect();
      return rect.height || 400; // fallback
    };
    
    const modalWidth = getModalWidth();
    const modalHeight = getModalHeight();
    
    // Calculate position: center modal (modal center = viewport center)
    // Formula: left = (viewport width / 2) - (modal width / 2)
    const resolve = (axis: 'x' | 'y', val?: number | 'center', modalSize = 0, viewSize = 0) => {
      if (val === 'center' || val === undefined) {
        // Center the modal: position top-left so modal center aligns with viewport center
        return Math.max(0, (viewSize - modalSize) / 2);
      }
      if (typeof val === 'number') return Math.max(0, val);
      // Default to center
      return Math.max(0, (viewSize - modalSize) / 2);
    };
    
    // Default to 'center' if position values are not specified
    let left = resolve('x', pos.x, modalWidth, vw);
    let top = resolve('y', pos.y, modalHeight, vh);

    if (this.config.mode === 'draggable') {
      if (typeof pos.initialX === 'number') left = pos.initialX;
      if (typeof pos.initialY === 'number') top = pos.initialY;
    }

    this.modalEl.style.left = `${left}px`;
    this.modalEl.style.top = `${top}px`;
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
    this.dragHandlers = null;
  }

  private enableDragging(): void {
    if (!this.modalEl) return;
    
    // Remove existing handlers first to avoid duplicates
    this.disableDragging();
    
    const handle = this.headerEl || this.modalEl;
    const onPointerMove = (e: PointerEvent) => {
      if (!this.dragState?.dragging || !this.modalEl) return;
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
      if (this.dragHandlers?.onPointerMove) {
        document.removeEventListener('pointermove', this.dragHandlers.onPointerMove);
      }
    };
    
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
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
    // generic names based on modalId
    const openName = this.config.openEventName || `open-modal-${this.config.modalId}`;
    const closeName = this.config.closeEventName || `close-modal-${this.config.modalId}`;
    this.subscribeToBroadcasts(openName, () => {
      console.warn(`[ModalPlugin] Open event received: ${openName}`);
      this.config.open = true; this.open();
    }, { scope: 'dashboard' });
    this.subscribeToBroadcasts(closeName, () => {
      console.warn(`[ModalPlugin] Close event received: ${closeName}`);
      this.close();
    }, { scope: 'dashboard' });
  }

  private teardownEventSubscriptions(): void {
    // Base class should handle unsubscription on destroy; no-op here
  }
}


