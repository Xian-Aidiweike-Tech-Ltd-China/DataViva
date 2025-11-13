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
    
    // CRITICAL: During hot reload, preserve existing reactive state config if it exists
    // This ensures styles persist even when render() is called again
    // Priority: new config > existing reactiveState.config > currentConfig > defaults
    const baseConfig = (this.reactiveState?.config && Object.keys(this.reactiveState.config).length > 0)
      ? this.reactiveState.config  // Use existing reactive state config (has all styles)
      : this.currentConfig;  // Fall back to currentConfig
    
    // Merge config with data source defaults, but preserve baseConfig styles
    const mergedConfigWithDefaults = this.mergeWithDataSourceDefaults(config || {});
    
    // CRITICAL: Ensure mergedConfigWithDefaults preserves baseConfig's style properties
    // If the incoming config doesn't have styles, use baseConfig's styles
    if (!mergedConfigWithDefaults.cardStyle && baseConfig.cardStyle) {
      mergedConfigWithDefaults.cardStyle = baseConfig.cardStyle;
    }
    if (!mergedConfigWithDefaults.titleStyle && baseConfig.titleStyle) {
      mergedConfigWithDefaults.titleStyle = baseConfig.titleStyle;
    }
    if (!mergedConfigWithDefaults.subtitleStyle && baseConfig.subtitleStyle) {
      mergedConfigWithDefaults.subtitleStyle = baseConfig.subtitleStyle;
    }
    if (!mergedConfigWithDefaults.valueStyle && baseConfig.valueStyle) {
      mergedConfigWithDefaults.valueStyle = baseConfig.valueStyle;
    }
    if (!mergedConfigWithDefaults.iconStyle && baseConfig.iconStyle) {
      mergedConfigWithDefaults.iconStyle = baseConfig.iconStyle;
    }
    if (!mergedConfigWithDefaults.descriptionStyle && baseConfig.descriptionStyle) {
      mergedConfigWithDefaults.descriptionStyle = baseConfig.descriptionStyle;
    }
    
    // Preserve baseConfig (especially styles) and only update with new config values
    // Deep merge style objects to ensure all style properties persist
    const mergedConfig = { 
      ...baseConfig, 
      ...mergedConfigWithDefaults,
      // Explicitly preserve style objects with deep merge to prevent them from being overwritten
      // Only merge if the new config has style properties, otherwise keep existing styles
      cardStyle: mergedConfigWithDefaults.cardStyle 
        ? { 
            ...(baseConfig.cardStyle || {}),  // Preserve existing styles first
            ...mergedConfigWithDefaults.cardStyle  // Then apply new styles
          }
        : (baseConfig.cardStyle || {}),  // If no cardStyle in new config, keep existing
      titleStyle: mergedConfigWithDefaults.titleStyle 
        ? { 
            ...(baseConfig.titleStyle || {}), 
            ...mergedConfigWithDefaults.titleStyle 
          }
        : (baseConfig.titleStyle || {}),
      subtitleStyle: mergedConfigWithDefaults.subtitleStyle 
        ? { 
            ...(baseConfig.subtitleStyle || {}), 
            ...mergedConfigWithDefaults.subtitleStyle 
          }
        : (baseConfig.subtitleStyle || {}),
      valueStyle: mergedConfigWithDefaults.valueStyle 
        ? { 
            ...(baseConfig.valueStyle || {}), 
            ...mergedConfigWithDefaults.valueStyle 
          }
        : (baseConfig.valueStyle || {}),
      iconStyle: mergedConfigWithDefaults.iconStyle 
        ? { 
            ...(baseConfig.iconStyle || {}), 
            ...mergedConfigWithDefaults.iconStyle 
          }
        : (baseConfig.iconStyle || {}),
      descriptionStyle: mergedConfigWithDefaults.descriptionStyle 
        ? { 
            ...(baseConfig.descriptionStyle || {}), 
            ...mergedConfigWithDefaults.descriptionStyle 
          }
        : (baseConfig.descriptionStyle || {})
    };
    
    // Always preserve the current config to ensure styles persist across updates
    // CRITICAL: Deep clone to prevent reference issues
    this.currentConfig = JSON.parse(JSON.stringify(mergedConfig));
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
      // CRITICAL: Deep clone mergedConfig to prevent reference issues
      const reactiveConfig = JSON.parse(JSON.stringify(mergedConfig));
      
      // CRITICAL: Ensure style objects exist and are not empty
      if (!reactiveConfig.cardStyle || Object.keys(reactiveConfig.cardStyle).length === 0) {
        // If cardStyle is missing or empty, try to restore from currentConfig
        if (this.currentConfig?.cardStyle && Object.keys(this.currentConfig.cardStyle).length > 0) {
          reactiveConfig.cardStyle = { ...this.currentConfig.cardStyle };
        }
      }
      
      this.reactiveState = reactive({
        config: reactiveConfig,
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
        // CRITICAL: Store existing style objects BEFORE any updates
        // This ensures we can restore them if they get lost
        const existingCardStyle = this.reactiveState.config.cardStyle 
          ? JSON.parse(JSON.stringify(this.reactiveState.config.cardStyle))
          : null;
        
        // CRITICAL: Preserve existing style objects - never overwrite them completely
        // Only update non-style properties and merge style objects deeply
        Object.keys(mergedConfig).forEach(key => {
          if (key !== 'cardStyle' && key !== 'titleStyle' && key !== 'subtitleStyle' && 
              key !== 'valueStyle' && key !== 'iconStyle' && key !== 'descriptionStyle') {
            // Update non-style properties
            (this.reactiveState.config as any)[key] = mergedConfig[key as keyof CardConfig];
          }
        });
        
        // Deep merge style objects - preserve existing properties
        // CRITICAL: Always ensure cardStyle exists and has all properties
        if (mergedConfig.cardStyle && Object.keys(mergedConfig.cardStyle).length > 0) {
          if (!this.reactiveState.config.cardStyle) {
            this.reactiveState.config.cardStyle = { ...mergedConfig.cardStyle };
          } else {
            // Merge: preserve existing, add/update from mergedConfig
            // CRITICAL: Use spread to ensure all existing properties are preserved
            this.reactiveState.config.cardStyle = {
              ...this.reactiveState.config.cardStyle,  // Preserve ALL existing properties first
              ...mergedConfig.cardStyle  // Then apply new/updated properties
            };
          }
        } else if (existingCardStyle && Object.keys(existingCardStyle).length > 0) {
          // If mergedConfig doesn't have cardStyle, ensure existing one is preserved
          if (!this.reactiveState.config.cardStyle || Object.keys(this.reactiveState.config.cardStyle).length === 0) {
            this.reactiveState.config.cardStyle = existingCardStyle;
          }
        }
        // If mergedConfig doesn't have cardStyle, preserve existing reactiveState.config.cardStyle
        
        // Apply same defensive logic to all other style objects
        const existingTitleStyle = this.reactiveState.config.titleStyle 
          ? JSON.parse(JSON.stringify(this.reactiveState.config.titleStyle))
          : null;
        if (mergedConfig.titleStyle && Object.keys(mergedConfig.titleStyle).length > 0) {
          if (!this.reactiveState.config.titleStyle) {
            this.reactiveState.config.titleStyle = { ...mergedConfig.titleStyle };
          } else {
            this.reactiveState.config.titleStyle = {
              ...this.reactiveState.config.titleStyle,
              ...mergedConfig.titleStyle
            };
          }
        } else if (existingTitleStyle && Object.keys(existingTitleStyle).length > 0) {
          if (!this.reactiveState.config.titleStyle || Object.keys(this.reactiveState.config.titleStyle).length === 0) {
            this.reactiveState.config.titleStyle = existingTitleStyle;
          }
        }
        
        // Similar for other styles...
        if (mergedConfig.subtitleStyle && Object.keys(mergedConfig.subtitleStyle).length > 0) {
          if (!this.reactiveState.config.subtitleStyle) {
            this.reactiveState.config.subtitleStyle = { ...mergedConfig.subtitleStyle };
          } else {
            this.reactiveState.config.subtitleStyle = {
              ...this.reactiveState.config.subtitleStyle,
              ...mergedConfig.subtitleStyle
            };
          }
        }
        
        if (mergedConfig.valueStyle && Object.keys(mergedConfig.valueStyle).length > 0) {
          if (!this.reactiveState.config.valueStyle) {
            this.reactiveState.config.valueStyle = { ...mergedConfig.valueStyle };
          } else {
            this.reactiveState.config.valueStyle = {
              ...this.reactiveState.config.valueStyle,
              ...mergedConfig.valueStyle
            };
          }
        }
        
        if (mergedConfig.iconStyle && Object.keys(mergedConfig.iconStyle).length > 0) {
          if (!this.reactiveState.config.iconStyle) {
            this.reactiveState.config.iconStyle = { ...mergedConfig.iconStyle };
          } else {
            this.reactiveState.config.iconStyle = {
              ...this.reactiveState.config.iconStyle,
              ...mergedConfig.iconStyle
            };
          }
        }
        
        if (mergedConfig.descriptionStyle && Object.keys(mergedConfig.descriptionStyle).length > 0) {
          if (!this.reactiveState.config.descriptionStyle) {
            this.reactiveState.config.descriptionStyle = { ...mergedConfig.descriptionStyle };
          } else {
            this.reactiveState.config.descriptionStyle = {
              ...this.reactiveState.config.descriptionStyle,
              ...mergedConfig.descriptionStyle
            };
          }
        }
        
        // Update data
        this.reactiveState.data = cleanedData;
        
        // CRITICAL: Final check - ensure cardStyle was not lost
        if (!this.reactiveState.config.cardStyle || Object.keys(this.reactiveState.config.cardStyle).length === 0) {
          if (existingCardStyle && Object.keys(existingCardStyle).length > 0) {
            this.reactiveState.config.cardStyle = existingCardStyle;
          } else if (this.currentConfig.cardStyle && Object.keys(this.currentConfig.cardStyle).length > 0) {
            this.reactiveState.config.cardStyle = { ...this.currentConfig.cardStyle };
          }
        }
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
    
    if (config && Object.keys(config).length > 0) {
      // Deep merge config with currentConfig, preserving all style properties
      // CRITICAL: Always preserve existing style objects from currentConfig
      // Only update style properties if new config explicitly provides them
      mergedConfig = {
        ...this.currentConfig,
        ...config,
        // Deep merge style objects - preserve existing styles, only update if new config has them
        // This ensures border radius, padding, and other styles persist even if config doesn't include them
        cardStyle: config.cardStyle 
          ? { 
              ...(this.currentConfig.cardStyle || {}), // Preserve existing styles first
              ...config.cardStyle // Then apply new styles (overrides existing if same property)
            }
          : (this.currentConfig.cardStyle || {}), // If no cardStyle in config, keep existing
        titleStyle: config.titleStyle 
          ? { 
              ...(this.currentConfig.titleStyle || {}), 
              ...config.titleStyle 
            }
          : (this.currentConfig.titleStyle || {}),
        subtitleStyle: config.subtitleStyle 
          ? { 
              ...(this.currentConfig.subtitleStyle || {}), 
              ...config.subtitleStyle 
            }
          : (this.currentConfig.subtitleStyle || {}),
        valueStyle: config.valueStyle 
          ? { 
              ...(this.currentConfig.valueStyle || {}), 
              ...config.valueStyle 
            }
          : (this.currentConfig.valueStyle || {}),
        iconStyle: config.iconStyle 
          ? { 
              ...(this.currentConfig.iconStyle || {}), 
              ...config.iconStyle 
            }
          : (this.currentConfig.iconStyle || {}),
        descriptionStyle: config.descriptionStyle 
          ? { 
              ...(this.currentConfig.descriptionStyle || {}), 
              ...config.descriptionStyle 
            }
          : (this.currentConfig.descriptionStyle || {})
      };
      
      // Only update currentConfig if config was provided
      // CRITICAL: Deep clone to prevent reference issues and ensure styles are preserved
      this.currentConfig = JSON.parse(JSON.stringify(mergedConfig));
    } else {
      // No config provided - preserve currentConfig completely unchanged
      mergedConfig = this.currentConfig;
    }
    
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
    // CRITICAL: Only update config in reactive state if config was explicitly provided
    // This preserves styling during data-only refreshes
    if (config && Object.keys(config).length > 0) {
      // Config was provided - update reactive state with deep merge to preserve styles
      // Update non-style properties first (preserve existing ones if not in mergedConfig)
      Object.keys(mergedConfig).forEach(key => {
        if (key !== 'cardStyle' && key !== 'titleStyle' && key !== 'subtitleStyle' && 
            key !== 'valueStyle' && key !== 'iconStyle' && key !== 'descriptionStyle') {
          // Only update if the property exists in mergedConfig (don't overwrite with undefined)
          if (mergedConfig[key as keyof CardConfig] !== undefined) {
            (this.reactiveState.config as any)[key] = mergedConfig[key as keyof CardConfig];
          }
        }
      });
      
      // Deep update style objects to ensure all properties are preserved
      // CRITICAL: Always preserve existing reactive state style objects - NEVER reset them
      // mergedConfig.cardStyle should always exist after merge (preserves this.currentConfig.cardStyle)
      // We ensure we never lose existing styles by always merging, never replacing
      if (mergedConfig.cardStyle) {
        // Ensure reactive state has cardStyle object
        if (!this.reactiveState.config.cardStyle) {
          // Initialize with mergedConfig if reactive state doesn't have it
          this.reactiveState.config.cardStyle = { ...mergedConfig.cardStyle };
        } else {
          // CRITICAL: Only update properties that exist in mergedConfig.cardStyle
          // Preserve ALL existing properties in reactiveState.config.cardStyle
          // This ensures border radius, padding, etc. persist even if they're not in the new config
          Object.keys(mergedConfig.cardStyle).forEach(key => {
            const value = mergedConfig.cardStyle![key as keyof typeof mergedConfig.cardStyle];
            // Only update if value is defined (not undefined or null)
            if (value !== undefined && value !== null) {
              (this.reactiveState.config.cardStyle as any)[key] = value;
            }
            // If value is undefined/null, keep existing value in reactiveState.config.cardStyle
          });
        }
      }
      // If mergedConfig doesn't have cardStyle, preserve existing reactiveState.config.cardStyle completely
      
      // Apply same logic to all other style objects
      if (mergedConfig.titleStyle) {
        if (!this.reactiveState.config.titleStyle) {
          this.reactiveState.config.titleStyle = { ...mergedConfig.titleStyle };
        } else {
          Object.keys(mergedConfig.titleStyle).forEach(key => {
            const value = mergedConfig.titleStyle![key as keyof typeof mergedConfig.titleStyle];
            if (value !== undefined && value !== null) {
              (this.reactiveState.config.titleStyle as any)[key] = value;
            }
          });
        }
      }
      
      if (mergedConfig.subtitleStyle) {
        if (!this.reactiveState.config.subtitleStyle) {
          this.reactiveState.config.subtitleStyle = { ...mergedConfig.subtitleStyle };
        } else {
          Object.keys(mergedConfig.subtitleStyle).forEach(key => {
            const value = mergedConfig.subtitleStyle![key as keyof typeof mergedConfig.subtitleStyle];
            if (value !== undefined && value !== null) {
              (this.reactiveState.config.subtitleStyle as any)[key] = value;
            }
          });
        }
      }
      
      if (mergedConfig.valueStyle) {
        if (!this.reactiveState.config.valueStyle) {
          this.reactiveState.config.valueStyle = { ...mergedConfig.valueStyle };
        } else {
          Object.keys(mergedConfig.valueStyle).forEach(key => {
            const value = mergedConfig.valueStyle![key as keyof typeof mergedConfig.valueStyle];
            if (value !== undefined && value !== null) {
              (this.reactiveState.config.valueStyle as any)[key] = value;
            }
          });
        }
      }
      
      if (mergedConfig.iconStyle) {
        if (!this.reactiveState.config.iconStyle) {
          this.reactiveState.config.iconStyle = { ...mergedConfig.iconStyle };
        } else {
          Object.keys(mergedConfig.iconStyle).forEach(key => {
            const value = mergedConfig.iconStyle![key as keyof typeof mergedConfig.iconStyle];
            if (value !== undefined && value !== null) {
              (this.reactiveState.config.iconStyle as any)[key] = value;
            }
          });
        }
      }
      
      if (mergedConfig.descriptionStyle) {
        if (!this.reactiveState.config.descriptionStyle) {
          this.reactiveState.config.descriptionStyle = { ...mergedConfig.descriptionStyle };
        } else {
          Object.keys(mergedConfig.descriptionStyle).forEach(key => {
            const value = mergedConfig.descriptionStyle![key as keyof typeof mergedConfig.descriptionStyle];
            if (value !== undefined && value !== null) {
              (this.reactiveState.config.descriptionStyle as any)[key] = value;
            }
          });
        }
      }
    }
    // If no config provided, reactiveState.config remains completely unchanged (styling preserved)
    
    // Always update data (data updates are independent of config)
    this.reactiveState.data = cleanedData;
    
    // CRITICAL: Final safeguard - ensure style objects are NEVER lost
    // Even if something tried to reset them, restore from currentConfig
    if (!this.reactiveState.config.cardStyle || 
        (typeof this.reactiveState.config.cardStyle === 'object' && Object.keys(this.reactiveState.config.cardStyle).length === 0)) {
      // If cardStyle is missing or empty, restore from currentConfig
      if (this.currentConfig.cardStyle && 
          typeof this.currentConfig.cardStyle === 'object' && 
          Object.keys(this.currentConfig.cardStyle).length > 0) {
        this.reactiveState.config.cardStyle = { ...this.currentConfig.cardStyle };
      }
    }
    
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

