/**
 * Modal Plugin
 * 
 * A highly customizable modal/dialog plugin that can contain child plugins.
 * Extends BaseVisualizationPlugin to support full plugin lifecycle and composability.
 */

import { createApp, h } from 'vue';
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import Modal from './components/Modal.vue';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import type {
  ModalConfig,
  ModalChildPluginConfig
} from './types';

/**
 * Child plugin instance interface
 */
interface ChildPluginInstance {
  /** Composite plugin ID for RenderEngine operations */
  pluginId: string;
  /** Unique ID for this specific child instance */
  instanceId: string;
  /** Base plugin type (e.g., 'echarts') */
  basePluginType?: string;
  /** Plugin instance from RenderEngine */
  instance: any;
  /** Child plugin configuration */
  config: ModalChildPluginConfig;
  /** Container element */
  container: HTMLElement;
  /** Data source callback cleanup */
  dataSourceCallback?: () => void;
}

/**
 * Modal Plugin Class
 * 
 * Provides a highly customizable modal/dialog component that can:
 * - Display content or child plugins
 * - Support custom positioning and sizing
 * - Handle animations and backdrop
 * - Manage z-index and layering
 * - Respond to keyboard and click events
 * 
 * @example
 * ```json
 * {
 *   "pluginId": "modal",
 *   "config": {
 *     "title": "Edit Settings",
 *     "size": { "width": "600px", "height": "400px" },
 *     "position": { "x": "center", "y": "center" },
 *     "backdrop": { "show": true, "closeOnClick": true },
 *     "closeOnEsc": true,
 *     "children": [
 *       {
 *         "id": "settings-form",
 *         "pluginId": "input",
 *         "config": { ... }
 *       }
 *     ]
 *   }
 * }
 * ```
 */
