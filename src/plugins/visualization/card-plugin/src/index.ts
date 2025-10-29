import { createApp } from 'vue';
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import Card from './components/Card.vue';
import type { CardConfig } from './types';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

export default class CardPlugin extends BaseVisualizationPlugin {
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
    const mergedConfig = { ...this.currentConfig, ...mergedConfigWithDefaults };
    this.currentConfig = mergedConfig;
    if (data) this.setData(data);

    // Data extraction is now handled by PanelPlugin when the card is a child
    // Only do minimal extraction if data is still in UnifiedDataSet format (for standalone usage)
    let extractedData = data;
    
    if (data && typeof data === 'object' && 'data' in data && Array.isArray(data.data) && data.data.length > 0) {
      // Handle UnifiedDataSet format (for standalone usage, not in panel)
      extractedData = data.data[0].value || data.data[0];
      
      // Handle nested unified data structure (HttpApiPlugin response wrapper)
      if (extractedData && typeof extractedData === 'object' && 'data' in extractedData && 'metadata' in extractedData) {
        if (extractedData.data && typeof extractedData.data === 'object') {
          extractedData = extractedData.data;
        }
      }
    }

    // If static title/icon/subtitle are set in config, remove those fields from data
    // to prevent data mapping from overriding the static values
    const cleanedData = { ...extractedData };
    if (mergedConfig.title !== undefined && mergedConfig.title !== null) {
      delete cleanedData.title;
    }
    if (mergedConfig.icon !== undefined && mergedConfig.icon !== null) {
      delete cleanedData.icon;
    }
    if (mergedConfig.subtitle !== undefined && mergedConfig.subtitle !== null) {
      delete cleanedData.subtitle;
    }
    
    // Unmount existing app if any
    if (this.app) {
      this.app.unmount();
      this.app = null;
    }
    
    container.innerHTML = '';
    this.app = createApp(Card, {
      config: mergedConfig,
      data: cleanedData,
      onCardClick: (payload: any) => {
        if (payload.action) {
          this.handleInteraction('click', payload, cleanedData);
          this.broadcastToPlugins('card-click', payload, { scope: 'dashboard' });
        }
      }
    });
    this.app.mount(container);
  }

  async update(data: any, config?: CardConfig): Promise<void> {
    // Store data and config
    if (data) { this.setData(data); }
    
    // Merge config with data source defaults
    const mergedConfigWithDefaults = this.mergeWithDataSourceDefaults(config || {});
    const mergedConfig = mergedConfigWithDefaults ? { ...this.currentConfig, ...mergedConfigWithDefaults } : this.currentConfig;
    this.currentConfig = mergedConfig;
    
    // If static title/icon/subtitle are set in config, remove those fields from data
    let cleanedData = data;
    if (data && typeof data === 'object') {
      cleanedData = { ...data };
      if (mergedConfig.title !== undefined && mergedConfig.title !== null) {
        delete cleanedData.title;
      }
      if (mergedConfig.icon !== undefined && mergedConfig.icon !== null) {
        delete cleanedData.icon;
      }
      if (mergedConfig.subtitle !== undefined && mergedConfig.subtitle !== null) {
        delete cleanedData.subtitle;
      }
    }
    
    // Re-mount Vue app with new data (render method handles data extraction)
    if (this.container && this.app) {
      this.app.unmount();
      this.app = null;
    }
    
    if (this.container) {
      await this.render(this.container, cleanedData, config);
    }
  }

  async destroy(): Promise<void> {
    if (this.app) { this.app.unmount(); this.app = null; }
    if (this.container) { this.container.innerHTML = ''; this.container = null; }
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

