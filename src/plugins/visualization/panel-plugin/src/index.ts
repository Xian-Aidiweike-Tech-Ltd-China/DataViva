import { h, createApp } from 'vue';
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { NCard, NButton, NSpace, NInput, NSelect } from 'naive-ui';

// Panel configuration interfaces
export interface PanelPosition {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

export interface PanelBackground {
  type?: 'solid' | 'gradient' | 'image' | 'pattern';
  color?: string;
  gradient?: {
    type?: 'linear' | 'radial';
    colors?: string[];
    angle?: number; // For linear gradients
    position?: string; // For radial gradients
  };
  image?: {
    url: string;
    position?: string;
    size?: 'cover' | 'contain' | 'auto';
    repeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
    opacity?: number;
  };
  pattern?: {
    type: 'dots' | 'lines' | 'grid' | 'diagonal';
    color?: string;
    size?: number;
    opacity?: number;
  };
  opacity?: number; // Overall background opacity
}

export interface PanelLayout {
  type?: 'flex' | 'grid' | 'absolute';
  direction?: 'row' | 'column';
  gap?: number;
  justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
  gridColumns?: number;
}

export interface ChildPluginConfig {
  id: string;
  pluginId: string;
  config?: any;
  position?: PanelPosition;
}

export interface PanelConfig {
  title: string;
  showHeader: boolean;
  background?: PanelBackground;
  layout?: PanelLayout;
  children?: ChildPluginConfig[];
}

// Child plugin instance interface
interface ChildPluginInstance {
  plugin: any;
  config: ChildPluginConfig;
  container: HTMLElement;
}

// Vue component for panel rendering
const PanelComponent = {
  props: {
    config: {
      type: Object as () => PanelConfig,
      default: (): PanelConfig => ({
        title: 'My Panel',
        showHeader: true,
        background: {
          type: 'solid',
          color: '#ffffff',
          opacity: 1
        },
        children: []
      })
    }
  },
  setup(props: { config: PanelConfig }) {
    return () => h('div', {
      class: 'panel-container',
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }
    }, [
      props.config.showHeader ? h('div', {
        class: 'panel-header',
        style: {
          padding: '12px 16px',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f5f5f5'
        }
      }, props.config.title) : null,
      h('div', {
        class: 'panel-content',
        style: {
          flex: 1,
          padding: '16px',
          overflow: 'auto'
        }
      }, 'Panel content will be rendered here')
    ]);
  }
};

