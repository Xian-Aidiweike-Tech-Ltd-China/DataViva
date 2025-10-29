import { createApp, h } from 'vue';
import { NButton } from 'naive-ui';
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { BUTTON_GROUP_PLUGIN_SCHEMA, validateButtonGroupConfig, DEFAULT_BUTTON_GROUP_CONFIG } from './schemas';
import type { ButtonGroupConfig, ButtonConfig } from './types';

export default class ButtonGroupPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'button-group',
    name: 'Button Group Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Customizable button group plugin with event handling and full style customization',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'event-emission'],
    category: 'visualization',
    configSchema: BUTTON_GROUP_PLUGIN_SCHEMA
  };

  private config: ButtonGroupConfig = { ...DEFAULT_BUTTON_GROUP_CONFIG };
  protected container: HTMLElement | undefined = undefined;
  private vueApp: any = null;
  private activeButtonId: string = '';
  private isInitialized: boolean = false;

  constructor() {
    super();
  }

  async initialize(config?: any): Promise<void> {
    this.config = { ...DEFAULT_BUTTON_GROUP_CONFIG, ...config };
    
    // Validate configuration
    const validation = validateButtonGroupConfig(this.config);
    
    if (!validation.isValid) {
      console.error(`[ButtonGroupPlugin] Invalid configuration: ${validation.errors?.join(', ')}`);
      throw new Error(`Invalid button group configuration: ${validation.errors?.join(', ')}`);
    }
    
    this.isInitialized = true;
  }

  async render(container: HTMLElement, _data: any, config?: any): Promise<void> {
    if (!(container instanceof HTMLElement)) {
      throw new Error(`Container must be an HTMLElement, got: ${typeof container}`);
    }
    
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    
    // Update config if provided
    if (config) {
      this.config = { ...this.config, ...config };
    }

    try {
      // Set container dimensions
      container.style.width = '100%';
      container.style.height = '100%';
      container.style.minHeight = '50px';
      container.style.minWidth = '200px';

      // Create Vue app for rendering
      this.createVueApp();
    } catch (error) {
      console.error(`[ButtonGroupPlugin] Failed to render button group:`, error);
      throw error;
    }
  }

  async update(_data: any, config?: any): Promise<void> {
    this.setConfig({ ...this.getConfig(), ...config });
    
    if (config) {
      this.config = { ...this.config, ...config };
      
      // Re-render with new config
      if (this.container) {
        this.destroyVueApp();
        this.createVueApp();
      }
    }
  }

  resize(): void {
    // Buttons are responsive by default
  }

  setTheme(_theme: string | object): void {
    // Theme can be applied via config
  }

  async destroy(): Promise<void> {
    this.destroyVueApp();
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  private createVueApp(): void {
    if (!this.container) return;

    // Destroy existing app if any
    this.destroyVueApp();

    // Get visible buttons
    const visibleButtons = this.config.buttons.filter(btn => btn.visible !== false);

    // Create container div
    const containerDiv = document.createElement('div');
    containerDiv.style.cssText = this.getContainerStyle();
    this.container.appendChild(containerDiv);

    // Create Vue app
    this.vueApp = createApp({
      render: () => {
        return h('div', {
          style: this.getContainerStyle()
        }, [
          visibleButtons.map(button => 
            h(NButton, {
              key: button.id,
              disabled: button.disabled,
              size: button.buttonStyle?.size || 'medium',
              type: button.buttonStyle?.type || 'default',
              dashed: button.buttonStyle?.variant === 'dashed',
              text: button.buttonStyle?.variant === 'text',
              round: button.buttonStyle?.shape === 'round',
              circle: button.buttonStyle?.shape === 'circle',
              onClick: () => this.handleButtonClick(button),
              style: this.getButtonStyle(button),
              class: 'button-group-button'
            }, {
              default: () => [
                button.icon ? h('span', { style: this.getIconStyle(button) }, button.icon) : null,
                button.label
              ]
            })
          )
        ]);
      }
    });

    // Mount the app
    this.vueApp.mount(containerDiv);
  }

  private destroyVueApp(): void {
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }
  }

  /**
   * Map alignment values to CSS flexbox values
   */
  private mapAlignmentValue(value: string | undefined, defaultVal: string): string {
    if (!value) return defaultVal;
    
    const mapping: Record<string, string> = {
      'left': 'flex-start',
      'right': 'flex-end',
      'center': 'center',
      'top': 'flex-start',
      'bottom': 'flex-end',
      'middle': 'center',
      'stretch': 'stretch',
      'flex-start': 'flex-start',
      'flex-end': 'flex-end',
      'space-between': 'space-between',
      'space-around': 'space-around',
      'space-evenly': 'space-evenly'
    };
    
    return mapping[value.toLowerCase()] || value;
  }

  private getContainerStyle(): string {
    const flexDirection = this.config.layout?.direction || 'row';
    const isColumn = flexDirection === 'column' || flexDirection === 'column-reverse';
    
    // For column layout: justifyContent controls vertical alignment, alignItems controls horizontal alignment
    // For row layout: justifyContent controls horizontal alignment, alignItems controls vertical alignment
    const horizontalAlign = this.mapAlignmentValue(this.config.alignment?.horizontal, 'flex-start');
    const verticalAlign = this.mapAlignmentValue(this.config.alignment?.vertical, 'center');
    
    const style: any = {
      display: 'flex',
      flexDirection: flexDirection,
      gap: this.config.layout?.gap || '8px',
      flexWrap: this.config.layout?.wrap ? 'wrap' : 'nowrap',
      // Map alignment correctly based on layout direction
      justifyContent: isColumn ? verticalAlign : horizontalAlign,
      alignItems: isColumn ? horizontalAlign : verticalAlign,
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      ...this.config.containerStyle
    };

    return Object.entries(style)
      .map(([key, value]) => `${this.camelToKebab(key)}: ${value}`)
      .join('; ');
  }

  private getButtonStyle(button: ButtonConfig): any {
    if (!button.buttonStyle) {
      // Default styles for vertical layout to prevent text truncation
      const flexDirection = this.config.layout?.direction || 'row';
      const isColumn = flexDirection === 'column' || flexDirection === 'column-reverse';
      
      const defaultStyle: any = {};
      if (isColumn) {
        defaultStyle.width = '100%';
        defaultStyle.minWidth = '0';
        defaultStyle.whiteSpace = 'nowrap';
        defaultStyle.overflow = 'hidden';
        defaultStyle.textOverflow = 'ellipsis';
      }
      return defaultStyle;
    }
    
    const isActive = this.config.enableActiveState && this.activeButtonId === button.id;
    const flexDirection = this.config.layout?.direction || 'row';
    const isColumn = flexDirection === 'column' || flexDirection === 'column-reverse';
    
    const style: any = {};
    
    // Apply colors based on active state
    if (button.buttonStyle.color && !isActive) {
      style.backgroundColor = button.buttonStyle.color;
    }
    if (button.buttonStyle.activeColor && isActive) {
      style.backgroundColor = button.buttonStyle.activeColor;
    }
    
    if (button.buttonStyle.textColor && !isActive) {
      style.color = button.buttonStyle.textColor;
    }
    if (button.buttonStyle.activeTextColor && isActive) {
      style.color = button.buttonStyle.activeTextColor;
    }
    
    if (button.buttonStyle.borderColor && !isActive) {
      style.borderColor = button.buttonStyle.borderColor;
    }
    if (button.buttonStyle.activeBorderColor && isActive) {
      style.borderColor = button.buttonStyle.activeBorderColor;
    }
    
    // Apply other styles
    if (button.buttonStyle.padding) style.padding = button.buttonStyle.padding;
    if (button.buttonStyle.fontSize) style.fontSize = button.buttonStyle.fontSize;
    if (button.buttonStyle.fontWeight) style.fontWeight = button.buttonStyle.fontWeight;
    if (button.buttonStyle.borderRadius) style.borderRadius = button.buttonStyle.borderRadius;
    
    // For column layout, ensure buttons take full width and display text properly
    if (isColumn) {
      // Apply width and text handling for vertical layout
      style.width = '100%';
      style.minWidth = 'auto';
      style.maxWidth = '100%';
      // Allow text to wrap to multiple lines if needed
      style.whiteSpace = 'normal';
      style.wordWrap = 'break-word';
      style.overflowWrap = 'break-word';
    }
    
    // Box shadow
    if (isActive && button.buttonStyle.activeBoxShadow) {
      style.boxShadow = button.buttonStyle.activeBoxShadow;
    } else if (!isActive && button.buttonStyle.boxShadow) {
      style.boxShadow = button.buttonStyle.boxShadow;
    }
    
    return style;
  }

  private getIconStyle(button: ButtonConfig): any {
    if (!button.buttonStyle?.iconColor) return { marginRight: '4px' };
    return {
      marginRight: '4px',
      fontSize: button.buttonStyle.iconSize || '16px',
      color: button.buttonStyle.iconColor
    };
  }

  private handleButtonClick(button: ButtonConfig): void {
    if (button.disabled) return;
    
    // Update active state if enabled
    if (this.config.enableActiveState) {
      this.activeButtonId = button.id;
      // Re-render to reflect active state
      this.destroyVueApp();
      this.createVueApp();
    }
    
    // Emit interaction event
    this.handleInteraction('button-click', button.id, { button });
    
    // Handle different action types
    switch (button.action) {
      case 'event':
        if (button.eventName) {
          this.broadcastToPlugins(button.eventName, {
            buttonId: button.id,
            label: button.label,
            timestamp: Date.now()
          }, { scope: 'dashboard' });
        }
        break;
        
      case 'navigate':
        if (button.target) {
          this.broadcastToPlugins('navigate', {
            target: button.target,
            buttonId: button.id
          }, { scope: 'dashboard' });
        }
        break;
        
      case 'custom':
        if (button.customHandler) {
          this.broadcastToPlugins(button.customHandler, {
            buttonId: button.id,
            label: button.label
          }, { scope: 'dashboard' });
        }
        break;
        
      case 'callback':
        // Emit callback event
        this.broadcastToPlugins('callback', {
          buttonId: button.id,
          label: button.label
        }, { scope: 'dashboard' });
        break;
    }
  }

  private camelToKebab(str: string): string {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
  }
}

