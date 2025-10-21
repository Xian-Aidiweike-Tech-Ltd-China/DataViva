import type { IVisualizationPlugin } from '@/types/plugin';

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
}

export class InputPlugin implements IVisualizationPlugin {
  private container: HTMLElement | null = null;
  private config: InputConfig | null = null;
  private inputElement: HTMLInputElement | null = null;

  async initialize(container: HTMLElement, config: InputConfig): Promise<void> {
    this.container = container;
    this.config = config;
    this.render();
  }

  private render(): void {
    if (!this.container || !this.config) return;

    const { 
      type = 'text', 
      label, 
      placeholder, 
      value = '', 
      required = false, 
      disabled = false, 
      error, 
      help 
    } = this.config;

    this.container.innerHTML = `
      <div class="form-group">
        ${label ? `
          <label class="label ${required ? 'label-required' : ''}">${label}</label>
        ` : ''}
        <input 
          type="${type}"
          class="input ${error ? 'input-error' : ''}"
          placeholder="${placeholder || ''}"
          value="${value}"
          ${required ? 'required' : ''}
          ${disabled ? 'disabled' : ''}
        />
        ${error ? `<div class="form-error">${error}</div>` : ''}
        ${help ? `<div class="form-help">${help}</div>` : ''}
      </div>
    `;

    // Add event listener
    this.inputElement = this.container.querySelector('input');
    if (this.inputElement && this.config.onChange) {
      this.inputElement.addEventListener('input', (e) => {
        const target = e.target as HTMLInputElement;
        this.config?.onChange?.(target.value);
      });
    }
  }

  async update(config: InputConfig): Promise<void> {
    this.config = config;
    this.render();
  }

  resize(): void {
    // Input doesn't need special resize handling
  }

  destroy(): void {
    if (this.inputElement) {
      this.inputElement.removeEventListener('input', () => {});
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
  }
}

export default InputPlugin;