export default class PanelPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'panel-plugin',
    name: 'Panel Plugin',
    version: '1.0.0',
    type: 'panel' as PluginType,
    description: 'Container panel plugin for organizing and managing child plugins',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'layout', 'child-management'],
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'My Panel' },
        showHeader: { type: 'boolean', default: true },
        background: { type: 'object' },
        layout: { type: 'object' },
        children: { type: 'array' }
      }
    }
  };

  // Plugin state
  private childPlugins: ChildPluginInstance[] = [];

  constructor() {
    super();
  }

  // Default configuration
  defaultConfig() {
    return {
      title: 'My Panel',
      showHeader: true,
      background: {
        type: 'solid',
        color: '#ffffff',
        opacity: 1
      },
      layout: {
        type: 'flex',
        direction: 'column',
        gap: 16,
        justifyContent: 'start',
        alignItems: 'stretch'
      },
      children: []
    };
  }

  // Vue component to render
  component() {
    return PanelComponent;
  }

  // Initialize the plugin
  async initialize(config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    console.log(`[${this.metadata.id}] PanelPlugin initialized`);
  }

  // Render the panel
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }

    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    if (data) {
      this.setData(data);
    }

    container.innerHTML = '';

    // Create panel structure
    const panelDiv = document.createElement('div');
    panelDiv.className = 'panel-container';
    panelDiv.style.cssText = `
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      background: ${this.generateBackgroundCSS(this.getConfig().background || { type: 'solid', color: '#ffffff', opacity: 1 })};
      border-radius: 4px;
      overflow: hidden;
    `;

    // Create header if enabled
    if (this.getConfig().showHeader) {
      const header = document.createElement('div');
      header.className = 'panel-header';
      header.style.cssText = `
        padding: 12px 16px;
        background: #f5f5f5;
        border-bottom: 1px solid #e0e0e0;
        font-weight: 600;
        font-size: 14px;
      `;
      header.textContent = this.getConfig().title || 'My Panel';
      panelDiv.appendChild(header);
    }

    // Create content area
    const contentDiv = document.createElement('div');
    contentDiv.className = 'panel-content';
    contentDiv.style.cssText = `
      flex: 1;
      padding: 16px;
      overflow: auto;
    `;

    // Render child plugins
    if (this.getConfig().children && this.getConfig().children.length > 0) {
      await this.renderChildPlugins(contentDiv);
    } else {
      contentDiv.textContent = 'No child plugins configured';
    }

    panelDiv.appendChild(contentDiv);
    container.appendChild(panelDiv);

    console.log(`[${this.metadata.id}] Panel rendered with config:`, this.getConfig());
  }

  // Update the panel
  async update(data: any, config?: any): Promise<void> {
    try {
      this.setConfig({ ...this.getConfig(), ...config });
      if (data) {
        this.setData(data);
      }
      console.log(`[${this.metadata.id}] Panel updated with data:`, data);
      
      // Update child plugins
      for (const child of this.childPlugins) {
        if (child.plugin.update) {
          await child.plugin.update(data, config);
        }
      }
    } catch (error) {
      console.error(`[${this.metadata.id}] Error updating PanelPlugin:`, error);
      throw error;
    }
  }

  // Resize the panel
  resize(): void {
    this.handleResize({ width: this.container?.clientWidth || 0, height: this.container?.clientHeight || 0, x: this.container?.offsetLeft || 0, y: this.container?.offsetTop || 0 });
    console.log(`[${this.metadata.id}] Panel resized`);
  }

  // Set theme
  setTheme(theme: string | object): void {
    console.log(`[${this.metadata.id}] Theme set:`, theme);
    // Apply theme to panel and child plugins
    for (const child of this.childPlugins) {
      if (child.plugin.setTheme) {
        child.plugin.setTheme(theme);
      }
    }
  }

  // Destroy the panel
  async destroy(): Promise<void> {
    console.log(`[${this.metadata.id}] Destroying panel`);
    
    // Destroy child plugins
    for (const child of this.childPlugins) {
      if (child.plugin.destroy) {
        await child.plugin.destroy();
      }
    }
    
    this.childPlugins = [];
    
    if (this.container) {
      this.container.innerHTML = '';
    }
    
    console.log(`[${this.metadata.id}] Panel destroyed`);
  }

  // Render child plugins
  private async renderChildPlugins(container: HTMLElement): Promise<void> {
    for (const childConfig of this.getConfig().children || []) {
      try {
        // Create container for child plugin
        const childContainer = document.createElement('div');
        childContainer.className = 'child-plugin-container';
        childContainer.style.cssText = `
          width: 100%;
          height: 100%;
          min-width: 200px;
          min-height: 200px;
          border-radius: 4px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
        `;

        // Load and instantiate child plugin
        const { pluginLoader } = await import('@/core/plugin-system/plugin-loader');
        const PluginClass = await pluginLoader.loadPlugin(childConfig.pluginId);
        
        if (!PluginClass) {
          throw new Error(`Plugin not found: ${childConfig.pluginId}`);
        }

        const childPlugin = new PluginClass();
        
        // Initialize child plugin
        await childPlugin.initialize(childConfig.config);
        await childPlugin.render(childContainer, null, childConfig.config);

        // Store child plugin instance
        this.childPlugins.push({
          plugin: childPlugin,
          config: childConfig,
          container: childContainer
        });

        container.appendChild(childContainer);
        console.log(`[${this.metadata.id}] Child plugin ${childConfig.id} (${childConfig.pluginId}) rendered`);
      } catch (error) {
        console.error(`[${this.metadata.id}] Failed to render child plugin ${childConfig.id}:`, error);
        
        // Create error placeholder
        const errorDiv = document.createElement('div');
        errorDiv.className = 'child-plugin-error';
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
        `;
        errorDiv.textContent = `Error loading plugin: ${childConfig.pluginId}`;
        container.appendChild(errorDiv);
      }
    }
  }

  // Generate background CSS
  private generateBackgroundCSS(background: PanelBackground): string {
    if (!background || background.type === 'solid') {
      const color = background?.color || '#ffffff';
      const opacity = background?.opacity || 1;
      return `rgba(${this.hexToRgb(color)}, ${opacity})`;
    }
    
    if (background.type === 'gradient' && background.gradient) {
      const { type, colors, angle } = background.gradient;
      const colorStops = colors?.join(', ') || '#ffffff, #f0f0f0';
      
      if (type === 'linear') {
        return `linear-gradient(${angle || 0}deg, ${colorStops})`;
      } else {
        return `radial-gradient(circle, ${colorStops})`;
      }
    }
    
    if (background.type === 'image' && background.image) {
      const { url, size, position, repeat, opacity } = background.image;
      return `url(${url}) ${position || 'center'} / ${size || 'cover'} ${repeat || 'no-repeat'}`;
    }
    
    return '#ffffff';
  }

  // Convert hex to RGB
  private hexToRgb(hex: string): string {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (result) {
      const r = parseInt(result[1], 16);
      const g = parseInt(result[2], 16);
      const b = parseInt(result[3], 16);
      return `${r}, ${g}, ${b}`;
    }
    return '255, 255, 255';
  }
}
