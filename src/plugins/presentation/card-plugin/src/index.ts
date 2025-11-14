import { createApp, reactive, computed } from 'vue';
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
  // container and currentConfig are defined in base class
  private reactiveState: { config: CardConfig; data: any } | null = null;

  defaultConfig(): CardConfig {
    return {
      title: 'Card Title',
      value: '0',
      cardStyle: { backgroundColor: '#ffffff', padding: '20px' }
    };
  }

  async initialize(_context?: any, config?: CardConfig): Promise<void> {
    this.currentConfig = { ...this.defaultConfig(), ...config };
  }

  async render(container: HTMLElement, data: any, config?: CardConfig): Promise<void> {
    // Setup container (handles styling automatically)
    this.setupContainer(container);
    // Container is managed by base class containerManager
    
    // CRITICAL: During hot reload, preserve existing reactive state config if it exists
    // This ensures styles persist even when render() is called again
    // Priority: new config > existing reactiveState.config > currentConfig > defaults
    const baseConfig = (this.reactiveState?.config && Object.keys(this.reactiveState.config).length > 0)
      ? this.reactiveState.config  // Use existing reactive state config (has all styles)
      : this.currentConfig;  // Fall back to currentConfig
    
    // Merge config with data source defaults (simplified approach)
    const mergedConfigWithDefaults = this.mergeConfig(config);
    
    // Merge config with style preservation (simplified approach)
    const mergedConfig = this.mergeConfigWithStyles(
      baseConfig,
      mergedConfigWithDefaults,
      ['cardStyle', 'titleStyle', 'subtitleStyle', 'valueStyle', 'iconStyle', 'descriptionStyle']
    );
    
    // Always preserve the current config to ensure styles persist across updates
    // CRITICAL: Deep clone to prevent reference issues
    this.currentConfig = JSON.parse(JSON.stringify(mergedConfig));
    if (data) this.setData(data);

    // Data should already be transformed by PluginDataTransformer in PluginRenderer
    // However, if dataFormat is configured, the transformation extracts fields to top level
    // If dataFormat is NOT configured, data might still be in nested format like {temperature: {value: "27°C"}}
    // So we need to handle both cases
    
    // Check if data is already transformed (has direct properties like 'value', 'name', etc.)
    const isAlreadyTransformed = data && typeof data === 'object' && 
      !('data' in data && Array.isArray(data.data) && data.schema) && // Not UnifiedDataSet
      (data.value !== undefined || data.name !== undefined || data.title !== undefined);
    
    const cleanedData = isAlreadyTransformed 
      ? (data && typeof data === 'object' ? { ...data } : {})
      : (this.extractData(data) || {});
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
        // Pass reactive state data directly - Vue will track changes to reactiveState.data
        data: computed(() => this.reactiveState?.data || {}),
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
            if (this.reactiveState) {
              (this.reactiveState.config as any)[key] = mergedConfig[key as keyof CardConfig];
            }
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
    const container = this.getContainer();
    if (!this.app || !this.reactiveState || !container) {
      console.warn(`[${this.metadata.id}] update() called but component is not mounted. This should not happen.`);
      return;
    }
    
    // Only update config if explicitly provided - preserve existing styling during data-only refreshes (same as echarts)
    let mergedConfig: CardConfig;
    if (!this.shouldPreserveConfig(config)) {
      // Merge config with data source defaults (simplified approach)
      const mergedConfigWithDefaults = this.mergeConfig(config);
      // Deep merge config with currentConfig, preserving all style properties
      mergedConfig = {
        ...this.currentConfig,
        ...mergedConfigWithDefaults,
        // Deep merge style objects - preserve existing styles, only update if new config has them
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
      
      // Update currentConfig and reactive state config
      this.currentConfig = JSON.parse(JSON.stringify(mergedConfig));
      this.setConfig(mergedConfig);
    } else {
      // No config provided - preserve currentConfig completely unchanged
      mergedConfig = this.currentConfig;
    }
    
    // CRITICAL: Call setData() first, same as echarts plugin (line 504)
    // Data should already be transformed by PluginDataTransformer in panel plugin
    if (data) {
      this.setData(data);
    }
    
    // Use data parameter if provided, otherwise fall back to currentData (same pattern as echarts)
    const cardData = data || this.getData();
    
    // Data should already be transformed by PluginDataTransformer
    // Use it directly if it has transformed properties, otherwise extract from UnifiedDataSet
    let cleanedData: any = {};
    if (cardData) {
      // Check if data is already transformed (has top-level properties like 'value', 'name', etc.)
      if (cardData.value !== undefined || cardData.name !== undefined || cardData.title !== undefined) {
        // Data is already transformed - use it directly
        cleanedData = { ...cardData };
      } else if (cardData.data && Array.isArray(cardData.data) && cardData.schema && cardData.metadata) {
        // UnifiedDataSet format - extract it
        cleanedData = this.extractData(cardData) || {};
      } else {
        // Try to extract from nested format
        cleanedData = this.extractData(cardData) || {};
      }
    }
    
    // Remove fields that are explicitly set in config (they take priority)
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
    // CRITICAL: Only update config in reactive state if config was explicitly provided (simplified approach)
    // This preserves styling during data-only refreshes
    if (!this.shouldPreserveConfig(config)) {
      // Config was provided - update reactive state with deep merge to preserve styles
      // Update non-style properties first (preserve existing ones if not in mergedConfig)
      Object.keys(mergedConfig).forEach(key => {
        if (key !== 'cardStyle' && key !== 'titleStyle' && key !== 'subtitleStyle' && 
            key !== 'valueStyle' && key !== 'iconStyle' && key !== 'descriptionStyle') {
          // Only update if the property exists in mergedConfig (don't overwrite with undefined)
          if (mergedConfig[key as keyof CardConfig] !== undefined) {
            if (this.reactiveState) {
              (this.reactiveState.config as any)[key] = mergedConfig[key as keyof CardConfig];
            }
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
          const cardStyle = this.reactiveState.config.cardStyle;
          if (cardStyle) {
            Object.keys(mergedConfig.cardStyle).forEach(key => {
              const value = mergedConfig.cardStyle![key as keyof typeof mergedConfig.cardStyle];
              // Only update if value is defined (not undefined or null)
              if (value !== undefined && value !== null) {
                (cardStyle as any)[key] = value;
              }
            });
          }
          // If value is undefined/null, keep existing value in reactiveState.config.cardStyle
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
              if (this.reactiveState?.config?.titleStyle) {
                (this.reactiveState.config.titleStyle as any)[key] = value;
              }
            }
          });
        }
      }
      
      if (mergedConfig.subtitleStyle) {
        if (!this.reactiveState.config.subtitleStyle) {
          this.reactiveState.config.subtitleStyle = { ...mergedConfig.subtitleStyle };
        } else {
          const subtitleStyle = this.reactiveState.config.subtitleStyle;
          if (subtitleStyle) {
            Object.keys(mergedConfig.subtitleStyle).forEach(key => {
              const value = mergedConfig.subtitleStyle![key as keyof typeof mergedConfig.subtitleStyle];
              if (value !== undefined && value !== null) {
                (subtitleStyle as any)[key] = value;
              }
            });
          }
        }
      }
      
      if (mergedConfig.valueStyle) {
        if (!this.reactiveState.config.valueStyle) {
          this.reactiveState.config.valueStyle = { ...mergedConfig.valueStyle };
        } else {
          Object.keys(mergedConfig.valueStyle).forEach(key => {
            const value = mergedConfig.valueStyle![key as keyof typeof mergedConfig.valueStyle];
            if (value !== undefined && value !== null) {
              if (this.reactiveState?.config?.valueStyle) {
              (this.reactiveState.config.valueStyle as any)[key] = value;
            }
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
              if (this.reactiveState?.config?.iconStyle) {
              (this.reactiveState.config.iconStyle as any)[key] = value;
            }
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
              if (this.reactiveState?.config?.descriptionStyle) {
              (this.reactiveState.config.descriptionStyle as any)[key] = value;
            }
            }
          });
        }
      }
    }
    // If no config provided, reactiveState.config remains completely unchanged (styling preserved)
    
    // Always update data (data updates are independent of config)
    // Update reactive state data - Vue will reactively update the component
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
  }

  async destroy(): Promise<void> {
    if (this.app) { 
      this.app.unmount(); 
      this.app = null; 
    }
    this.reactiveState = null;
    const container = this.getContainer();
    if (container) { 
      container.innerHTML = ''; 
    }
  }

  resize(): void {}
  setTheme(_theme: string | object): void {}

  // NOTE: mergeWithDataSourceDefaults is now handled by BasePresentationPlugin.mergeConfig()
  // This method is kept for backward compatibility but delegates to the base class
  // Developers should use this.mergeConfig() instead
  // @ts-ignore - Method kept for backward compatibility
  private mergeWithDataSourceDefaults(_pluginConfig: any): any {
    // Delegate to base class helper
    return this.mergeConfig(_pluginConfig);
  }
}

