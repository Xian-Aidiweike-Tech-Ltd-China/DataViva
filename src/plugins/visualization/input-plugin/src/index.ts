import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import { h, createApp } from 'vue';
import { NInput, NForm, NFormItem, NButton, NSpace } from 'naive-ui';

export interface InputConfig {
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  label?: string;
  placeholder?: string;
  value?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  help?: string;
  onChange?: (value: string) => void;
  buttonText?: string;
  buttonAction?: () => void;
  showButton?: boolean;
}

export default class InputPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'input-plugin',
    name: 'Input Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Form input visualization plugin with Naive UI components',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'form-validation'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['text', 'email', 'password', 'number', 'tel', 'url'],
          default: 'text'
        },
        label: { type: 'string' },
        placeholder: { type: 'string' },
        value: { type: 'string' },
        required: { type: 'boolean', default: false },
        disabled: { type: 'boolean', default: false },
        error: { type: 'string' },
        help: { type: 'string' },
        buttonText: { type: 'string' },
        showButton: { type: 'boolean', default: false }
      }
    }
  };

  private app: any = null;
  private currentValue: string = '';
  
  // Add missing properties
  get inputValue(): string {
    return this.currentValue;
  }
  
  set inputValue(value: string) {
    this.currentValue = value;
  }

  constructor() {
    super();
  }

  async initialize(_context?: any, config?: InputConfig): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing with config:`, config);
    this.setConfig(config || {});
    this.currentValue = this.getConfig().value || '';
  }

  async render(container: HTMLElement, _data: any, config?: InputConfig): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }
    this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });

    // Clear container
    container.innerHTML = '';

    // Create Vue app with Naive UI components
    this.app = createApp({
      data() {
        return {
          inputValue: this.currentValue,
          errorMessage: this.getConfig().error
        };
      },
      methods: {
        handleInput: (value: string) => {
          this.inputValue = value;
          this.currentValue = value; // Update internal state
          this.getConfig().onChange?.(value);
          this.handleInteraction('input-change', 'input-field', { value });
        },
        handleButtonClick: () => {
          this.getConfig().buttonAction?.();
          this.handleInteraction('button-click', 'action-button');
        }
      },
      render: () => {
        const currentConfig = this.getConfig();
        return h(NForm, {
          labelPlacement: 'top',
          requireMarkPlacement: 'right-hanging',
          style: { padding: '10px' }
        }, {
          default: () => [
            h(NFormItem, {
              label: currentConfig.label,
              required: currentConfig.required,
              validationStatus: currentConfig.error ? 'error' : undefined,
              feedback: currentConfig.error || currentConfig.help
            }, {
              default: () => h(NInput, {
                type: currentConfig.type || 'text',
                placeholder: currentConfig.placeholder,
                value: this.currentValue,
                disabled: currentConfig.disabled,
                onUpdateValue: (value: string) => this.handleInput(value)
              })
            }),
            currentConfig.showButton && h(NSpace, null, {
              default: () => h(NButton, {
                type: 'primary',
                onClick: () => this.handleButtonClick()
              }, { default: () => currentConfig.buttonText || 'Submit' })
            })
          ]
        });
      }
    });

    // Use Naive UI
    const naive = await import('naive-ui');
    this.app.use(naive.default);

    // Mount the app
    this.app.mount(container);
    this.handleResize({ width: container.clientWidth, height: container.clientHeight, x: container.offsetLeft, y: container.offsetTop });
    console.log(`[${this.metadata.id}] Input rendered successfully with Naive UI`);
  }

  async update(data: any, config?: InputConfig): Promise<void> {
    this.setConfig({ ...this.getConfig(), ...config });
    if (config?.value !== undefined) {
      this.currentValue = config.value;
    }
    if (this.app) {
      // Force re-render by unmounting and remounting or updating reactive data
      this.app.unmount();
      if (this.container) {
        await this.render(this.container, data, config);
      }
    }
    console.log(`[${this.metadata.id}] Input updated`);
  }

  resize(): void {
    // Input doesn't need special resize handling for its internal components,
    // but we can emit a resize event if needed.
    if (this.container) {
      this.handleResize({ width: this.container.clientWidth, height: this.container.clientHeight, x: this.container.offsetLeft, y: this.container.offsetTop });
    }
  }

  setTheme(theme: string | object): void {
    // Theme handling can be implemented here
    console.log(`[${this.metadata.id}] Setting theme:`, theme);
  }

  async destroy(): Promise<void> {
    if (this.app) {
      this.app.unmount();
      this.app = null;
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
    console.log(`[${this.metadata.id}] Input destroyed`);
  }

  // Add missing methods
  handleInput(value: string): void {
    this.inputValue = value;
    this.currentValue = value;
    this.getConfig().onChange?.(value);
    this.handleInteraction('input-change', 'input-field', { value });
  }

  handleButtonClick(): void {
    this.getConfig().buttonAction?.();
    this.handleInteraction('button-click', 'action-button');
  }
}
