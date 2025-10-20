import { h } from 'vue';
import type {
  IVisualizationPlugin,
  PluginManifest,
  PluginContext,
  PluginType
} from 'visualization-platform';
import type { ValidationResult } from 'visualization-platform';

// Child plugin configuration interface
interface ChildPluginConfig {
  id: string;
  pluginId: string;
  config: any;
  position?: {
    x?: number;
    y?: number;
    w?: number;
    h?: number;
  };
}

// Panel layout configuration
interface PanelLayout {
  type: 'flex' | 'grid' | 'absolute';
  direction?: 'row' | 'column'; // For flex layout
  gridColumns?: number; // For grid layout
  gap?: number; // Gap between children
  justifyContent?: 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'start' | 'center' | 'end' | 'stretch';
}

// Panel background configuration
interface PanelBackground {
  type?: 'solid' | 'gradient' | 'image' | 'pattern';
  theme?: string; // Reference to theme background by name
  color?: string; // For solid backgrounds
  gradient?: {
    type: 'linear' | 'radial';
    colors: string[];
    angle?: number; // For linear gradients
    position?: string; // For radial gradients
  };
  image?: {
    url: string;
    position?: string;
    size?: string;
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

interface PanelConfig {
  title: string;
  showHeader: boolean;
  background?: PanelBackground; // Enhanced from backgroundColor
  layout?: PanelLayout;
  children?: ChildPluginConfig[];
}

// Child plugin instance interface
interface ChildPluginInstance {
  plugin: IVisualizationPlugin;
  config: ChildPluginConfig;
  container: HTMLElement;
}

// Vue component for the panel
const PanelComponent = {
  name: 'Panel',
  props: {
    config: {
      type: Object as () => PanelConfig,
      default: (): PanelConfig => ({
        title: 'My Panel',
        showHeader: true,
        backgroundColor: '#ffffff',
        children: []
      })
    }
  },
  setup(props: { config: PanelConfig }) {
    return () => h('div', {
      class: 'panel',
      style: {
        backgroundColor: props.config.backgroundColor,
        padding: '16px',
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }
    }, [
      props.config.showHeader && h('h2', { class: 'panel-header' }, props.config.title),
      h('div', { 
        class: 'panel-content',
        style: {
          flex: 1,
          minHeight: 0
        }
      }, 'Panel Content')
    ]);
  }
};

export default class PanelPlugin implements IVisualizationPlugin {
  // Plugin metadata
  id = 'panel';
  name = 'Panel';
  version = '1.0.0';
  type: PluginType = 'visualization';
  category = 'visualization' as const;

  // Plugin state
  private context: PluginContext | null = null;
  private container: HTMLElement | null = null;
  private config: PanelConfig;
  private childPlugins: ChildPluginInstance[] = [];

  // Event handling methods - implementing IVisualizationPlugin interface
  onEvent(event: string, callback: (data: any) => void): void {
    this.context?.logger?.debug(`Panel event listener added: ${event}`);
    // Forward events to child plugins if needed
    this.childPlugins.forEach(child => {
      if (child.plugin.onEvent) {
        child.plugin.onEvent(event, callback);
      }
    });
  }

  offEvent(event: string, callback: (data: any) => void): void {
    this.context?.logger?.debug(`Panel event listener removed: ${event}`);
    // Forward events to child plugins if needed
    this.childPlugins.forEach(child => {
      if (child.plugin.offEvent) {
        child.plugin.offEvent(event, callback);
      }
    });
  }

  getConfig(): any {
    return this.config;
  }

  setConfig(config: any): void {
    this.config = { ...this.config, ...config };
  }

  validateConfig(config: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (config.title && typeof config.title !== 'string') {
      errors.push('Title must be a string');
    }

    if (config.showHeader !== undefined && typeof config.showHeader !== 'boolean') {
      errors.push('showHeader must be a boolean');
    }

    if (config.backgroundColor && typeof config.backgroundColor !== 'string') {
      errors.push('backgroundColor must be a string');
    }

    if (config.children && !Array.isArray(config.children)) {
      errors.push('children must be an array');
    }

    if (config.children) {
      config.children.forEach((child: any, index: number) => {
        if (!child.pluginId || typeof child.pluginId !== 'string') {
          errors.push(`Child ${index}: pluginId must be a string`);
        }
        if (!child.id || typeof child.id !== 'string') {
          errors.push(`Child ${index}: id must be a string`);
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }

  // Plugin manifest
  manifest: PluginManifest = {
    id: this.id,
    name: this.name,
    version: this.version,
    type: this.type,
    category: this.category,
    entry: './index.js',
    description: 'A customizable panel component for displaying content and child visualization plugins',
    author: 'Visualization Platform Team',
    capabilities: ['panel', 'content-display', 'custom-styling', 'child-plugins'],
    platformVersion: '1.0.0',
    configSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'The title of the panel',
          default: 'My Panel'
        },
        showHeader: {
          type: 'boolean',
          description: 'Whether to show the panel header',
          default: true
        },
        background: {
          type: 'object',
          description: 'Background configuration for the panel',
          properties: {
            type: {
              type: 'string',
              enum: ['solid', 'gradient', 'image', 'pattern'],
              description: 'Type of background',
              default: 'solid'
            },
            color: {
              type: 'string',
              description: 'Solid background color (for solid type)',
              default: '#ffffff'
            },
            gradient: {
              type: 'object',
              description: 'Gradient configuration (for gradient type)',
              properties: {
                type: {
                  type: 'string',
                  enum: ['linear', 'radial'],
                  description: 'Type of gradient'
                },
                colors: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Array of gradient colors'
                },
                angle: {
                  type: 'number',
                  description: 'Angle for linear gradients (degrees)',
                  minimum: 0,
                  maximum: 360
                },
                position: {
                  type: 'string',
                  description: 'Position for radial gradients (e.g., "center", "top left")'
                }
              }
            },
            image: {
              type: 'object',
              description: 'Image configuration (for image type)',
              properties: {
                url: {
                  type: 'string',
                  description: 'URL of the background image'
                },
                position: {
                  type: 'string',
                  description: 'Background position (e.g., "center", "top left")',
                  default: 'center'
                },
                size: {
                  type: 'string',
                  description: 'Background size (e.g., "cover", "contain", "100px 100px")',
                  default: 'cover'
                },
                repeat: {
                  type: 'string',
                  enum: ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'],
                  description: 'Background repeat behavior',
                  default: 'no-repeat'
                },
                opacity: {
                  type: 'number',
                  description: 'Image opacity (0-1)',
                  minimum: 0,
                  maximum: 1,
                  default: 1
                }
              }
            },
            pattern: {
              type: 'object',
              description: 'Pattern configuration (for pattern type)',
              properties: {
                type: {
                  type: 'string',
                  enum: ['dots', 'lines', 'grid', 'diagonal'],
                  description: 'Type of pattern'
                },
                color: {
                  type: 'string',
                  description: 'Pattern color',
                  default: 'rgba(0,0,0,0.1)'
                },
                size: {
                  type: 'number',
                  description: 'Pattern size in pixels',
                  minimum: 1,
                  default: 20
                },
                opacity: {
                  type: 'number',
                  description: 'Pattern opacity (0-1)',
                  minimum: 0,
                  maximum: 1,
                  default: 0.1
                }
              }
            },
            opacity: {
              type: 'number',
              description: 'Overall background opacity (0-1)',
              minimum: 0,
              maximum: 1,
              default: 1
            }
          }
        },
        layout: {
          type: 'object',
          description: 'Layout configuration for child plugins',
          properties: {
            type: {
              type: 'string',
              enum: ['flex', 'grid', 'absolute'],
              description: 'Layout type for arranging child plugins',
              default: 'flex'
            },
            direction: {
              type: 'string',
              enum: ['row', 'column'],
              description: 'Direction for flex layout',
              default: 'column'
            },
            gridColumns: {
              type: 'number',
              description: 'Number of columns for grid layout',
              minimum: 1,
              maximum: 12,
              default: 12
            },
            gap: {
              type: 'number',
              description: 'Gap between child plugins in pixels',
              minimum: 0,
              default: 16
            },
            justifyContent: {
              type: 'string',
              enum: ['start', 'center', 'end', 'space-between', 'space-around', 'space-evenly'],
              description: 'Justification for flex layout',
              default: 'start'
            },
            alignItems: {
              type: 'string',
              enum: ['start', 'center', 'end', 'stretch'],
              description: 'Alignment for flex layout',
              default: 'stretch'
            }
          }
        },
        children: {
          type: 'array',
          description: 'Child plugins to render inside the panel',
          items: {
            type: 'object',
            properties: {
              id: {
                type: 'string',
                description: 'Unique identifier for the child plugin'
              },
              pluginId: {
                type: 'string',
                description: 'Plugin type (echarts, table, etc.)'
              },
              config: {
                type: 'object',
                description: 'Configuration for the child plugin'
              },
              position: {
                type: 'object',
                description: 'Positioning within the panel',
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                  w: { type: 'number' },
                  h: { type: 'number' }
                }
              }
            },
            required: ['id', 'pluginId']
          }
        }
      }
    },
    defaultConfig: {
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
    }
  };

  constructor() {
    this.config = { ...this.manifest.defaultConfig } as PanelConfig;
  }

  // Default configuration
  defaultConfig() {
    return this.manifest.defaultConfig;
  }

  // Vue component to render
  component() {
    return PanelComponent;
  }

  // Initialize the plugin
  async initialize(context: PluginContext, config?: Partial<PanelConfig>): Promise<void> {
    try {
      this.context = context;
      this.config = { ...this.manifest.defaultConfig, ...config } as PanelConfig;
      this.context.logger?.info('PanelPlugin initialized');
    } catch (error) {
      this.context?.logger?.error('Failed to initialize PanelPlugin:', error);
      throw error;
    }
  }

  // Execute the plugin with data
  async execute(data: unknown): Promise<void> {
    try {
      this.context?.logger?.info('Panel plugin executed with data:', data);
      // Forward data to child plugins
      for (const child of this.childPlugins) {
        if (child.plugin.execute) {
          await child.plugin.execute(data);
        }
      }
    } catch (error) {
      this.context?.logger?.error('Error executing PanelPlugin:', error);
      throw error;
    }
  }

  // Clean up resources
  async terminate(): Promise<void> {
    try {
      this.context?.logger?.info(`${this.name} plugin terminated`);
      await this.destroyChildPlugins();
      this.destroy();
    } catch (error) {
      this.context?.logger?.error('Error terminating PanelPlugin:', error);
      throw error;
    }
  }

  // Render the panel
  async render(config: Partial<PanelConfig>, container: HTMLElement): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }

