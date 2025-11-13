/**
 * Reactive State Manager
 * 
 * Handles Vue reactive state setup and updates for plugins.
 * This abstracts away reactive state management boilerplate.
 */

import { reactive, type Ref } from 'vue';

export class ReactiveStateManager<TConfig = any, TData = any> {
  private state: { config: TConfig; data: TData } | null = null;

  /**
   * Initialize reactive state
   */
  init(config: TConfig, data: TData): void {
    this.state = reactive({
      config: { ...config },
      data: data
    });
  }

  /**
   * Get reactive state
   */
  getState(): { config: TConfig; data: TData } | null {
    return this.state;
  }

  /**
   * Update config in reactive state (preserves existing properties)
   */
  updateConfig(newConfig: Partial<TConfig>, preserveStyles: boolean = true): void {
    if (!this.state) return;
    
    if (preserveStyles) {
      // Deep merge to preserve existing properties
      this.state.config = {
        ...this.state.config,
        ...newConfig
      } as TConfig;
    } else {
      // Replace config entirely
      this.state.config = { ...newConfig } as TConfig;
    }
  }

  /**
   * Update data in reactive state
   */
  updateData(newData: TData): void {
    if (!this.state) return;
    this.state.data = newData;
  }

  /**
   * Update both config and data
   */
  update(newConfig: Partial<TConfig> | undefined, newData: TData | undefined, preserveStyles: boolean = true): void {
    if (newConfig !== undefined) {
      this.updateConfig(newConfig, preserveStyles);
    }
    if (newData !== undefined) {
      this.updateData(newData);
    }
  }

  /**
   * Check if state exists
   */
  exists(): boolean {
    return this.state !== null;
  }

  /**
   * Destroy reactive state
   */
  destroy(): void {
    this.state = null;
  }
}

