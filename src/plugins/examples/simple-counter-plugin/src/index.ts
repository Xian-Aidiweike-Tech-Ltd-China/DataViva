/**
 * Simple Counter Plugin - Example Plugin
 * 
 * This is a complete example plugin demonstrating the simplified approach.
 * It shows a simple counter that can be incremented/decremented.
 * 
 * This example demonstrates:
 * - Minimal plugin code (only core logic)
 * - Using helper methods (setupContainer, mergeConfig, extractData)
 * - Simple HTML rendering
 * - Event handling
 */

import { BasePresentationPlugin } from '@/plugins/presentation/BasePresentationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class SimpleCounterPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'simple-counter',
    name: 'Simple Counter',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'A simple counter plugin example',
    author: 'Example Developer',
    capabilities: ['render', 'update', 'resize', 'interactive'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Counter title',
          default: 'Counter'
        },
        initialValue: {
          type: 'number',
          description: 'Initial counter value',
          default: 0
        },
        step: {
          type: 'number',
          description: 'Increment/decrement step',
          default: 1
        },
        buttonColor: {
          type: 'string',
          description: 'Button color',
          default: '#409EFF'
        }
      }
    }
  };

  private currentValue: number = 0;
  private incrementButton?: HTMLElement;
  private decrementButton?: HTMLElement;
  private valueDisplay?: HTMLElement;

  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    this.currentValue = this.getConfig().initialValue || 0;
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ AUTOMATIC: Container setup (handles all styling)
    this.setupContainer(container);
    
    // ✅ AUTOMATIC: Config merging (merges with data source defaults)
    const mergedConfig = this.mergeConfig(config);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // ✅ AUTOMATIC: Data extraction (handles UnifiedDataSet format)
    const extractedData = this.extractData(data);
    if (extractedData) {
      this.setData(extractedData);
      // If data contains a value, use it
      if (typeof extractedData === 'number') {
        this.currentValue = extractedData;
      } else if (extractedData && typeof extractedData === 'object' && 'value' in extractedData) {
        this.currentValue = extractedData.value;
      }
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 YOUR PLUGIN LOGIC STARTS HERE
      // ============================================
      
      const title = this.getConfig().title || 'Counter';
      const buttonColor = this.getConfig().buttonColor || '#409EFF';
      const step = this.getConfig().step || 1;

      // Create the counter UI
      container.innerHTML = `
        <div style="
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
          padding: 20px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        ">
          <h3 style="margin: 0; color: #333;">${title}</h3>
          <div style="
            display: flex;
            align-items: center;
            gap: 20px;
          ">
            <button id="decrement-btn" style="
              width: 50px;
              height: 50px;
              border: none;
              border-radius: 8px;
              background: ${buttonColor};
              color: white;
              font-size: 24px;
              cursor: pointer;
              transition: opacity 0.2s;
            ">-</button>
            <div id="value-display" style="
              min-width: 80px;
              text-align: center;
              font-size: 32px;
              font-weight: bold;
              color: #333;
            ">${this.currentValue}</div>
            <button id="increment-btn" style="
              width: 50px;
              height: 50px;
              border: none;
              border-radius: 8px;
              background: ${buttonColor};
              color: white;
              font-size: 24px;
              cursor: pointer;
              transition: opacity 0.2s;
            ">+</button>
          </div>
        </div>
      `;

      // Get references to elements
      this.incrementButton = container.querySelector('#increment-btn') as HTMLElement;
      this.decrementButton = container.querySelector('#decrement-btn') as HTMLElement;
      this.valueDisplay = container.querySelector('#value-display') as HTMLElement;

      // Add event listeners
      this.incrementButton?.addEventListener('click', () => {
        this.currentValue += step;
        this.updateDisplay();
        this.handleInteraction('click', 'increment', { value: this.currentValue });
      });

      this.decrementButton?.addEventListener('click', () => {
        this.currentValue -= step;
        this.updateDisplay();
        this.handleInteraction('click', 'decrement', { value: this.currentValue });
      });

      // Add hover effects
      [this.incrementButton, this.decrementButton].forEach(btn => {
        if (btn) {
          btn.addEventListener('mouseenter', () => {
            btn.style.opacity = '0.8';
          });
          btn.addEventListener('mouseleave', () => {
            btn.style.opacity = '1';
          });
        }
      });

      // ============================================
      // 🎯 YOUR PLUGIN LOGIC ENDS HERE
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.getContainer()) return;

    // ✅ AUTOMATIC: Config preservation (preserves styles during data-only updates)
    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }
    
    // ✅ AUTOMATIC: Data extraction
    if (data) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
      // Update value from data if provided
      if (typeof extractedData === 'number') {
        this.currentValue = extractedData;
      } else if (extractedData && typeof extractedData === 'object' && 'value' in extractedData) {
        this.currentValue = extractedData.value;
      }
    }

    try {
      // ============================================
      // 🎯 YOUR UPDATE LOGIC STARTS HERE
      // ============================================
      
      // Update display if config changed
      if (config && (config.title || config.buttonColor)) {
        // Re-render if styling changed
        await this.render(this.getContainer()!, this.getData(), this.getConfig());
      } else {
        // Just update the value display
        this.updateDisplay();
      }
      
      // ============================================
      // 🎯 YOUR UPDATE LOGIC ENDS HERE
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  resize(): void {
    // Most plugins don't need custom resize handling
    // Container resize is handled automatically
  }

  setTheme(_theme: string | object): void {
    // Most plugins don't need custom theme handling
    // Themes are applied via config
  }

  async destroy(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR CLEANUP LOGIC (if needed)
      // ============================================
      
      // Remove event listeners (they're automatically cleaned up when container is removed)
      this.incrementButton = undefined;
      this.decrementButton = undefined;
      this.valueDisplay = undefined;
      
      // ✅ AUTOMATIC: Container and lifecycle cleanup
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Helper method to update the value display
   */
  private updateDisplay(): void {
    if (this.valueDisplay) {
      this.valueDisplay.textContent = String(this.currentValue);
    }
  }
}