    try {
      this.container = container;
      this.config = { ...this.config, ...config } as PanelConfig;

      // Clear container
      container.innerHTML = '';

      // Create panel wrapper
      const panelDiv = document.createElement('div');
      panelDiv.className = 'panel';
      
      // Apply background styling
      const backgroundCSS = this.generateBackgroundCSS(this.config.background || { type: 'solid', color: '#ffffff', opacity: 1 });
      panelDiv.style.cssText = `
        ${backgroundCSS};
        padding: 16px;
        border-radius: 4px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        height: 100%;
        display: flex;
        flex-direction: column;
      `;

      // Add header if needed
      if (this.config.showHeader) {
        const header = document.createElement('h2');
        header.className = 'panel-header';
        header.textContent = this.config.title;
        header.style.cssText = `
          margin: 0 0 16px 0;
          font-size: 18px;
          font-weight: 600;
          color: #1a202c;
        `;
        panelDiv.appendChild(header);
      }

      // Create content area
      const contentDiv = document.createElement('div');
      contentDiv.className = 'panel-content';
      
      // Apply layout configuration
      const defaultLayout: PanelLayout = {
        type: 'flex',
        direction: 'column',
        gap: 16,
        justifyContent: 'start',
        alignItems: 'stretch'
      };
      const layout = this.config.layout || defaultLayout;
      let contentStyle = `
        flex: 1;
        min-height: 0;
        gap: ${layout.gap || 16}px;
      `;
      
      if (layout.type === 'flex') {
        contentStyle += `
          display: flex;
          flex-direction: ${layout.direction || 'column'};
          justify-content: ${layout.justifyContent || 'start'};
          align-items: ${layout.alignItems || 'stretch'};
        `;
      } else if (layout.type === 'grid') {
        contentStyle += `
          display: grid;
          grid-template-columns: repeat(${layout.gridColumns || 12}, 1fr);
          justify-items: ${layout.justifyContent || 'start'};
          align-items: ${layout.alignItems || 'stretch'};
        `;
      } else if (layout.type === 'absolute') {
        contentStyle += `
          position: relative;
        `;
      }
      
      contentDiv.style.cssText = contentStyle;

      panelDiv.appendChild(contentDiv);
      container.appendChild(panelDiv);

      // Render child plugins
      if (this.config.children && this.config.children.length > 0) {
        await this.renderChildPlugins(contentDiv);
      } else {
        // Show default content
        contentDiv.textContent = 'Panel Content';
        contentDiv.style.display = 'flex';
        contentDiv.style.alignItems = 'center';
        contentDiv.style.justifyContent = 'center';
        contentDiv.style.color = '#718096';
        contentDiv.style.fontSize = '14px';
      }

      this.context?.logger?.info('Panel rendered with config:', this.config);
    } catch (error) {
      this.context?.logger?.error('Error rendering PanelPlugin:', error);
      throw error;
    }
  }

  // Update the panel with new data
  async update(data: unknown): Promise<void> {
    try {
      this.context?.logger?.info('Panel updated with data:', data);
      // Forward data to child plugins
      for (const child of this.childPlugins) {
        if (child.plugin.update) {
          await child.plugin.update(data);
        }
      }
    } catch (error) {
      this.context?.logger?.error('Error updating PanelPlugin:', error);
      throw error;
    }
  }

  // Handle resize events
  resize(): void {
    try {
      this.context?.logger?.debug('Panel resized');
      // Forward resize to child plugins
      this.childPlugins.forEach(child => {
        if (child.plugin.resize) {
          child.plugin.resize();
        }
      });
    } catch (error) {
      this.context?.logger?.error('Error resizing PanelPlugin:', error);
    }
  }

  // Clean up the panel
  destroy(): void {
    try {
      this.destroyChildPlugins();
      if (this.container) {
        this.container.innerHTML = '';
        this.container = null;
      }
      this.context?.logger?.info('Panel destroyed');
    } catch (error) {
      this.context?.logger?.error('Error destroying PanelPlugin:', error);
    }
  }

  // Generate CSS from background configuration
  private generateBackgroundCSS(background: PanelBackground): string {
    // Get theme from context or use fallback
    const theme = this.context?.theme;

    // If no background specified, use global panelBackground from theme
    if (!background || (!background.type && !background.theme)) {
      if (theme?.variables?.panelBackground) {
        background = { ...theme.variables.panelBackground };
      } else {
        background = { type: 'solid', color: '#ffffff', opacity: 1 };
      }
    }

    // Resolve theme background reference
    if (background.theme && theme?.backgrounds?.[background.theme]) {
      background = { ...theme.backgrounds[background.theme], ...background };
      delete background.theme; // Remove theme reference after resolving
    }

    const styles: string[] = [];
    const opacity = background.opacity ?? 1;

    switch (background.type) {
      case 'solid':
        if (background.color) {
          styles.push(`background-color: ${background.color}`);
        }
        break;

      case 'gradient':
        if (background.gradient) {
          const { type, colors, angle, position } = background.gradient;
          if (type === 'linear') {
            const angleStr = angle !== undefined ? `${angle}deg` : '0deg';
            styles.push(`background: linear-gradient(${angleStr}, ${colors.join(', ')})`);
          } else if (type === 'radial') {
            const positionStr = position || 'center';
            styles.push(`background: radial-gradient(circle at ${positionStr}, ${colors.join(', ')})`);
          }
        }
        break;

      case 'image':
        if (background.image) {
          const { url, position = 'center', size = 'cover', repeat = 'no-repeat', opacity: imgOpacity = 1 } = background.image;
          styles.push(`background-image: url(${url})`);
          styles.push(`background-position: ${position}`);
          styles.push(`background-size: ${size}`);
          styles.push(`background-repeat: ${repeat}`);
          if (imgOpacity < 1) {
            styles.push(`opacity: ${imgOpacity}`);
          }
        }
        break;

      case 'pattern':
        if (background.pattern) {
          const { type, color = 'rgba(0,0,0,0.1)', size = 20 } = background.pattern;
          const patternCSS = this.generatePatternCSS(type, color, size);
          styles.push(patternCSS);
        }
        break;
    }

    if (opacity < 1) {
      styles.push(`opacity: ${opacity}`);
    }

    return styles.join('; ');
  }

  // Generate CSS for pattern backgrounds
  private generatePatternCSS(type: string, color: string, size: number): string {
    const patterns: { [key: string]: string } = {
      dots: `
        background-image: radial-gradient(circle, ${color} 1px, transparent 1px);
        background-size: ${size}px ${size}px;
      `,
      lines: `
        background-image: linear-gradient(90deg, ${color} 1px, transparent 1px);
        background-size: ${size}px ${size}px;
      `,
      grid: `
        background-image: 
          linear-gradient(${color} 1px, transparent 1px),
          linear-gradient(90deg, ${color} 1px, transparent 1px);
        background-size: ${size}px ${size}px;
      `,
      diagonal: `
        background-image: 
          linear-gradient(45deg, ${color} 1px, transparent 1px),
          linear-gradient(-45deg, ${color} 1px, transparent 1px);
        background-size: ${size}px ${size}px;
      `
    };

    return patterns[type] || patterns.dots;
  }

  // Render child plugins
  private async renderChildPlugins(container: HTMLElement): Promise<void> {
    if (!this.config.children) return;

    // Clean up existing child plugins
    await this.destroyChildPlugins();

    const defaultLayout: PanelLayout = {
      type: 'flex',
      direction: 'column',
      gap: 16,
      justifyContent: 'start',
      alignItems: 'stretch'
    };
    const layout = this.config.layout || defaultLayout;

    for (const childConfig of this.config.children) {
      try {
        // Create child container
        const childContainer = document.createElement('div');
        childContainer.className = `panel-child-${childConfig.id}`;
        
        let childStyle = `
          border-radius: 4px;
          overflow: hidden;
        `;

        // Apply layout-specific styling
        if (layout.type === 'flex') {
          childStyle += `
            flex: ${childConfig.position?.w ? `0 0 ${childConfig.position.w * 100}px` : '1'};
            min-height: 200px;
          `;
        } else if (layout.type === 'grid') {
          const colStart = (childConfig.position?.x || 0) + 1;
          const colSpan = childConfig.position?.w || 1;
          const rowStart = (childConfig.position?.y || 0) + 1;
          const rowSpan = childConfig.position?.h || 1;
          
          childStyle += `
            grid-column: ${colStart} / span ${colSpan};
            grid-row: ${rowStart} / span ${rowSpan};
            min-height: 200px;
          `;
        } else if (layout.type === 'absolute') {
          childStyle += `
            position: absolute;
            left: ${childConfig.position?.x || 0}px;
            top: ${childConfig.position?.y || 0}px;
            width: ${childConfig.position?.w || 200}px;
            height: ${childConfig.position?.h || 200}px;
          `;
        } else {
          // Default flex behavior
          childStyle += `
            flex: 1;
            min-height: 200px;
          `;
        }

        childContainer.style.cssText = childStyle;
        container.appendChild(childContainer);

        // Load and initialize child plugin
        const childPlugin = await this.createChildPlugin(childConfig);
        const childContext = {
          ...this.context!,
          logger: {
            ...this.context!.logger!,
            info: (...args: any[]) => console.log(`[Panel:${childConfig.id}]`, ...args),
            warn: (...args: any[]) => console.warn(`[Panel:${childConfig.id}]`, ...args),
            error: (...args: any[]) => console.error(`[Panel:${childConfig.id}]`, ...args),
            debug: (...args: any[]) => console.debug(`[Panel:${childConfig.id}]`, ...args)
          }
        };

        await childPlugin.initialize(childContext, childConfig.config);
        await childPlugin.render(childConfig.config, childContainer);

        // Store child plugin instance
        this.childPlugins.push({
          plugin: childPlugin,
          config: childConfig,
          container: childContainer
        });

        this.context?.logger?.info(`Child plugin ${childConfig.id} (${childConfig.pluginId}) rendered`);
      } catch (error) {
        this.context?.logger?.error(`Failed to render child plugin ${childConfig.id}:`, error);
        // Create error placeholder
        const errorDiv = document.createElement('div');
        errorDiv.textContent = `Error loading ${childConfig.pluginId}`;
        errorDiv.style.cssText = `
          padding: 16px;
          background-color: #fed7d7;
          color: #c53030;
          border-radius: 4px;
          font-size: 14px;
        `;
        container.appendChild(errorDiv);
      }
    }
  }

  // Create child plugin instance
  private async createChildPlugin(childConfig: ChildPluginConfig): Promise<IVisualizationPlugin> {
    let PluginClass;

    switch (childConfig.pluginId) {
      case 'echarts':
        PluginClass = (await import('@/plugins/visualization/echarts-plugin/src/index')).default;
        break;
      case 'table':
        PluginClass = (await import('@/plugins/visualization/table-plugin/src/index')).default;
        break;
      case 'panel':
        PluginClass = (await import('@/plugins/visualization/panel-plugin/src/index')).default;
        break;
      default:
        throw new Error(`Unknown plugin type: ${childConfig.pluginId}`);
    }

    return new PluginClass();
  }

  // Destroy child plugins
  private async destroyChildPlugins(): Promise<void> {
    for (const child of this.childPlugins) {
      try {
        if (child.plugin.terminate) {
          await child.plugin.terminate();
        } else if (child.plugin.destroy) {
          child.plugin.destroy();
        }
        child.container.remove();
      } catch (error) {
        this.context?.logger?.error(`Error destroying child plugin ${child.config.id}:`, error);
      }
    }
    this.childPlugins = [];
  }

  // Get the container element
  getContainer(): HTMLElement | null {
    return this.container;
  }

  // Transform data if needed
  transform<T = unknown>(data: T, transformations?: any[]): T {
    try {
      // Implement data transformation logic here if needed
      return data;
    } catch (error) {
      this.context?.logger?.error('Error transforming data in PanelPlugin:', error);
      throw error;
    }
  }
}

// For non-module environments
if (typeof window !== 'undefined' && (window as any).Vue) {
  (window as any).PanelPlugin = new PanelPlugin();
}