export default class ModalPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'modal',
    name: 'Modal Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Highly customizable modal/dialog plugin for displaying content and child plugins',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'layout', 'child-management', 'modal-control'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        showHeader: { type: 'boolean', default: true },
        showFooter: { type: 'boolean', default: false },
        position: { type: 'object' },
        size: { type: 'object' },
        animation: { type: 'object' },
        backdrop: { type: 'object' },
        closeOnEsc: { type: 'boolean', default: true },
        showCloseButton: { type: 'boolean', default: true },
        zIndex: { type: 'number' },
        layout: { type: 'object' },
        children: { type: 'array' },
        centered: { type: 'boolean', default: true },
        closable: { type: 'boolean', default: true },
        maskClosable: { type: 'boolean', default: true },
        destroyOnClose: { type: 'boolean', default: false }
      }
    }
  };

  /** Plugin state */
  private childPlugins: ChildPluginInstance[] = [];
  private vueApp: any = null;
  private isOpen: boolean = false;
  private isOpenRef: { value: boolean } = { value: false };
  private theme: any = null;
  private resizeObserver: ResizeObserver | null = null;
  private originalOverflow: string = '';
  private eventUnsubscribes: Array<() => void> = [];
  private bodyElementRef: HTMLElement | null = null;

  constructor() {
    super();
  }

  /**
   * Default configuration
   */
  defaultConfig(): ModalConfig {
    return {
      title: 'Modal',
      showHeader: true,
      showFooter: false,
      showCloseButton: true,
      position: {
        x: 'center',
        y: 'center'
      },
      size: {
        width: 'medium',
        height: 'auto'
      },
      animation: {
        type: 'fade',
        duration: 300,
        easing: 'ease-in-out'
      },
      backdrop: {
        show: true,
        color: 'rgba(0, 0, 0, 0.5)',
        opacity: 0.5,
        closeOnClick: true
      },
      closeOnEsc: true,
      zIndex: 1100,
      centered: true,
      closable: true,
      maskClosable: true,
      destroyOnClose: false,
      layout: {
        type: 'flex',
        direction: 'column',
        gap: 16
      },
      children: []
    };
  }

  /**
   * Initialize the modal plugin
   */
  async initialize(_context?: any, config?: any): Promise<void> {
    this.setConfig(config || {});
  }

  /**
   * Render the modal
   */
  async render(container: HTMLElement, _data: any, config?: any): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }

    this.container = container;
    this.setConfig({ ...this.defaultConfig(), ...this.getConfig(), ...config });
    const currentConfig = this.getConfig();

    // Clear container and destroy existing Vue app
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }
    container.innerHTML = '';

    // Store original body overflow
    this.originalOverflow = document.body.style.overflow;

    // Determine initial open state based on overlayStyle
    const startHidden = currentConfig.overlayStyle && currentConfig.overlayStyle.display === 'none';
    this.isOpen = !startHidden;
    this.isOpenRef.value = this.isOpen;

    // Create Vue app with Modal component
    const self = this;
    this.vueApp = createApp({
      render() {
        return h(Modal, {
          config: currentConfig,
          isOpen: self.isOpenRef.value,
          onClose: () => {
            self.close();
          },
          onFooterButtonClick: (button: any) => {
            self.handleFooterButtonClick(button);
          },
          ref: (el: any) => {
            if (el && el.bodyElement && !self.bodyElementRef) {
              self.bodyElementRef = el.bodyElement;
              // Render child plugins once body element is available
              if (currentConfig.children && currentConfig.children.length > 0 && self.isOpen && self.bodyElementRef) {
                self.renderChildPlugins(self.bodyElementRef, currentConfig).catch(err => {
                  console.error(`[${self.metadata.id}] Error rendering child plugins:`, err);
                });
              }
              // Setup resize observer once body element is available
              if (self.bodyElementRef) {
                self.setupResizeObserver();
              }
            }
          }
        });
      },
      updated() {
        // Force reactivity update when isOpenRef changes
        this.$forceUpdate();
      }
    });

    // Ensure container doesn't interfere with page layout when modal is hidden
    // Use display: none to completely remove from grid layout flow
    if (startHidden) {
      container.style.display = 'none'; // Remove from grid layout entirely
      container.style.pointerEvents = 'none';
      container.style.visibility = 'hidden';
      container.style.height = '0';
      container.style.width = '0';
      container.style.overflow = 'hidden';
      container.style.position = 'fixed';
      container.style.top = '0';
      container.style.left = '0';
      container.style.zIndex = '-1'; // Negative z-index when hidden so it's behind everything
    } else {
      container.style.display = ''; // Restore display (inherit from grid layout)
      container.style.pointerEvents = 'auto';
      container.style.visibility = 'visible';
      // Restore z-index from config if available
      if (currentConfig.zIndex) {
        container.style.zIndex = String(currentConfig.zIndex);
      }
    }

    // Mount the Vue app
    this.vueApp.mount(container);

    // Setup event listeners for modal control
    this.setupEventListeners(currentConfig);

    // If starting hidden, don't prevent body scroll
    if (startHidden) {
      document.body.style.overflow = this.originalOverflow;
    } else {
      document.body.style.overflow = 'hidden';
    }
  }

  /**
   * Handle footer button click
   */
  private handleFooterButtonClick(button: any): void {
    if (button.action) {
      this.broadcastToPlugins(button.action, {
        buttonId: button.id,
        label: button.label,
        timestamp: Date.now()
      }, { scope: 'dashboard' });
    }
  }

  /**
   * Update the modal
   */
  async update(_data: any, config?: any): Promise<void> {
    try {
      this.setConfig({ ...this.getConfig(), ...config });

      // Force Vue to re-render with new config
      if (this.vueApp && this.vueApp._instance) {
        this.vueApp._instance.$forceUpdate();
      }

      // Update child plugins
      for (const child of this.childPlugins) {
        try {
          const { renderEngine } = await import('@/core/render-engine');
          await renderEngine.update(child.pluginId, undefined, child.config.config);
        } catch (error) {
          console.error(`[${this.metadata.id}] Error updating child plugin ${child.instanceId}:`, error);
        }
      }
    } catch (error) {
      console.error(`[${this.metadata.id}] Error updating ModalPlugin:`, error);
      throw error;
    }
  }

  /**
   * Resize the modal and child plugins
   */
  resize(): void {
    // Resize all child plugins
    for (const child of this.childPlugins) {
      try {
        if (child.instance && child.instance.resize) {
          child.instance.resize();
        }
      } catch (error) {
        console.error(`[${this.metadata.id}] Error resizing child plugin ${child.instanceId}:`, error);
      }
    }
  }

  /**
   * Set theme for modal and child plugins
   */
  setTheme(theme: string | object): void {
    this.theme = theme;
    
    // Apply theme to child plugins
    for (const child of this.childPlugins) {
      if (child.instance && child.instance.setTheme) {
        child.instance.setTheme(theme);
      }
    }
  }

  /**
   * Setup event listeners for modal control
   */
  private setupEventListeners(config: ModalConfig): void {
    // If modal has a modalId, listen for open/close events
    const modalId = config.modalId;
    if (!modalId) {
      return;
    }

    // Listen for open event
    const openUnsubscribe = this.subscribeToBroadcasts(`open-modal-${modalId}`, () => {
      this.open();
    });

    // Listen for close event
    const closeUnsubscribe = this.subscribeToBroadcasts(`close-modal-${modalId}`, () => {
      this.close();
    });

    this.eventUnsubscribes.push(openUnsubscribe, closeUnsubscribe);
  }

  /**
   * Destroy the modal and cleanup
   */
  async destroy(): Promise<void> {
    // Clean up event listeners
    this.eventUnsubscribes.forEach(unsubscribe => unsubscribe());
    this.eventUnsubscribes = [];

    // Clean up ResizeObserver
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    // Restore body overflow
    document.body.style.overflow = this.originalOverflow;

    // Destroy child plugins
    for (const child of this.childPlugins) {
      try {
        if (child.instance && child.instance.destroy) {
          await child.instance.destroy();
        }
      } catch (error) {
        console.error(`[${this.metadata.id}] Error destroying child plugin ${child.instanceId}:`, error);
      }
      
      // Clean up data source callbacks
      if (child.dataSourceCallback) {
        child.dataSourceCallback();
      }
    }

    this.childPlugins = [];

    // Destroy Vue app
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }

    // Clear container
    if (this.container) {
      this.container.innerHTML = '';
    }

    this.bodyElementRef = null;
    this.isOpen = false;
    this.isOpenRef.value = false;
  }

  /**
   * Open the modal programmatically
   */
  async open(): Promise<void> {
    if (this.isOpen) {
      return;
    }

    this.isOpen = true;
    this.isOpenRef.value = true;
    
    // Make container visible and interactive when modal opens
    if (this.container) {
      this.container.style.display = ''; // Restore display (inherit from grid layout)
      this.container.style.pointerEvents = 'auto';
      this.container.style.visibility = 'visible';
      // Reset dimensions to allow modal to size itself
      this.container.style.height = '';
      this.container.style.width = '';
      this.container.style.overflow = '';
      // Restore z-index from config
      const currentConfig = this.getConfig();
      if (currentConfig.zIndex) {
        this.container.style.zIndex = String(currentConfig.zIndex);
      }
    }
    
    // Emit event to notify grid layout that modal is now visible
    // Use the plugin instance ID from config, not the plugin type ID
    const pluginInstanceId = (this.getConfig() as any)?.id || this.metadata.id;
    const { eventBus } = await import('@/core/event-bus');
    // Use emit instead of emitTyped since this is a custom event type
    eventBus.emit('plugin:visibility-changed', {
      timestamp: Date.now(),
      source: this.metadata.id,
      pluginId: pluginInstanceId,
      data: { visible: true, pluginId: pluginInstanceId }
    });
    
    // Trigger Vue reactivity update
    if (this.vueApp && this.vueApp._instance) {
      this.vueApp._instance.$forceUpdate();
    }
    
    // Prevent body scroll when modal opens
    document.body.style.overflow = 'hidden';
    
    // Render child plugins if body element is available
    const currentConfig = this.getConfig();
    if (currentConfig.children && currentConfig.children.length > 0 && this.bodyElementRef) {
      this.renderChildPlugins(this.bodyElementRef, currentConfig).catch(err => {
        console.error(`[${this.metadata.id}] Error rendering child plugins on open:`, err);
      });
    }
  }

  /**
   * Close the modal programmatically
   */
  async close(): Promise<void> {
    if (!this.isOpen) {
      return;
    }

    const currentConfig = this.getConfig();
    
    if (currentConfig.destroyOnClose) {
      this.destroy();
    } else {
      // Update reactive ref to trigger v-if hiding in Vue
      this.isOpen = false;
      this.isOpenRef.value = false;
      
      // Hide container to prevent it from covering page content and remove from grid layout
      if (this.container) {
        this.container.style.display = 'none'; // Remove from grid layout entirely
        this.container.style.pointerEvents = 'none';
        this.container.style.visibility = 'hidden';
        this.container.style.height = '0';
        this.container.style.width = '0';
        this.container.style.overflow = 'hidden';
        this.container.style.position = 'fixed';
        this.container.style.top = '0';
        this.container.style.left = '0';
        this.container.style.zIndex = '-1'; // Negative z-index when hidden so it's behind everything
      }
      
      // Emit event to notify grid layout that modal is now hidden
      // Use the plugin instance ID from config, not the plugin type ID
      const pluginInstanceId = currentConfig?.id || this.metadata.id;
      const { eventBus } = await import('@/core/event-bus');
      // Use emit instead of emitTyped since this is a custom event type
      eventBus.emit('plugin:visibility-changed', {
        timestamp: Date.now(),
        source: this.metadata.id,
        pluginId: pluginInstanceId,
        data: { visible: false, pluginId: pluginInstanceId }
      });
      
      // Trigger Vue reactivity update
      if (this.vueApp && this.vueApp._instance) {
        this.vueApp._instance.$forceUpdate();
      }
      
      // Restore body scroll when modal closes
      document.body.style.overflow = this.originalOverflow;
    }
  }

  /**
   * Setup resize observer for modal body element
   */
  private setupResizeObserver(): void {
    // Clean up existing observer
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (typeof ResizeObserver === 'undefined' || !this.bodyElementRef) {
      return;
    }

    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
    });
    
    this.resizeObserver.observe(this.bodyElementRef);
  }

  /**
   * Render child plugins
   */
  private async renderChildPlugins(container: HTMLElement, config: ModalConfig): Promise<void> {
    const layout = config.layout || this.defaultConfig().layout!;
    
    // Setup container layout
    const existingStyles = container.style.cssText;
    if (layout.type === 'grid') {
      container.style.cssText = existingStyles + `
        display: grid;
        grid-template-columns: repeat(${layout.gridColumns || 2}, 1fr);
        grid-template-rows: repeat(${layout.gridRows || 2}, 1fr);
        gap: ${layout.gap || 16}px;
        height: 100%;
        width: 100%;
      `;
    } else if (layout.type === 'flex') {
      const flexDirection = layout.direction || 'column';
      container.style.cssText = existingStyles + `
        display: flex;
        flex-direction: ${flexDirection};
        gap: ${layout.gap || 16}px;
        height: 100%;
        width: 100%;
        ${layout.justifyContent ? `justify-content: ${layout.justifyContent};` : ''}
        ${layout.alignItems ? `align-items: ${layout.alignItems};` : ''}
      `;
    }

    const { renderEngine } = await import('@/core/render-engine');

    for (const childConfig of config.children || []) {
      try {
        const childContainer = document.createElement('div');
        childContainer.className = 'modal-child-container';
        
        // Setup child container sizing
        let sizingStyles = '';
        if (layout.type === 'flex') {
          sizingStyles = `flex: 1 1 0%; min-height: 0; width: 100%;`;
        } else if (layout.type === 'grid') {
          sizingStyles = `width: 100%; height: 100%;`;
        }
        
        childContainer.style.cssText = `
          ${sizingStyles}
          min-width: 0;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
        `;

        const uniqueInstanceId = childConfig.id || `${this.metadata.id}-child-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const pluginType = childConfig.pluginId;
        const compositePluginId = `${pluginType}-modal-child-${uniqueInstanceId}`;

        let childData: any = undefined;
        if (childConfig.dataSource) {
          try {
            const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');
            const unifiedData = await dataSourceManager.fetchData(childConfig.dataSource);
            childData = unifiedData || undefined;
          } catch (error) {
            console.error(`[${this.metadata.id}] Failed to fetch data for child:`, error);
          }
        }

        const renderResult = await renderEngine.render(
          compositePluginId,
          childContainer,
          childData || undefined,
          {
            config: childConfig.config || {},
            theme: this.theme
          }
        );

        if (renderResult.success) {
          this.childPlugins.push({
            pluginId: compositePluginId,
            instanceId: uniqueInstanceId,
            basePluginType: pluginType,
            instance: renderResult.instance,
            config: childConfig,
            container: childContainer
          });
        }

        container.appendChild(childContainer);
      } catch (error) {
        console.error(`[${this.metadata.id}] Failed to render child plugin:`, error);
      }
    }
  }

}

