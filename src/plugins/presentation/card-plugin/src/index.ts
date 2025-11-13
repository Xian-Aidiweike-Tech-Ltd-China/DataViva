import { createApp, reactive } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import Card from './components/Card.vue';
import type { CardConfig } from './types';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class CardPlugin extends BasePresentationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'card',
    name: 'Card Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Highly customizable card visualization plugin',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'customizable'],
    category: 'visualization'
  };

  private app: any = null;
  private container: HTMLElement | null = null;
  private currentConfig: CardConfig = this.defaultConfig();
  private reactiveState: { config: CardConfig; data: any } | null = null;

  defaultConfig(): CardConfig {
    return {
      title: 'Card Title',
      value: '0',
      cardStyle: { backgroundColor: '#ffffff', padding: '20px' }
    };
  }

  async initialize(config?: CardConfig): Promise<void> {
    this.currentConfig = { ...this.defaultConfig(), ...config };
  }

  async render(container: HTMLElement, data: any, config?: CardConfig): Promise<void> {
    this.container = container;
    
    // Merge config with data source defaults
    const mergedConfigWithDefaults = this.mergeWithDataSourceDefaults(config || {});
    
    // Preserve currentConfig (especially styles) and only update with new config values
    // Deep merge style objects to ensure all style properties persist
    // Priority: new config > currentConfig > defaults
    const mergedConfig = { 
      ...this.currentConfig, 
      ...mergedConfigWithDefaults,
      // Explicitly preserve style objects with deep merge to prevent them from being overwritten
      // Only merge if the new config has style properties, otherwise keep existing styles
      cardStyle: mergedConfigWithDefaults.cardStyle 
        ? { 
            ...(this.currentConfig.cardStyle || {}), 
            ...mergedConfigWithDefaults.cardStyle 
          }
        : (this.currentConfig.cardStyle || {}),
      titleStyle: mergedConfigWithDefaults.titleStyle 
        ? { 
            ...(this.currentConfig.titleStyle || {}), 
            ...mergedConfigWithDefaults.titleStyle 
          }
        : (this.currentConfig.titleStyle || {}),
      subtitleStyle: mergedConfigWithDefaults.subtitleStyle 
        ? { 
            ...(this.currentConfig.subtitleStyle || {}), 
            ...mergedConfigWithDefaults.subtitleStyle 
          }
        : (this.currentConfig.subtitleStyle || {}),
      valueStyle: mergedConfigWithDefaults.valueStyle 
        ? { 
            ...(this.currentConfig.valueStyle || {}), 
            ...mergedConfigWithDefaults.valueStyle 
          }
        : (this.currentConfig.valueStyle || {}),
      iconStyle: mergedConfigWithDefaults.iconStyle 
        ? { 
            ...(this.currentConfig.iconStyle || {}), 
            ...mergedConfigWithDefaults.iconStyle 
          }
        : (this.currentConfig.iconStyle || {}),
      descriptionStyle: mergedConfigWithDefaults.descriptionStyle 
        ? { 
            ...(this.currentConfig.descriptionStyle || {}), 
            ...mergedConfigWithDefaults.descriptionStyle 
          }
        : (this.currentConfig.descriptionStyle || {})
    };
    
    // Always preserve the current config to ensure styles persist across updates
    this.currentConfig = mergedConfig;
    if (data) this.setData(data);

    // Data extraction is now handled by PanelPlugin when the card is a child
    // Only do minimal extraction if data is still in UnifiedDataSet format (for standalone usage)
    let extractedData = data;
    
    // Handle null/undefined data
    if (!data) {
      extractedData = {};
    } else if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data) && data.data.length > 0) {
      // Handle UnifiedDataSet format (for standalone usage, not in panel)
      extractedData = data.data[0].value || data.data[0] || {};
      
      // Handle nested unified data structure (HttpApiPlugin response wrapper)
      if (extractedData && typeof extractedData === 'object' && 'data' in extractedData && 'metadata' in extractedData) {
        if (extractedData.data && typeof extractedData.data === 'object') {
          extractedData = extractedData.data;
        }
      }
    } else if (typeof extractedData !== 'object' || extractedData === null) {
      // Ensure extractedData is an object
      extractedData = {};
    }

    // If static title/icon/subtitle are set in config, remove those fields from data
    // to prevent data mapping from overriding the static values
    const cleanedData = extractedData && typeof extractedData === 'object' ? { ...extractedData } : {};
    if (mergedConfig.title !== undefined && mergedConfig.title !== null) {
      delete cleanedData.title;
    }
    if (mergedConfig.icon !== undefined && mergedConfig.icon !== null) {
      delete cleanedData.icon;
    }
    if (mergedConfig.subtitle !== undefined && mergedConfig.subtitle !== null) {
      delete cleanedData.subtitle;
    }
    
    // Use reactive state to avoid unmounting/remounting on updates
    if (!this.app) {
      // First render - create reactive state and mount app
      this.reactiveState = reactive({
        config: mergedConfig,
        data: cleanedData
      });
      
      container.innerHTML = '';
      
      this.app = createApp(Card, {
        config: this.reactiveState.config,
        data: this.reactiveState.data,
        onCardClick: (payload: any) => {
          if (payload.action) {
            this.handleInteraction('click', payload, cleanedData);
            this.broadcastToPlugins('card-click', payload, { scope: 'dashboard' });
          }
        }
      });
      
      this.app.mount(container);
    } else {
      // Update existing app by updating reactive state (no unmount/remount needed)
      if (this.reactiveState) {
        // Deep update config while preserving styles
        Object.assign(this.reactiveState.config, mergedConfig);
        // Update style objects deeply
        if (mergedConfig.cardStyle) {
          Object.assign(this.reactiveState.config.cardStyle || {}, mergedConfig.cardStyle);
        }
        if (mergedConfig.titleStyle) {
          Object.assign(this.reactiveState.config.titleStyle || {}, mergedConfig.titleStyle);
        }
        if (mergedConfig.subtitleStyle) {
          Object.assign(this.reactiveState.config.subtitleStyle || {}, mergedConfig.subtitleStyle);
        }
        if (mergedConfig.valueStyle) {
          Object.assign(this.reactiveState.config.valueStyle || {}, mergedConfig.valueStyle);
        }
        if (mergedConfig.iconStyle) {
          Object.assign(this.reactiveState.config.iconStyle || {}, mergedConfig.iconStyle);
        }
        if (mergedConfig.descriptionStyle) {
          Object.assign(this.reactiveState.config.descriptionStyle || {}, mergedConfig.descriptionStyle);
        }
        // Update data
        this.reactiveState.data = cleanedData;
      }
    }
  }

  async update(data: any, config?: CardConfig): Promise<void> {
    // CRITICAL: update() should NEVER call render() - it should only update existing mounted component
    // If component is not mounted, update() should be a no-op (render() should have been called first)
    if (!this.app || !this.reactiveState || !this.container) {
      console.warn(`[${this.metadata.id}] update() called but component is not mounted. This should not happen.`);
      return;
    }
    
    // Preserve current config (including styles) when updating
    // Deep merge style objects to ensure border radius, padding, and other styles persist
    let mergedConfig: CardConfig;
    
    if (config) {
      // Deep merge config with currentConfig, preserving all style properties
      mergedConfig = {
        ...this.currentConfig,
        ...config,
        // Deep merge style objects - only update if new config has them, otherwise preserve existing
        cardStyle: config.cardStyle 
          ? { ...(this.currentConfig.cardStyle || {}), ...config.cardStyle }
          : (this.currentConfig.cardStyle || {}),
        titleStyle: config.titleStyle 
          ? { ...(this.currentConfig.titleStyle || {}), ...config.titleStyle }
          : (this.currentConfig.titleStyle || {}),
        subtitleStyle: config.subtitleStyle 
          ? { ...(this.currentConfig.subtitleStyle || {}), ...config.subtitleStyle }
          : (this.currentConfig.subtitleStyle || {}),
        valueStyle: config.valueStyle 
          ? { ...(this.currentConfig.valueStyle || {}), ...config.valueStyle }
          : (this.currentConfig.valueStyle || {}),
        iconStyle: config.iconStyle 
          ? { ...(this.currentConfig.iconStyle || {}), ...config.iconStyle }
          : (this.currentConfig.iconStyle || {}),
        descriptionStyle: config.descriptionStyle 
          ? { ...(this.currentConfig.descriptionStyle || {}), ...config.descriptionStyle }
          : (this.currentConfig.descriptionStyle || {})
      };
    } else {
      // No config provided, use currentConfig as-is
      mergedConfig = this.currentConfig;
    }
    
    // Update currentConfig
    this.currentConfig = mergedConfig;
    
    // Extract and clean data (same logic as in render)
    let extractedData = data;
    if (!data) {
      extractedData = {};
    } else if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data) && data.data.length > 0) {
      extractedData = data.data[0].value || data.data[0] || {};
      if (extractedData && typeof extractedData === 'object' && 'data' in extractedData && 'metadata' in extractedData) {
        if (extractedData.data && typeof extractedData.data === 'object') {
          extractedData = extractedData.data;
        }
      }
    } else if (typeof extractedData !== 'object' || extractedData === null) {
      extractedData = {};
    }
    
    const cleanedData = extractedData && typeof extractedData === 'object' ? { ...extractedData } : {};
    if (mergedConfig.title !== undefined && mergedConfig.title !== null) {
      delete cleanedData.title;
    }
    if (mergedConfig.icon !== undefined && mergedConfig.icon !== null) {
      delete cleanedData.icon;
    }
    if (mergedConfig.subtitle !== undefined && mergedConfig.subtitle !== null) {
      delete cleanedData.subtitle;
    }
    
    // Update reactive state - Vue will reactively update the component
    // This is the ONLY way to update - no unmounting/remounting
    Object.assign(this.reactiveState.config, mergedConfig);
    // Deep update style objects to ensure all properties are preserved
    if (mergedConfig.cardStyle) {
      if (!this.reactiveState.config.cardStyle) {
        this.reactiveState.config.cardStyle = {};
      }
      Object.assign(this.reactiveState.config.cardStyle, mergedConfig.cardStyle);
    }
    if (mergedConfig.titleStyle) {
      if (!this.reactiveState.config.titleStyle) {
        this.reactiveState.config.titleStyle = {};
      }
      Object.assign(this.reactiveState.config.titleStyle, mergedConfig.titleStyle);
    }
    if (mergedConfig.subtitleStyle) {
      if (!this.reactiveState.config.subtitleStyle) {
        this.reactiveState.config.subtitleStyle = {};
      }
      Object.assign(this.reactiveState.config.subtitleStyle, mergedConfig.subtitleStyle);
    }
    if (mergedConfig.valueStyle) {
      if (!this.reactiveState.config.valueStyle) {
        this.reactiveState.config.valueStyle = {};
      }
      Object.assign(this.reactiveState.config.valueStyle, mergedConfig.valueStyle);
    }
    if (mergedConfig.iconStyle) {
      if (!this.reactiveState.config.iconStyle) {
        this.reactiveState.config.iconStyle = {};
      }
      Object.assign(this.reactiveState.config.iconStyle, mergedConfig.iconStyle);
    }
    if (mergedConfig.descriptionStyle) {
      if (!this.reactiveState.config.descriptionStyle) {
        this.reactiveState.config.descriptionStyle = {};
      }
      Object.assign(this.reactiveState.config.descriptionStyle, mergedConfig.descriptionStyle);
    }
    this.reactiveState.data = cleanedData;
    
    if (data) this.setData(data);
  }

  async destroy(): Promise<void> {
    if (this.app) { 
      this.app.unmount(); 
      this.app = null; 
    }
    this.reactiveState = null;
    if (this.container) { 
      this.container.innerHTML = ''; 
      this.container = null; 
    }
  }

  resize(): void {}
  setTheme(_theme: string | object): void {}

  /**
   * Merge plugin config with data source defaults
   * Data source dataMapping acts as defaults that can be overridden by plugin config
   */
  private mergeWithDataSourceDefaults(pluginConfig: any): any {
    const merged = { ...pluginConfig };
    
    // Check if config has dataSource information
    const dataSourceConfig = pluginConfig.dataSource || pluginConfig.dataSourceConfig;
    
    if (dataSourceConfig && typeof dataSourceConfig === 'object') {
      const dataSourceMapping = dataSourceConfig.dataMapping;
      
      // Merge dataFormat from data source as defaults (same approach as echarts)
      if (dataSourceMapping && !merged.dataFormat) {
        merged.dataFormat = {
          nameField: dataSourceMapping.nameField,
          valueField: dataSourceMapping.valueField,
          subtitleField: dataSourceMapping.subtitleField,
          descriptionField: dataSourceMapping.descriptionField,
          iconField: dataSourceMapping.iconField
        };
      }
      
      // If plugin config has partial dataFormat, fill in from data source
      if (dataSourceMapping && merged.dataFormat) {
        merged.dataFormat = {
          nameField: merged.dataFormat.nameField || dataSourceMapping.nameField,
          valueField: merged.dataFormat.valueField || dataSourceMapping.valueField,
          subtitleField: merged.dataFormat.subtitleField || dataSourceMapping.subtitleField,
          descriptionField: merged.dataFormat.descriptionField || dataSourceMapping.descriptionField,
          iconField: merged.dataFormat.iconField || dataSourceMapping.iconField
        };
      }
      
      // Backward compatibility: merge dataBinding too if provided
      if (dataSourceMapping && !merged.dataBinding) {
        merged.dataBinding = {
          titleField: dataSourceMapping.nameField,
          valueField: dataSourceMapping.valueField,
          subtitleField: dataSourceMapping.subtitleField,
          descriptionField: dataSourceMapping.descriptionField,
          iconField: dataSourceMapping.iconField
        };
      }
      
      if (dataSourceMapping && merged.dataBinding) {
        merged.dataBinding = {
          titleField: merged.dataBinding.titleField || dataSourceMapping.nameField,
          valueField: merged.dataBinding.valueField || dataSourceMapping.valueField,
          subtitleField: merged.dataBinding.subtitleField || dataSourceMapping.subtitleField,
          descriptionField: merged.dataBinding.descriptionField || dataSourceMapping.descriptionField,
          iconField: merged.dataBinding.iconField || dataSourceMapping.iconField
        };
      }
    }
    
    return merged;
  }
}

