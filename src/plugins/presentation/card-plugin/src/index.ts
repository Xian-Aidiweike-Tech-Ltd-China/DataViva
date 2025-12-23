import { createApp, reactive, computed } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { transformDataForPlugin } from '../../helpers';
import Card from './components/Card.vue';
import type { CardConfig } from './types';
import { PLUGIN_METADATA } from './metadata';
import { getDefaultCardConfig } from './config/defaults';
import { normalizeCardConfig } from './utils';
import { themeRegistry } from '@/utils/theme-registry';
import getCardThemeContribution from '../theme-contribution';

themeRegistry.registerThemeContributor(PLUGIN_METADATA.id, getCardThemeContribution);

export default class CardPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  private app: any = null;
  // container and currentConfig are defined in base class
  private reactiveState: { config: CardConfig; data: any } | null = null;
  // CRITICAL: Store instance config panel-specific properties separately to ensure they're never overwritten
  // These should ONLY come from the instance config during render(), never from parent or update() config
  private instanceConfigPanelProperties: {
    title?: string;
    icon?: string;
    subtitle?: string;
  } = {};

  private extractCardData(rawData: any, config: CardConfig): any {
    if (!rawData) {
      return {};
    }

    const extracted = this.extractData(rawData) || {};
    const mapping = (config as any)?.fieldMapping || (config as any)?.dataFormat;
    const transforms = (config as any)?.transforms || (config as any)?.dataMapping;

    if (mapping && typeof mapping === 'object') {
      return transformDataForPlugin(rawData as any, {
        dataFormat: mapping,
        dataMapping: Array.isArray(transforms) ? transforms : undefined
      });
    }

    return extracted;
  }

  // NOTE: RenderEngine's StandardRenderStrategy prefers separated update methods
  // (updateData/updateConfig) over the unified update(). CardPlugin must override
  // updateData to ensure polling-driven data refreshes update the Vue reactive state.
  async updateData(data: any): Promise<void> {
    const container = this.getContainer();
    if (!this.app || !this.reactiveState || !container) {
      return;
    }

    if (data !== undefined) {
      this.setData(data);
    }

    const cardData = data !== undefined ? data : this.getData();
    const mergedConfig = this.currentConfig;
    const mapping = (mergedConfig as any)?.fieldMapping || (mergedConfig as any)?.dataFormat;
    const transforms = (mergedConfig as any)?.transforms || (mergedConfig as any)?.dataMapping;

    const cleanedData: any = this.extractCardData(cardData, mergedConfig);
    if (mergedConfig.title !== undefined && mergedConfig.title !== null) {
      delete cleanedData.title;
    }
    if (mergedConfig.icon !== undefined && mergedConfig.icon !== null) {
      delete cleanedData.icon;
    }
    if (mergedConfig.subtitle !== undefined && mergedConfig.subtitle !== null) {
      delete cleanedData.subtitle;
    }

    if (import.meta.env.DEV && mapping && typeof mapping === 'object' && 'valueField' in (mapping as any)) {
      const prevVal = (this.reactiveState?.data as any)?.value;
      const nextVal = (cleanedData as any)?.value;
      console.log('[CardPlugin][updateData] data-only update()', {
        valueField: (mapping as any).valueField,
        hasTransforms: Array.isArray(transforms) && transforms.length > 0,
        prevValue: prevVal,
        nextValue: nextVal,
        cleanedKeys: cleanedData && typeof cleanedData === 'object' ? Object.keys(cleanedData) : undefined,
        dataIsUnifiedDataSet: !!(cardData && typeof cardData === 'object' && Array.isArray((cardData as any).data) && (cardData as any).schema && (cardData as any).metadata)
      });
    }

    this.reactiveState.data = cleanedData;
  }

  protected getPluginDefaults(): any {
    return getDefaultCardConfig();
  }

  protected mergeConfig(config?: any): any {
    const styles = config?.styles;
    if (!styles) {
      return super.mergeConfig(config);
    }

    const mergeStyleObjects = (base: any, override: any) => {
      if (!base || typeof base !== 'object') return (override && typeof override === 'object') ? { ...override } : {};
      if (!override || typeof override !== 'object') return { ...base };
      return { ...base, ...override };
    };

    const normalizedConfig = {
      ...config,
      cardStyle: mergeStyleObjects(styles.card, config?.cardStyle),
      titleStyle: mergeStyleObjects(styles.title, config?.titleStyle),
      titleWrapperStyle: mergeStyleObjects(styles.titleWrapper, config?.titleWrapperStyle),
      subtitleStyle: mergeStyleObjects(styles.subtitle, config?.subtitleStyle),
      valueStyle: mergeStyleObjects(styles.value, config?.valueStyle),
      descriptionStyle: mergeStyleObjects(styles.description, config?.descriptionStyle),
      iconStyle: mergeStyleObjects(styles.icon, config?.iconStyle)
    };

    return super.mergeConfig(normalizedConfig);
  }

  defaultConfig(): CardConfig {
    return getDefaultCardConfig();
  }

  async initialize(_context?: any, config?: CardConfig): Promise<void> {
    const normalizedConfig = normalizeCardConfig(config);
    this.currentConfig = getDefaultCardConfig(normalizedConfig);
  }

  async render(container: HTMLElement, data: any, config?: CardConfig): Promise<void> {
    const normalizedConfig = normalizeCardConfig(config);
    // Setup container (handles styling automatically)
    this.setupContainer(container);
    // Container is managed by base class containerManager
    
    // NOTE: Parent config is passed separately via this.parent (NOT merged into config)
    // If you need to inherit parent styles, explicitly merge them:
    //   const effectiveCardStyle = { ...this.parent?.cardStyle, ...config?.cardStyle };
    // If you need to inherit parent events, explicitly use them:
    //   const effectiveOnClick = config?.onClick || this.parent?.events?.onClick;
    // This ensures clear separation and prevents unintended inheritance.
    
    // CRITICAL: During hot reload, preserve existing reactive state config if it exists
    // This ensures styles persist even when render() is called again
    // Priority: new config > existing reactiveState.config > currentConfig > defaults
    // BUT: Remove panel-specific properties from baseConfig - they should NEVER be merged
    const baseConfig = (this.reactiveState?.config && Object.keys(this.reactiveState.config).length > 0)
      ? this.reactiveState.config  // Use existing reactive state config (has all styles)
      : this.currentConfig;  // Fall back to currentConfig
    
    // CRITICAL: Remove panel-specific properties from baseConfig before merging
    // These should ONLY come from instance config, never from parent/theme or previous config
    // Use base class constant to ensure consistency
    const panelSpecificKeys = this.PANEL_SPECIFIC_KEYS;
    const cleanedBaseConfig = { ...baseConfig };
    panelSpecificKeys.forEach(key => {
      // Always remove panel-specific keys from baseConfig - they should ONLY come from instance config
      delete (cleanedBaseConfig as any)[key];
    });
    
    // Merge config with data source defaults and theme/parent styles
    // Parent is now separate and only contains style properties, so it won't have title/icon/subtitle
    const mergedConfigWithDefaults = this.mergeConfig(normalizedConfig);
    
    // CRITICAL: Remove panel-specific properties from mergedConfigWithDefaults if they came from parent/theme
    // These should ONLY come from the instance config (childConfig.config), never from parent/theme
    panelSpecificKeys.forEach(key => {
      // If the key is in mergedConfigWithDefaults but NOT in the original config, remove it
      // This means it came from parent/theme merge, not from instance config
      if ((mergedConfigWithDefaults as any)[key] !== undefined && (!normalizedConfig || (normalizedConfig as any)[key] === undefined)) {
        delete (mergedConfigWithDefaults as any)[key];
      }
    });
    
    // CRITICAL: Ensure instance config title/icon/subtitle are preserved
    // These should NEVER come from parent - parent is separate and only for styles
    if (normalizedConfig) {
      if ((normalizedConfig as any).title !== undefined) {
        (mergedConfigWithDefaults as any).title = (normalizedConfig as any).title;
      }
      if ((normalizedConfig as any).icon !== undefined) {
        (mergedConfigWithDefaults as any).icon = (normalizedConfig as any).icon;
      }
      if ((normalizedConfig as any).subtitle !== undefined) {
        (mergedConfigWithDefaults as any).subtitle = (normalizedConfig as any).subtitle;
      }
    }
    
    // Automatically identify style keys from config (ending with 'Style')
    // This allows flexibility without hardcoding style property names
    const styleKeys = Object.keys(mergedConfigWithDefaults).filter(key => 
      this.STYLE_PROPERTY_PATTERN.test(key)
    );
    
    // Merge config with style preservation (simplified approach)
    // Use cleanedBaseConfig to prevent panel properties from being merged
    const mergedConfig = this.mergeConfigWithStyles(
      cleanedBaseConfig,
      mergedConfigWithDefaults,
      styleKeys.length > 0 ? styleKeys : ['cardStyle', 'titleStyle', 'subtitleStyle', 'valueStyle', 'iconStyle', 'descriptionStyle']
    );
    
    // CRITICAL: Final safeguard - ensure panel-specific properties are removed from merged config
    // These should ONLY come from the instance config (childConfig.config), never from parent/theme
    // NOTE: cardStyle is NOT panel-specific for card plugin itself - it should be deep-merged from theme
    // Only panel-specific properties like title, icon, subtitle should be removed
    panelSpecificKeys.forEach(key => {
      // Skip cardStyle - it's a style property that should be deep-merged, not treated as panel-specific
      if (key === 'cardStyle') {
        return; // Don't remove cardStyle - it should be preserved from theme merge
      }
      
      // Only keep if it's explicitly set in the instance config
      if (!normalizedConfig || (normalizedConfig as any)[key] === undefined) {
        delete (mergedConfig as any)[key];
      } else {
        // Explicitly set from instance config - ensure it's preserved
        (mergedConfig as any)[key] = (normalizedConfig as any)[key];
      }
    });
    
    // Always preserve the current config to ensure styles persist across updates
    // CRITICAL: Deep clone to prevent reference issues
    this.currentConfig = JSON.parse(JSON.stringify(mergedConfig));
    if (data) this.setData(data);

    const cleanedData: any = this.extractCardData(data, mergedConfig);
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
      // CRITICAL: Create reactiveConfig from scratch, NOT from mergedConfig
      // This ensures panel-specific properties are NEVER included unless explicitly from instance config
      const reactiveConfig: any = {};
      const panelSpecificKeys = this.PANEL_SPECIFIC_KEYS;
      
      // Copy all non-panel-specific properties from mergedConfig
      Object.keys(mergedConfig).forEach(key => {
        if (!panelSpecificKeys.includes(key)) {
          reactiveConfig[key] = (mergedConfig as any)[key];
        }
      });
      
      // CRITICAL: Explicitly set panel-specific properties ONLY from instance config
      // These should NEVER come from mergedConfig (which might have panel title from parent/theme)
      // Store these properties separately so they can be preserved during update() calls
      if (normalizedConfig) {
        panelSpecificKeys.forEach(key => {
          if ((normalizedConfig as any)[key] !== undefined) {
            reactiveConfig[key] = (normalizedConfig as any)[key];
            // Store panel-specific properties from instance config
            if (key === 'title' || key === 'icon' || key === 'subtitle') {
              (this.instanceConfigPanelProperties as any)[key] = (normalizedConfig as any)[key];
            }
          }
          // If not in instance config, don't set it (don't use panel title from mergedConfig)
        });
      }
      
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
        // Pass parent config separately - NOT merged into config
        parent: this.parent || undefined,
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
        // BUT: Panel-specific properties should ONLY come from instance config, never from mergedConfig if it came from parent
        const panelSpecificKeys = this.PANEL_SPECIFIC_KEYS;
        Object.keys(mergedConfig).forEach(key => {
          // Skip panel-specific keys - they should only come from instance config
          if (panelSpecificKeys.includes(key)) {
            // Only update if it's explicitly set in the instance config
            if (config && (config as any)[key] !== undefined) {
              if (this.reactiveState) {
                // CRITICAL: Always use instance config value, never from mergedConfig
                (this.reactiveState.config as any)[key] = (config as any)[key];
              }
            } else {
              // Remove panel-specific property from reactive state if it's not in instance config
              if (this.reactiveState && (this.reactiveState.config as any)[key] !== undefined) {
                delete (this.reactiveState.config as any)[key];
              }
            }
            return;
          }
          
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
    const normalizedConfig = normalizeCardConfig(config);
    if (!this.shouldPreserveConfig(normalizedConfig)) {
      // CRITICAL: Remove panel-specific properties from currentConfig before merging
      // Panel properties should NEVER be inherited by child plugins
      const panelSpecificKeys = this.PANEL_SPECIFIC_KEYS;
      const cleanedCurrentConfig = { ...this.currentConfig };
      panelSpecificKeys.forEach(key => {
        // Always remove panel-specific keys from currentConfig - they should ONLY come from instance config
        delete cleanedCurrentConfig[key];
      });
      
      // Merge config with data source defaults (simplified approach)
      const mergedConfigWithDefaults = this.mergeConfig(normalizedConfig);
      
      // CRITICAL: Remove panel-specific properties from mergedConfigWithDefaults if they came from parent/theme
      // These should ONLY come from the instance config (childConfig.config), never from parent/theme
      panelSpecificKeys.forEach(key => {
        // If the key is in mergedConfigWithDefaults but NOT in the original config, remove it
        // This means it came from parent/theme merge, not from instance config
        if ((mergedConfigWithDefaults as any)[key] !== undefined && (!normalizedConfig || (normalizedConfig as any)[key] === undefined)) {
          delete mergedConfigWithDefaults[key];
        }
      });
      
      // Deep merge config with cleanedCurrentConfig, preserving all style properties
      mergedConfig = {
        ...cleanedCurrentConfig,
        ...mergedConfigWithDefaults,
        // Deep merge style objects - preserve existing styles, only update if new config has them
        cardStyle: mergedConfigWithDefaults.cardStyle 
          ? { 
              ...(cleanedCurrentConfig.cardStyle || {}),
              ...mergedConfigWithDefaults.cardStyle
            }
          : (cleanedCurrentConfig.cardStyle || {}),
        titleStyle: mergedConfigWithDefaults.titleStyle 
          ? { 
              ...(cleanedCurrentConfig.titleStyle || {}), 
              ...mergedConfigWithDefaults.titleStyle 
            }
          : (cleanedCurrentConfig.titleStyle || {}),
        subtitleStyle: mergedConfigWithDefaults.subtitleStyle 
          ? { 
              ...(cleanedCurrentConfig.subtitleStyle || {}), 
              ...mergedConfigWithDefaults.subtitleStyle 
            }
          : (cleanedCurrentConfig.subtitleStyle || {}),
        valueStyle: mergedConfigWithDefaults.valueStyle 
          ? { 
              ...(cleanedCurrentConfig.valueStyle || {}), 
              ...mergedConfigWithDefaults.valueStyle 
            }
          : (cleanedCurrentConfig.valueStyle || {}),
        iconStyle: mergedConfigWithDefaults.iconStyle 
          ? { 
              ...(cleanedCurrentConfig.iconStyle || {}), 
              ...mergedConfigWithDefaults.iconStyle 
            }
          : (cleanedCurrentConfig.iconStyle || {}),
        descriptionStyle: mergedConfigWithDefaults.descriptionStyle 
          ? { 
              ...(cleanedCurrentConfig.descriptionStyle || {}), 
              ...mergedConfigWithDefaults.descriptionStyle 
            }
          : (cleanedCurrentConfig.descriptionStyle || {})
      };
      
      // CRITICAL: Final safeguard - ensure panel-specific properties are removed from merged config
      // These should ONLY come from the instance config (childConfig.config), never from parent/theme
      // Parent config is separate and only contains style properties, but we still need to ensure
      // that title/icon/subtitle only come from instance config
      panelSpecificKeys.forEach(key => {
        // Only keep if it's explicitly set in the instance config
        if (!normalizedConfig || (normalizedConfig as any)[key] === undefined) {
          delete (mergedConfig as any)[key];
        } else {
          // Explicitly set from instance config - ensure it's preserved
          (mergedConfig as any)[key] = (normalizedConfig as any)[key];
        }
      });
      
      // Update currentConfig and reactive state config
      this.currentConfig = JSON.parse(JSON.stringify(mergedConfig));
      this.setConfig(mergedConfig);
    } else {
      // No config provided - preserve currentConfig completely unchanged
      // BUT: CRITICAL - Remove panel-specific properties from reactive state if they exist
      // This ensures that even if currentConfig has panel properties (from before cleaning was added),
      // they won't be used in the reactive state
      const panelSpecificKeys = ['title', 'showHeader', 'headerStyle', 'contentStyle', 'layout', 'children', 'background', 'cardStyle', 'icon', 'subtitle'];
      mergedConfig = { ...this.currentConfig };
      
      // CRITICAL: Remove panel-specific properties from reactive state if they exist
      // These should ONLY come from instance config, never from parent/theme
      // When update() is called with data but no config, we need to ensure reactive state
      // doesn't have panel-specific properties that came from parent
      // BUT: We need to preserve the instance config title if it was set during render()
      if (this.reactiveState?.config) {
        const reactiveConfig = this.reactiveState.config;
        
        panelSpecificKeys.forEach(key => {
          // If the reactive state has a panel-specific property, check if it's the panel title
          // Panel title "跑道气象监测" should never be in child card configs
          if ((reactiveConfig as any)[key] !== undefined) {
            if (key === 'title') {
              const currentTitle = (reactiveConfig as any)[key];
              const storedTitle = this.instanceConfigPanelProperties.title;
              if (storedTitle && currentTitle !== storedTitle) {
                // If stored instance title is different, use it
                reactiveConfig.title = storedTitle;
              }
            } else {
              // For other panel-specific keys, remove them if they exist
              delete (reactiveConfig as any)[key];
            }
          } else if (key === 'title' && this.instanceConfigPanelProperties.title) {
            // If reactive state doesn't have a title but we have stored instance title, set it
            reactiveConfig.title = this.instanceConfigPanelProperties.title;
          }
        });
      }
    }
    
    // CRITICAL: Call setData() first, same as echarts plugin (line 504)
    if (data) {
      this.setData(data);
    }
    
    // Use data parameter if provided, otherwise fall back to currentData (same pattern as echarts)
    const cardData = data || this.getData();
    
    const mapping = (mergedConfig as any)?.fieldMapping || (mergedConfig as any)?.dataFormat;
    const transforms = (mergedConfig as any)?.transforms || (mergedConfig as any)?.dataMapping;
    const cleanedData: any = this.extractCardData(cardData, mergedConfig);

    if (import.meta.env.DEV && mapping && typeof mapping === 'object' && 'valueField' in (mapping as any)) {
      const prevVal = (this.reactiveState?.data as any)?.value;
      const nextVal = (cleanedData as any)?.value;
      console.log('[CardPlugin][fieldMapping=noise.value] update()', {
        hasTransforms: Array.isArray(transforms) && transforms.length > 0,
        prevValue: prevVal,
        nextValue: nextVal,
        cleanedKeys: cleanedData && typeof cleanedData === 'object' ? Object.keys(cleanedData) : undefined,
        dataIsUnifiedDataSet: !!(cardData && typeof cardData === 'object' && Array.isArray((cardData as any).data) && (cardData as any).schema && (cardData as any).metadata)
      });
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
    if (!this.shouldPreserveConfig(normalizedConfig)) {
      // Config was provided - update reactive state with deep merge to preserve styles
      // CRITICAL: Remove panel-specific properties before updating reactive state
      // Panel properties should NEVER be inherited by child plugins
      const panelSpecificKeys = this.PANEL_SPECIFIC_KEYS;
      const reactiveState = this.reactiveState;
      const instanceConfigPanelProperties = this.instanceConfigPanelProperties;
      
      // CRITICAL: Panel-specific properties should ONLY come from instance config (set during render())
      // They should NEVER be updated via update() config parameter - parent and child configs are separate
      // If update() receives panel-specific properties in config, ignore them and use stored instance values
      if (normalizedConfig) {
        panelSpecificKeys.forEach(key => {
          // CRITICAL: Ignore panel-specific properties from update() config
          // These should ONLY come from instance config during render(), never from update()
          // Parent config is separate and doesn't contain these properties
          // If config contains them, it's likely a mistake - use stored instance values instead
          if ((normalizedConfig as any)[key] !== undefined) {
            // Use stored instance config value instead
            if (instanceConfigPanelProperties[key as keyof typeof instanceConfigPanelProperties] !== undefined && reactiveState) {
              (reactiveState.config as any)[key] = instanceConfigPanelProperties[key as keyof typeof instanceConfigPanelProperties];
            }
            return; // Skip this property - don't update it from config
          }
        });
        
        // Update non-panel-specific properties from config
        Object.keys(normalizedConfig).forEach(key => {
          if (!panelSpecificKeys.includes(key) && reactiveState) {
            (reactiveState.config as any)[key] = (normalizedConfig as any)[key];
          }
        });
      } else {
        // No config provided - ensure panel-specific properties match stored instance config values
        // These should ONLY come from instance config, never from parent or reactive state
        panelSpecificKeys.forEach(key => {
          if (reactiveState) {
            const storedValue = instanceConfigPanelProperties[key as keyof typeof instanceConfigPanelProperties];
            const currentValue = (reactiveState.config as any)[key];
            
            if (storedValue !== undefined) {
              // If we have a stored instance value, use it
              if (currentValue !== storedValue) {
                (reactiveState.config as any)[key] = storedValue;
              }
            } else if (currentValue !== undefined) {
              // If no stored value but reactive state has one, remove it (it shouldn't be there)
              delete (reactiveState.config as any)[key];
            }
          }
        });
      }
      
      // Update non-style properties (skip panel-specific keys - already handled above)
      Object.keys(mergedConfig).forEach(key => {
        // Skip panel-specific keys - they should only come from instance config
        if (panelSpecificKeys.includes(key)) {
          return; // Already handled above
        }
        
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
  
  /**
   * Set the theme for the card plugin
   * Stores the theme object for use in mergeThemeStyles
   */
  setTheme(theme: string | object): void {
    this.theme = theme;
  }

  // NOTE: mergeWithDataSourceDefaults is now handled by BasePresentationPlugin.mergeConfig()
  // This method is kept for backward compatibility but delegates to the base class
  // Developers should use this.mergeConfig() instead
  // @ts-ignore - Method kept for backward compatibility
  private mergeWithDataSourceDefaults(_pluginConfig: any): any {
    // Delegate to base class helper
    return this.mergeConfig(_pluginConfig);
  }
}

