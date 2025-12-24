/**
 * View Switcher Plugin
 * 
 * A highly customizable container plugin for switching between multiple views
 * inside panels, modals, and other containers. Supports grid/absolute/flex positioning
 * and configurable button group placement.
 */

import { createApp, h, ref } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';
import type {
  ViewSwitcherPluginConfig,
  ViewSwitcherButtonGroupConfig,
  ViewSwitcherLayoutConfig,
  ViewConfig,
  ChildPluginConfig
} from './types';
import { validateViewSwitcherConfig } from './schemas/ViewSwitcherPluginSchema';
import { getDefaultViewSwitcherConfig, DEFAULT_VIEW_SWITCHER_CONFIG, viewSwitcherInternalDefaults } from './config/defaults';
import { normalizeViewSwitcherConfig } from './utils';
import {
  getLayoutStyles,
  getAnimationStyles
} from './utils';

import { themeRegistry } from '@/utils/theme-registry';
import getViewSwitcherThemeContribution from '../theme-contribution';

themeRegistry.registerThemeContributor(PLUGIN_METADATA.id, getViewSwitcherThemeContribution);

type ResolvedSwitcherButtonStyle = NonNullable<ViewSwitcherButtonGroupConfig['buttonStyle']> & {
  padding: string;
  fontSize: string;
  borderRadius: string;
  border: string;
  background: string;
  backgroundColor: string;
  textColor: string;
  transition: string;
};

const DEFAULT_BUTTON_STYLE: ResolvedSwitcherButtonStyle = {
  padding: '8px 16px',
  fontSize: '14px',
  fontWeight: '600',
  letterSpacing: '0px',
  borderRadius: '4px',
  border: '1px solid #e0e0e0',
  background: 'transparent',
  backgroundColor: 'transparent',
  color: 'transparent',
  textColor: '#333',
  transition: 'all 0.2s',
  backdropFilter: 'none',
  filter: 'none'
};

/**
 * Child plugin instance interface
 */
interface ChildPluginInstance {
  pluginId: string; // Composite plugin ID for RenderEngine operations
  instanceId: string; // Unique ID for this specific child instance
  basePluginType?: string; // Base plugin type (e.g., 'echarts')
  instance: any; // Plugin instance from RenderEngine
  config: ChildPluginConfig;
  container: HTMLElement;
  viewId: string; // Which view this child belongs to
  dataSourceCallback?: () => void;
  visible: boolean;
}

/**
 * View Switcher Plugin
 * 
 * Provides a container with switchable views, each containing child plugins.
 * Highly customizable via JSON schema configuration.
 * 
 * @example
 * ```json
 * {
 *   "views": [
 *     {
 *       "id": "view1",
 *       "label": "Chart View",
 *       "plugins": [
 *         {
 *           "id": "chart1",
 *           "pluginId": "echarts",
 *           "config": { "chartType": "line" }
 *         }
 *       ]
 *     },
 *     {
 *       "id": "view2",
 *       "label": "Table View",
 *       "plugins": [
 *         {
 *           "id": "table1",
 *           "pluginId": "table",
 *           "config": { "columns": [], "data": [] }
 *         }
 *       ]
 *     }
 *   ],
 *   "buttonGroup": {
 *     "position": "top",
 *     "orientation": "horizontal",
 *     "alignment": { "horizontal": "center" }
 *   },
 *   "layout": {
 *     "type": "flex",
 *     "direction": "column",
 *     "gap": 16
 *   }
 * }
 * ```
 */
export default class ViewSwitcherPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  private activeViewId: string | null = null;
  private childPlugins: ChildPluginInstance[] = [];
  private buttonGroupContainer: HTMLElement | null = null;
  private buttonGroupVueApp: any = null;
  // @ts-ignore - Wrapper for button group and view container (kept for potential future use)
  private contentWrapper: HTMLElement | null = null;
  private viewContainer: HTMLElement | null = null;
  private viewContainers: Map<string, HTMLElement> = new Map();

  constructor() {
    super();
  }

  /**
   * Initialize the plugin with configuration
   */
  async initialize(config?: ViewSwitcherPluginConfig): Promise<void> {
    const normalizedConfig = normalizeViewSwitcherConfig(config) as ViewSwitcherPluginConfig;
    
    // Validate configuration
    const validation = validateViewSwitcherConfig(normalizedConfig || {});
    if (!validation.isValid) {
      throw new Error(`Invalid configuration: ${validation.errors?.join(', ')}`);
    }

    this.currentConfig = getDefaultViewSwitcherConfig(normalizedConfig);
    
    // Set default active view
    const currentConfig = this.currentConfig;
    if (currentConfig.defaultView) {
      this.activeViewId = currentConfig.defaultView;
    } else if (currentConfig.views && currentConfig.views.length > 0) {
      this.activeViewId = currentConfig.views[0].id;
    }

  }

  /**
   * Render the plugin in the provided container
   */
  async render(container: HTMLElement, _data: any, config?: ViewSwitcherPluginConfig): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }

    // Setup container with custom styles (simplified approach)
    this.setupContainer(container, {
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    });
    // Container is managed by base class containerManager
    
    // Merge config with data source defaults (simplified approach)
    const normalizedConfig = normalizeViewSwitcherConfig(config) as ViewSwitcherPluginConfig;
    const mergedConfig = this.mergeConfig(normalizedConfig);
    this.currentConfig = { ...(this.currentConfig || {}), ...mergedConfig };

    // Validate configuration
    const validation = validateViewSwitcherConfig(this.currentConfig);
    if (!validation.isValid) {
      throw new Error(`Invalid configuration: ${validation.errors?.join(', ')}`);
    }

    // Clear container
    container.innerHTML = '';

    try {
      const currentConfig = (this.currentConfig || {}) as ViewSwitcherPluginConfig;
      
      // Apply container styles from config
      if (currentConfig.containerStyle) {
        const style = currentConfig.containerStyle;
        if (style.backgroundColor) container.style.backgroundColor = style.backgroundColor;
        if (style.borderRadius) container.style.borderRadius = style.borderRadius;
        if (style.border) container.style.border = style.border;
        if (style.padding) container.style.padding = style.padding;
        if (style.margin) container.style.margin = style.margin;
        if (style.boxShadow) container.style.boxShadow = style.boxShadow;
      }

      // Create wrapper div for button group and view container
      const contentWrapper = document.createElement('div');
      contentWrapper.className = 'view-switcher-content-wrapper';
      
      const buttonGroupConfig = (currentConfig.buttonGroup || DEFAULT_VIEW_SWITCHER_CONFIG.buttonGroup) as ViewSwitcherButtonGroupConfig;
      const buttonPosition = buttonGroupConfig.position || 'top';
      
      // Determine flex direction based on button group position
      let flexDirection = 'column';
      if (buttonPosition === 'left' || buttonPosition === 'right') {
        flexDirection = 'row';
      }
      
      // Set wrapper layout
      contentWrapper.style.cssText = `
        display: flex;
        flex-direction: ${flexDirection};
        width: 100%;
        height: 100%;
        flex: 1 1 0%;
        min-height: 0;
        min-width: 0;
        position: relative;
        overflow: hidden;
        box-sizing: border-box;
      `;
      
      container.appendChild(contentWrapper);
      this.contentWrapper = contentWrapper;

      // Render button group and view container inside the wrapper
      await this.renderButtonGroup(contentWrapper);
      await this.renderViewContainer(contentWrapper);
      
      // Render all views (initially hidden)
      await this.renderAllViews();
      
      // Show active view
      if (this.activeViewId) {
        this.switchView(this.activeViewId);
      }

    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to render plugin:`, error);
      throw error;
    }
  }

  /**
   * Render the button group using Vue.js (same as button-group-plugin)
   */
  private async renderButtonGroup(parentContainer: HTMLElement): Promise<void> {
    // Validate parentContainer before any DOM operations
    if (!parentContainer) {
      console.warn(`[${this.metadata.id}] Parent container is null, cannot render button group`);
      return;
    }
    
    const currentConfig = this.getConfig() as ViewSwitcherPluginConfig;
    const buttonGroupConfig = currentConfig.buttonGroup || DEFAULT_VIEW_SWITCHER_CONFIG.buttonGroup;
    
    // Destroy existing Vue app if any
    this.destroyButtonGroupVueApp();
    
    // Create button group container
    const buttonGroupContainer = document.createElement('div');
    buttonGroupContainer.className = 'view-switcher-button-group';
    
    // Apply container styles
    const typedButtonGroupConfig = buttonGroupConfig as ViewSwitcherButtonGroupConfig;
    const containerStyle = this.getButtonGroupContainerStyle(typedButtonGroupConfig);
    buttonGroupContainer.style.cssText = containerStyle + `; position: relative; z-index: 10; pointer-events: auto;`;
    
    // Position button group based on configuration
    const typedConfig = buttonGroupConfig as ViewSwitcherButtonGroupConfig;
    const position = typedConfig.position || 'top';
    if (position === 'absolute' && typedConfig.absolute) {
      // Absolute positioning - positioned relative to wrapper
      // Validate parentContainer is in DOM before appending
      if (!parentContainer.parentNode) {
        console.warn(`[${this.metadata.id}] Parent container is not in the DOM, cannot append button group`);
        return;
      }
      
      try {
        parentContainer.appendChild(buttonGroupContainer);
      } catch (error) {
        console.error(`[${this.metadata.id}] Failed to append button group container:`, error);
        return;
      }
      buttonGroupContainer.style.position = 'absolute';
      if (typedConfig.absolute.top !== undefined) {
        buttonGroupContainer.style.top = typeof typedConfig.absolute.top === 'number' 
          ? `${typedConfig.absolute.top}px` 
          : typedConfig.absolute.top;
      }
      if (typedConfig.absolute.left !== undefined) {
        buttonGroupContainer.style.left = typeof typedConfig.absolute.left === 'number'
          ? `${typedConfig.absolute.left}px`
          : typedConfig.absolute.left;
      }
      if (typedConfig.absolute.right !== undefined) {
        buttonGroupContainer.style.right = typeof typedConfig.absolute.right === 'number'
          ? `${typedConfig.absolute.right}px`
          : typedConfig.absolute.right;
      }
      if (typedConfig.absolute.bottom !== undefined) {
        buttonGroupContainer.style.bottom = typeof typedConfig.absolute.bottom === 'number'
          ? `${typedConfig.absolute.bottom}px`
          : typedConfig.absolute.bottom;
      }
      if (typedConfig.absolute.zIndex !== undefined) {
        buttonGroupContainer.style.zIndex = String(typedConfig.absolute.zIndex);
      }
      } else {
        // Relative positioning (top, bottom, left, right) - use flex layout
        // Get spacing value from config or defaults
        const spacing = buttonGroupConfig?.spacing ?? viewSwitcherInternalDefaults.buttonGroupSpacing;
        const spacingValue = typeof spacing === 'number' ? `${spacing}px` : spacing;
        
        // Validate parentContainer before DOM operations
        if (!parentContainer || !parentContainer.parentNode) {
          console.warn(`[${this.metadata.id}] Parent container is not in the DOM, cannot position button group`);
          return;
        }
        
        try {
          if (position === 'top') {
            // Safely insert before first child, or append if no first child
            const firstChild = parentContainer.firstChild;
            if (firstChild && firstChild.parentNode === parentContainer) {
              parentContainer.insertBefore(buttonGroupContainer, firstChild);
            } else {
              parentContainer.insertBefore(buttonGroupContainer, null);
            }
            buttonGroupContainer.style.flexShrink = '0';
            buttonGroupContainer.style.minHeight = 'auto';
            buttonGroupContainer.style.width = '100%';
            buttonGroupContainer.style.marginBottom = spacingValue;
          } else if (position === 'bottom') {
            parentContainer.appendChild(buttonGroupContainer);
            buttonGroupContainer.style.flexShrink = '0';
            buttonGroupContainer.style.minHeight = 'auto';
            buttonGroupContainer.style.width = '100%';
            buttonGroupContainer.style.marginTop = spacingValue;
          } else if (position === 'left') {
            // Wrapper is set to row in render method
            // Safely insert before first child, or append if no first child
            const firstChild = parentContainer.firstChild;
            if (firstChild && firstChild.parentNode === parentContainer) {
              parentContainer.insertBefore(buttonGroupContainer, firstChild);
            } else {
              parentContainer.insertBefore(buttonGroupContainer, null);
            }
            buttonGroupContainer.style.width = 'auto';
            buttonGroupContainer.style.flexShrink = '0';
            buttonGroupContainer.style.minWidth = 'auto';
            buttonGroupContainer.style.height = '100%';
            buttonGroupContainer.style.alignSelf = 'stretch';
            buttonGroupContainer.style.marginRight = spacingValue;
          } else if (position === 'right') {
            // Wrapper is set to row in render method
            parentContainer.appendChild(buttonGroupContainer);
            buttonGroupContainer.style.width = 'auto';
            buttonGroupContainer.style.flexShrink = '0';
            buttonGroupContainer.style.minWidth = 'auto';
            buttonGroupContainer.style.height = '100%';
            buttonGroupContainer.style.alignSelf = 'stretch';
            buttonGroupContainer.style.marginLeft = spacingValue;
          }
        } catch (error) {
          console.error(`[${this.metadata.id}] Failed to position button group:`, error);
          // Fallback: try to append to parent container
          try {
            if (parentContainer && parentContainer.parentNode) {
              parentContainer.appendChild(buttonGroupContainer);
            }
          } catch (fallbackError) {
            console.error(`[${this.metadata.id}] Fallback append also failed:`, fallbackError);
          }
        }
      }

    // Get visible views
    const views = (currentConfig.views || []).filter(view => view.visible !== false);

    // Capture 'this' context for use in render function
    const self = this;

    // Track hover state for each view using reactive refs
    const hoverStates = new Map<string, ReturnType<typeof ref<boolean>>>();
    views.forEach(view => {
      hoverStates.set(view.id, ref(false));
    });

    // Create Vue app for button rendering
    this.buttonGroupVueApp = createApp({
      setup() {
        return {
          hoverStates,
          views,
          buttonGroupConfig,
          self
        };
      },
      render() {
        return h('div', {
          style: self.getButtonGroupContainerStyle(buttonGroupConfig as ViewSwitcherButtonGroupConfig)
        }, [
          views.map(view => {
            const hoverState = hoverStates.get(view.id);
            const isHovered = hoverState?.value || false;
            const isActive = self.activeViewId === view.id;
            
            return h('button', {
              key: view.id,
              disabled: view.disabled === true,
              onClick: (e: Event) => {
                e.preventDefault();
                e.stopPropagation();
                if (!view.disabled) {
                  self.switchView(view.id);
                }
              },
              onMouseenter: () => {
                if (!view.disabled && !isActive && hoverState) {
                  hoverState.value = true;
                }
              },
              onMouseleave: () => {
                if (hoverState) {
                  hoverState.value = false;
                }
              },
              onMousedown: (e: Event) => {
                e.stopPropagation();
              },
              onMouseup: (e: Event) => {
                e.stopPropagation();
              },
              style: self.getButtonStyleString(view, buttonGroupConfig as ViewSwitcherButtonGroupConfig, isActive, isHovered) + '; cursor: pointer; pointer-events: auto; position: relative; z-index: 1; user-select: none;',
              class: 'view-switcher-button'
            }, [
              view.icon ? h('span', { 
                class: 'view-switcher-icon', 
                style: self.getIconStyle(buttonGroupConfig as ViewSwitcherButtonGroupConfig)
              }, view.icon) : null,
              view.label
            ]);
          })
        ]);
      }
    });

    // Mount the Vue app
    this.buttonGroupVueApp.mount(buttonGroupContainer);
    this.buttonGroupContainer = buttonGroupContainer;
  }

  /**
   * Destroy button group Vue app
   */
  private destroyButtonGroupVueApp(): void {
    if (this.buttonGroupVueApp) {
      this.buttonGroupVueApp.unmount();
      this.buttonGroupVueApp = null;
    }
    if (this.buttonGroupContainer && this.buttonGroupContainer.parentNode) {
      this.buttonGroupContainer.parentNode.removeChild(this.buttonGroupContainer);
    }
    this.buttonGroupContainer = null;
  }

  /**
   * Get button group container style (same logic as button-group-plugin)
   */
  private getButtonGroupContainerStyle(buttonGroupConfig: ViewSwitcherPluginConfig['buttonGroup']): string {
    const orientation = buttonGroupConfig?.orientation || 'horizontal';
    const flexDirection = orientation === 'horizontal' ? 'row' : 'column';
    const isColumn = flexDirection === 'column';
    const rawGap = buttonGroupConfig?.gap;
    const resolvedGap =
      rawGap === 0
        ? '0px'
        : typeof rawGap === 'number'
          ? `${rawGap}px`
          : (rawGap ?? '8px');
    
    // Map alignment values (same as button-group-plugin)
    const mapAlignmentValue = (value: string | undefined, defaultVal: string): string => {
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
    };

    const horizontalAlign = mapAlignmentValue(buttonGroupConfig?.alignment?.horizontal, 'flex-start');
    const verticalAlign = mapAlignmentValue(buttonGroupConfig?.alignment?.vertical, 'center');

    const style: any = {
      display: 'flex',
      flexDirection: flexDirection,
      gap: resolvedGap,
      flexWrap: buttonGroupConfig?.wrap ? 'wrap' : 'nowrap',
      justifyContent: isColumn ? verticalAlign : horizontalAlign,
      alignItems: isColumn ? horizontalAlign : verticalAlign,
      boxSizing: 'border-box',
      ...buttonGroupConfig?.style
    };
    
    // Set width/height based on position and orientation
    if (buttonGroupConfig?.position === 'absolute') {
      style.width = 'auto';
      style.height = 'auto';
    } else if (buttonGroupConfig?.position === 'left' || buttonGroupConfig?.position === 'right') {
      // For left/right positioning, width is auto, height is 100%
      style.width = 'auto';
      style.height = '100%';
    } else {
      // For top/bottom positioning, width is 100%, height is auto
      style.width = '100%';
      style.height = 'auto';
      style.minHeight = 'auto';
    }

    return Object.entries(style)
      .map(([key, value]) => `${this.camelToKebab(key)}: ${value}`)
      .join('; ');
  }

  /**
   * Get button style string (same logic as button-group-plugin)
   * Now supports hover state
   */
  private getButtonStyleString(
    _view: ViewConfig,
    buttonGroupConfig: ViewSwitcherPluginConfig['buttonGroup'],
    isActive: boolean,
    isHovered: boolean = false
  ): string {
    const buttonStyle = {
      ...DEFAULT_BUTTON_STYLE,
      ...(buttonGroupConfig?.buttonStyle || {})
    } as ResolvedSwitcherButtonStyle;
    const orientation = buttonGroupConfig?.orientation || 'horizontal';
    const flexDirection = orientation === 'horizontal' ? 'row' : 'column';
    const isColumn = flexDirection === 'column';

    // Default values (same as button-group-plugin)
    const basePadding = buttonStyle.padding || '8px 16px';
    const baseFontSize = buttonStyle.fontSize || '14px';
    const baseBorderRadius = buttonStyle.borderRadius || '4px';
    const baseBorder = buttonStyle.border
      ? buttonStyle.border
      : buttonStyle.borderColor
        ? `1px solid ${buttonStyle.borderColor}`
        : DEFAULT_BUTTON_STYLE.border;
    const baseBg = buttonStyle.background ?? buttonStyle.backgroundColor ?? '';
    const baseColor = buttonStyle.textColor;
    const activeBg = buttonStyle.activeColor || baseBg;
    const activeColor = buttonStyle.activeTextColor || '#ffffff';
    const activeBorder = buttonStyle.activeBorderColor ? `1px solid ${buttonStyle.activeBorderColor}` : baseBorder;

    // Hover state values
    const hoverBg = buttonStyle.hoverColor;
    const hoverTextColor = buttonStyle.hoverTextColor;
    const hoverBorder = buttonStyle.hoverBorderColor ? `1px solid ${buttonStyle.hoverBorderColor}` : baseBorder;

    const widthRules = isColumn
      ? 'width: 100%; min-width: auto; max-width: 100%; white-space: normal; word-wrap: break-word; overflow-wrap: break-word;'
      : '';

    const boxShadow = isActive
      ? (buttonStyle.activeBoxShadow || '')
      : (buttonStyle.boxShadow || '');

    // Determine background, color, and border based on active and hover states
    let bg: string;
    let color: string;
    let border: string;

    if (isActive) {
      // Active state takes priority
      bg = activeBg;
      color = activeColor;
      border = activeBorder;
    } else if (isHovered && (hoverBg || hoverTextColor || hoverBorder)) {
      // Hover state (only if not active and hover styles are defined)
      bg = hoverBg || (buttonStyle.color || baseBg);
      color = hoverTextColor || baseColor;
      border = hoverBorder;
    } else {
      // Default state
      bg = baseBg || buttonStyle.color || 'transparent';
      color = baseColor;
      border = baseBorder;
    }

    return [
      `padding: ${basePadding}`,
      `font-size: ${baseFontSize}`,
      buttonStyle.fontWeight ? `font-weight: ${buttonStyle.fontWeight}` : '',
      buttonStyle.letterSpacing ? `letter-spacing: ${buttonStyle.letterSpacing}` : '',
      buttonStyle.textTransform ? `text-transform: ${buttonStyle.textTransform}` : '',
      `border-radius: ${baseBorderRadius}`,
      `border: ${border}`,
      this.getBackgroundRule(bg),
      `color: ${color}`,
      buttonStyle.borderImage ? `border-image: ${buttonStyle.borderImage}` : '',
      'cursor: pointer',
      `transition: ${buttonStyle.transition}`,
      widthRules,
      boxShadow ? `box-shadow: ${boxShadow}` : '',
      buttonStyle.backdropFilter ? `backdrop-filter: ${buttonStyle.backdropFilter}` : '',
      buttonStyle.filter ? `filter: ${buttonStyle.filter}` : ''
    ].filter(Boolean).join('; ');
  }

  /**
   * Get icon style object
   */
  private getIconStyle(buttonGroupConfig: ViewSwitcherPluginConfig['buttonGroup']): any {
    const buttonStyle = buttonGroupConfig?.buttonStyle || {};
    const style: any = {
      marginRight: '4px'
    };

    if (buttonStyle.iconSize) {
      const iconSize = typeof buttonStyle.iconSize === 'number' 
        ? `${buttonStyle.iconSize}px` 
        : buttonStyle.iconSize;
      style.fontSize = iconSize;
    }

    if (buttonStyle.iconColor) {
      style.color = buttonStyle.iconColor;
    }

    return style;
  }

  /**
   * Convert camelCase to kebab-case (same as button-group-plugin)
   */
  private camelToKebab(str: string): string {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
  }

  private getBackgroundRule(value: string): string {
    if (!value) return '';
    const property = value.includes('gradient') ? 'background' : 'background-color';
    return `${property}: ${value}`;
  }

  /**
   * Render the view container
   * The view container should account for button group position and size
   */
  private async renderViewContainer(parentContainer: HTMLElement): Promise<void> {
    const currentConfig = this.getConfig() as ViewSwitcherPluginConfig;
    const buttonGroupConfig = currentConfig.buttonGroup || DEFAULT_VIEW_SWITCHER_CONFIG.buttonGroup;
    const buttonPosition = buttonGroupConfig?.position || 'top';
    
    const viewContainer = document.createElement('div');
    viewContainer.className = 'view-switcher-view-container';
    
    // Determine sizing based on button group position
    if (buttonPosition === 'top' || buttonPosition === 'bottom') {
      // Button group is above/below, view container should take remaining height
      viewContainer.style.cssText = `
        flex: 1 1 0%;
        width: 100%;
        min-height: 0;
        min-width: 0;
        height: 100%;
        max-height: 100%;
        position: relative;
        overflow: hidden;
        box-sizing: border-box;
        z-index: 1;
      `;
    } else if (buttonPosition === 'left' || buttonPosition === 'right') {
      // Button group is left/right, view container should take remaining width
      viewContainer.style.cssText = `
        flex: 1 1 0%;
        height: 100%;
        width: 100%;
        min-width: 0;
        min-height: 0;
        max-width: 100%;
        position: relative;
        overflow: hidden;
        box-sizing: border-box;
        z-index: 1;
      `;
    } else {
      // Absolute positioning - button group doesn't affect layout
      viewContainer.style.cssText = `
        flex: 1 1 0%;
        width: 100%;
        height: 100%;
        min-height: 0;
        min-width: 0;
        position: relative;
        overflow: hidden;
        box-sizing: border-box;
        z-index: 1;
      `;
    }

    parentContainer.appendChild(viewContainer);
    this.viewContainer = viewContainer;
  }

  /**
   * Render all views (initially hidden)
   */
  private async renderAllViews(): Promise<void> {
    const currentConfig = this.getConfig() as ViewSwitcherPluginConfig;
    const views = currentConfig.views || [];
    const layout = (currentConfig.layout || DEFAULT_VIEW_SWITCHER_CONFIG.layout) as ViewSwitcherLayoutConfig;
    const animation = currentConfig.animation || DEFAULT_VIEW_SWITCHER_CONFIG.animation;

    if (!this.viewContainer) {
      throw new Error('View container not initialized');
    }

    for (const view of views) {
      // Create view container
      const viewContentContainer = document.createElement('div');
      viewContentContainer.className = 'view-switcher-view-content';
      viewContentContainer.setAttribute('data-view-id', view.id);
      viewContentContainer.style.cssText = `
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        min-height: 0;
        min-width: 0;
        max-height: 100%;
        max-width: 100%;
        display: ${this.activeViewId === view.id ? 'flex' : 'none'};
        flex-direction: column;
        box-sizing: border-box;
        overflow: hidden;
        ${animation ? getAnimationStyles(animation.type, animation.duration, animation.easing) : ''}
      `;

      // Apply layout styles to view content container
      const layoutStyles = getLayoutStyles(layout);
      const layoutContainer = document.createElement('div');
      layoutContainer.className = 'view-switcher-layout-container';
      layoutContainer.style.cssText = `
        ${layoutStyles}
        width: 100%;
        height: 100%;
        min-height: 0;
        min-width: 0;
        max-height: 100%;
        max-width: 100%;
        box-sizing: border-box;
        overflow: hidden;
        position: relative;
      `;
      viewContentContainer.appendChild(layoutContainer);

      // Render child plugins for this view
      if (view.plugins && view.plugins.length > 0) {
        await this.renderChildPlugins(layoutContainer, view.id, view.plugins);
      }

      this.viewContainer.appendChild(viewContentContainer);
      this.viewContainers.set(view.id, viewContentContainer);
    }
  }

  /**
   * Render child plugins for a view
   */
  private async renderChildPlugins(
    container: HTMLElement,
    viewId: string,
    childConfigs: ChildPluginConfig[]
  ): Promise<void> {
    const currentConfig = this.getConfig() as ViewSwitcherPluginConfig;
    const layout = (currentConfig.layout || DEFAULT_VIEW_SWITCHER_CONFIG.layout) as ViewSwitcherLayoutConfig;

    // Import RenderEngine
    const { renderEngine } = await import('@/core/render-engine');

    for (const childConfig of childConfigs) {
      // Declare variables that need to be accessible in catch block
      let compositePluginId = '';
      let finalConfig: any = null;
      let childData: any = null;
      
      try {
        // Create container for child plugin
        const childContainer = document.createElement('div');
        childContainer.className = 'view-switcher-child-plugin-container';

        // Apply positioning styles based on layout type
        let positioningStyles = '';
        let sizingStyles = '';

        if (layout.type === 'absolute') {
          // Absolute positioning
          const absPos = childConfig.absolute || {};
          positioningStyles = `
            position: absolute;
            ${absPos.top !== undefined ? `top: ${typeof absPos.top === 'number' ? absPos.top + 'px' : absPos.top};` : ''}
            ${absPos.left !== undefined ? `left: ${typeof absPos.left === 'number' ? absPos.left + 'px' : absPos.left};` : ''}
            ${absPos.right !== undefined ? `right: ${typeof absPos.right === 'number' ? absPos.right + 'px' : absPos.right};` : ''}
            ${absPos.bottom !== undefined ? `bottom: ${typeof absPos.bottom === 'number' ? absPos.bottom + 'px' : absPos.bottom};` : ''}
            ${absPos.width !== undefined ? `width: ${typeof absPos.width === 'number' ? absPos.width + 'px' : absPos.width};` : ''}
            ${absPos.height !== undefined ? `height: ${typeof absPos.height === 'number' ? absPos.height + 'px' : absPos.height};` : ''}
            ${absPos.zIndex !== undefined ? `z-index: ${absPos.zIndex};` : ''}
          `;
        } else if (layout.type === 'grid') {
          // Grid positioning
          let gridStyles = '';
          if (childConfig.gridColumn && childConfig.gridRow) {
            gridStyles = `
              grid-column: ${childConfig.gridColumn.start} / ${childConfig.gridColumn.end};
              grid-row: ${childConfig.gridRow.start} / ${childConfig.gridRow.end};
            `;
          }
          positioningStyles = gridStyles;
          sizingStyles = `
            width: 100%;
            height: 100%;
          `;
        } else {
          // Flex layout
          const flexConfig = childConfig.flex || {};
          const flexDirection = layout.direction || 'column';
          if (flexDirection === 'column') {
            sizingStyles = `
              ${flexConfig.flex || 'flex: 1 1 0%;'};
              width: 100%;
              min-height: 200px;
              height: 100%;
              max-height: 100%;
              ${flexConfig.order ? `order: ${flexConfig.order};` : ''}
              ${flexConfig.alignSelf ? `align-self: ${flexConfig.alignSelf};` : ''}
            `;
          } else {
            sizingStyles = `
              ${flexConfig.flex || 'flex: 1 1 0%;'};
              height: 100%;
              min-width: 0;
              min-height: 200px;
              max-width: 100%;
              ${flexConfig.order ? `order: ${flexConfig.order};` : ''}
              ${flexConfig.alignSelf ? `align-self: ${flexConfig.alignSelf};` : ''}
            `;
          }
        }

        childContainer.style.cssText = `
          border-radius: 4px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          position: ${layout.type === 'absolute' ? 'absolute' : 'relative'};
          ${positioningStyles}
          ${sizingStyles}
          min-width: ${layout.type === 'grid' ? '100px' : '0'};
          min-height: ${layout.type === 'grid' ? '100px' : '200px'};
          width: ${layout.type === 'absolute' ? 'auto' : '100%'};
          height: ${layout.type === 'absolute' ? 'auto' : '100%'};
        `;

        // Generate unique instance ID
        const uniqueInstanceId = childConfig.id || `${this.metadata.id}-view-${viewId}-child-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const pluginType = childConfig.pluginId;

        if (!pluginType) {
          throw new Error(`Child plugin config missing pluginId for child: ${childConfig.id || 'unknown'}`);
        }

        // Create composite plugin ID (similar to panel-plugin format)
        // Format: pluginType-view-switcher-viewId-uniqueId
        // This matches the pattern that render engine expects for composite IDs
        compositePluginId = `${pluginType}-view-switcher-${viewId}-${uniqueInstanceId}`;

        // Handle data source if configured
        let dataSourceConfig = childConfig.dataSource || null;

        if (childConfig.dataSource) {
          try {
            const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');

            dataSourceConfig = childConfig.dataSource;
            if (typeof childConfig.dataSource === 'string') {
              const dashboardStore = await import('@/stores/dashboard');
              const dashboard = dashboardStore.useDashboardStore().currentDashboard;
              if (dashboard && (dashboard as any).dataSources) {
                const dataSources = (dashboard as any).dataSources;
                if (dataSources[childConfig.dataSource]) {
                  dataSourceConfig = dataSources[childConfig.dataSource];
                } else {
                  console.warn(`[${this.metadata.id}] Data source ${childConfig.dataSource} not found`);
                  continue;
                }
              } else {
                console.warn(`[${this.metadata.id}] Dashboard dataSources not available`);
                continue;
              }
            }

            const unifiedData = await dataSourceManager.fetchData(dataSourceConfig);
            if (!unifiedData) {
              console.warn(`[${this.metadata.id}] No data returned from data source`);
              childData = undefined;
            } else {
              if (childConfig.pluginId === 'echarts') {
                childData = unifiedData;
              } else {
                childData = this.extractDataFromUnifiedDataSet(unifiedData, childConfig);
              }
            }
          } catch (error) {
            console.error(`[${this.metadata.id}] Failed to fetch data:`, error);
          }
        } else {
          // No dataSource - check if data is in config (for static data)
          if (childConfig.config && childConfig.config.data !== undefined) {
            childData = childConfig.config.data;
          }
        }

        // Build final config
        finalConfig = {
          ...childConfig.config,
          dataSource: dataSourceConfig
        };

        // For table plugins, ensure data is properly handled
        if (childConfig.pluginId === 'table') {
          // If we have childData from dataSource, use it
          if (childData) {
            // If childData is an object with data and columns, use it directly
            if (typeof childData === 'object' && 'data' in childData && Array.isArray(childData.data)) {
              finalConfig.data = childData.data;
              finalConfig.columns = childData.columns || finalConfig.columns;
            } else if (Array.isArray(childData)) {
              finalConfig.data = childData;
            }
          } else if (!childData && finalConfig.data) {
            // No childData but config has data - use config.data (static data)
            // Don't modify childData, let the plugin use config.data
            // This is the case for static data in config
          } else if (!finalConfig.data) {
            // No data at all - ensure data property exists (empty array)
            finalConfig.data = [];
          }
        }


        // For table plugins, ensure data is properly formatted
        let dataToPass = childData;
        if (childConfig.pluginId === 'table') {
          // If we have extracted data with {data, columns} format, pass it as-is
          if (typeof childData === 'object' && childData !== null && 'data' in childData && Array.isArray(childData.data)) {
            dataToPass = childData;
          } else if (!Array.isArray(childData) && childData !== undefined && childData !== null) {
            // If data is not an array and not null/undefined, ensure it's at least an empty array
            dataToPass = [];
          } else if (childData === undefined || childData === null) {
            // If no data, pass undefined (plugin will use config.data)
            dataToPass = undefined;
          }
        }

        // Render child plugin
        const renderResult = await renderEngine.render(
          compositePluginId,
          childContainer,
          dataToPass !== undefined ? dataToPass : undefined,
          {
          config: finalConfig
          }
        );

        if (!renderResult.success) {
          throw new Error(renderResult.error || 'Failed to render child plugin');
        }

        // Store child plugin instance
        const childInstance: ChildPluginInstance = {
          pluginId: compositePluginId,
          instanceId: uniqueInstanceId,
          basePluginType: pluginType,
          instance: renderResult.instance,
          config: childConfig,
          container: childContainer,
          viewId: viewId,
          visible: true
        };
        this.childPlugins.push(childInstance);

        container.appendChild(childContainer);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`[${this.metadata.id}] Failed to render child plugin ${childConfig.id}:`, error);
        console.error(`[${this.metadata.id}] Error details:`, {
          pluginId: childConfig.pluginId,
          compositePluginId,
          error: errorMessage,
          config: finalConfig,
          hasData: !!childData
        });

        // Create error placeholder
        const errorDiv = document.createElement('div');
        errorDiv.className = 'view-switcher-child-error';
        errorDiv.style.cssText = `
          width: 100%;
          height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          background: #ffebee;
          color: #c62828;
          border: 1px solid #ffcdd2;
          border-radius: 4px;
          padding: 16px;
          font-size: 14px;
        `;
        errorDiv.innerHTML = `
          <strong>Error loading plugin: ${childConfig.pluginId}</strong><br/>
          <small style="margin-top: 8px; color: #d32f2f;">${errorMessage}</small>
        `;
        container.appendChild(errorDiv);
      }
    }
  }

  /**
   * Switch to a different view
   */
  private switchView(viewId: string): void {
    const currentConfig = this.getConfig() as ViewSwitcherPluginConfig;
    
    // Validate view exists
    const view = currentConfig.views?.find(v => v.id === viewId);
    if (!view) {
      console.warn(`[${this.metadata.id}] View not found: ${viewId}`);
      return;
    }

    // Update active view
    const previousViewId = this.activeViewId;
    this.activeViewId = viewId;

    // Re-render button group Vue app to update active states
    if (this.buttonGroupContainer && this.buttonGroupVueApp) {
      // Just recreate the Vue app with updated active state
      const currentConfig = (this.currentConfig || {}) as ViewSwitcherPluginConfig;
      const buttonGroupConfig = currentConfig.buttonGroup || DEFAULT_VIEW_SWITCHER_CONFIG.buttonGroup;
      const views = (currentConfig.views || []).filter(v => v.visible !== false);
      
      // Capture 'this' context
      const self = this;
      
      // Unmount existing app
      this.buttonGroupVueApp.unmount();
      
      // Track hover state for each view using reactive refs
      const hoverStates = new Map<string, ReturnType<typeof ref<boolean>>>();
      views.forEach(view => {
        hoverStates.set(view.id, ref(false));
      });

      // Create new Vue app with updated active state
      this.buttonGroupVueApp = createApp({
        setup() {
          return {
            hoverStates,
            views,
            buttonGroupConfig,
            self
          };
        },
        render() {
          return h('div', {
            style: self.getButtonGroupContainerStyle(buttonGroupConfig as ViewSwitcherButtonGroupConfig)
          }, [
            views.map(view => {
              const hoverState = hoverStates.get(view.id);
              const isHovered = hoverState?.value || false;
              const isActive = self.activeViewId === view.id;
              
              return h('button', {
                key: view.id,
                disabled: view.disabled === true,
                onClick: (e: Event) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!view.disabled) {
                    self.switchView(view.id);
                  }
                },
                onMouseenter: () => {
                  if (!view.disabled && !isActive && hoverState) {
                    hoverState.value = true;
                  }
                },
                onMouseleave: () => {
                  if (hoverState) {
                    hoverState.value = false;
                  }
                },
                onMousedown: (e: Event) => {
                  e.stopPropagation();
                },
                onMouseup: (e: Event) => {
                  e.stopPropagation();
                },
                style: self.getButtonStyleString(view, buttonGroupConfig as ViewSwitcherButtonGroupConfig, isActive, isHovered) + '; cursor: pointer; pointer-events: auto; position: relative; z-index: 1; user-select: none;',
                class: 'view-switcher-button'
              }, [
                view.icon ? h('span', { 
                  class: 'view-switcher-icon', 
                  style: self.getIconStyle(buttonGroupConfig as ViewSwitcherButtonGroupConfig)
                }, view.icon) : null,
                view.label
              ]);
            })
          ]);
        }
      });
      
      // Mount the new app
      this.buttonGroupVueApp.mount(this.buttonGroupContainer);
    }

    // Show/hide view containers
    this.viewContainers.forEach((container, id) => {
      if (id === viewId) {
        container.style.display = 'flex';
      } else {
        container.style.display = 'none';
      }
    });

    // Resize child plugins in the active view
    const activeViewChildren = this.childPlugins.filter(c => c.viewId === viewId);
    activeViewChildren.forEach(child => {
      if (child.instance && typeof child.instance.resize === 'function') {
        try {
          child.instance.resize();
        } catch (error) {
          console.warn(`[${this.metadata.id}] Error resizing child plugin:`, error);
        }
      }
    });

    // Emit view change event
    if (currentConfig.events?.onViewChange) {
      this.broadcastToPlugins(currentConfig.events.onViewChange, {
        previousViewId,
        currentViewId: viewId,
        view: view
      }, { scope: 'dashboard' });
    }

  }

  /**
   * Extract data from UnifiedDataSet for plugins that don't use it directly
   * Same logic as panel-plugin for consistency
   */
  private extractDataFromUnifiedDataSet(unifiedData: any, childConfig: ChildPluginConfig): any {
    if (!unifiedData || !unifiedData.data) {
      console.warn(`[${this.metadata.id}] No data in UnifiedDataSet for child ${childConfig.id}`);
      return null;
    }

    // For table plugins, extract data array and create columns
    if (childConfig.pluginId === 'table') {
      // Get the original data from the first data point's value
      const originalData = unifiedData.data[0]?.value || {};

      // Check if this is already an array of objects (new format)
      if (Array.isArray(originalData)) {
        // Data is already in the correct format for tables
        const dataArray = originalData;

        // Create columns from the first object's keys
        const columns = dataArray.length > 0 ? Object.keys(dataArray[0]).map(key => ({
          key: key,
          title: key,
          type: typeof dataArray[0][key] === 'number' ? 'number' : 'string'
        })) : [];

        return {
          data: dataArray,
          columns: columns
        };
      }

      // Legacy format: Convert object data to array format for table
      if (typeof originalData === 'object' && !Array.isArray(originalData)) {
        // Check if there's a data property first
        if (originalData.data && Array.isArray(originalData.data)) {
          return {
            data: originalData.data,
            columns: originalData.columns || []
          };
        }

        // Convert object data to array format
        const dataArray: any[] = [];
        const keys = Object.keys(originalData);
        
        if (keys.length > 0) {
          // Find the array with the most elements to determine row count
          const arrayKeys = keys.filter(key => Array.isArray(originalData[key]));
          if (arrayKeys.length > 0) {
            const maxLength = Math.max(...arrayKeys.map(key => originalData[key].length));
            
            for (let i = 0; i < maxLength; i++) {
              const row: any = {};
              keys.forEach(key => {
                if (Array.isArray(originalData[key])) {
                  row[key] = originalData[key][i] || '';
                } else {
                  row[key] = originalData[key];
                }
              });
              dataArray.push(row);
            }
          } else {
            // Single row with all values
            dataArray.push(originalData);
          }
        }

        // Create columns from the keys
        const columns = keys.map(key => ({
          key: key,
          title: key,
          type: Array.isArray(originalData[key]) ? 'array' : 'string'
        }));

        return {
          data: dataArray,
          columns: columns
        };
      }
    }

    // For card plugins, extract the value object from the first data point
    if (childConfig.pluginId === 'card') {
      const dataPoint = unifiedData.data[0];
      if (dataPoint && dataPoint.value) {
        // Get the value object
        let extractedData = dataPoint.value;
        
        // Handle nested unified data structure (HttpApiPlugin response wrapper)
        if (extractedData && typeof extractedData === 'object' && 'data' in extractedData && 'metadata' in extractedData) {
          // This is HttpApiPlugin's response structure, extract from the data field
          if (extractedData.data && typeof extractedData.data === 'object') {
            extractedData = extractedData.data;
          }
        }
        
        return extractedData;
      }
      return null;
    }

    // For echarts plugins, return unified data as-is (they handle it directly)
    if (childConfig.pluginId === 'echarts') {
      return unifiedData;
    }

    // For other plugins, return the data as-is
    if (unifiedData.data && Array.isArray(unifiedData.data)) {
      return unifiedData.data[0]?.value || unifiedData.data;
    }
    return unifiedData;
  }

  /**
   * Update the plugin with new data or configuration
   */
  async update(data: any, config?: ViewSwitcherPluginConfig): Promise<void> {
    const container = this.getContainer();
    if (!container) return;

    // Only update config if explicitly provided - preserve existing styling during data-only refreshes (simplified approach)
    if (!this.shouldPreserveConfig(config)) {
      // Merge config with data source defaults (simplified approach)
      const mergedConfig = this.mergeConfig(config);
      this.currentConfig = { ...(this.currentConfig || {}), ...mergedConfig };

      // Re-render if configuration changed significantly
      if (config && (config.views || config.buttonGroup || config.layout)) {
        const container = this.getContainer();
        if (container) {
          await this.render(container, data, config);
        }
      }
    } else {
      // Update child plugins if data changed (no config update)
      if (data) {
        // Update logic for data changes
      }
    }

  }

  /**
   * Handle plugin resize
   */
  resize(): void {
    const container = this.getContainer();
    if (!container) return;

    try {
      // Resize all visible child plugins
      const activeViewChildren = this.childPlugins.filter(c => 
        c.viewId === this.activeViewId && c.visible
      );
      
      activeViewChildren.forEach(child => {
        if (child.instance && typeof child.instance.resize === 'function') {
          try {
            child.instance.resize();
          } catch (error) {
            console.warn(`[${this.metadata.id}] Error resizing child plugin:`, error);
          }
        }
      });

    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to resize plugin:`, error);
    }
  }

  /**
   * Set the plugin theme
   */
  setTheme(theme: string | object): void {
    try {
      this.theme = theme;
      
      // Update child plugins with new theme
      this.childPlugins.forEach(child => {
        if (child.instance && typeof child.instance.setTheme === 'function') {
          try {
            child.instance.setTheme(theme);
          } catch (error) {
            console.warn(`[${this.metadata.id}] Error setting theme for child plugin:`, error);
          }
        }
      });

    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to set theme:`, error);
    }
  }

  /**
   * Destroy the plugin and clean up resources
   */
  async destroy(): Promise<void> {
    try {
      // Destroy button group Vue app
      this.destroyButtonGroupVueApp();

      // Destroy all child plugins
      const { renderEngine } = await import('@/core/render-engine');
      
      for (const child of this.childPlugins) {
        try {
          await renderEngine.destroy(child.pluginId);
        } catch (error) {
          console.warn(`[${this.metadata.id}] Error destroying child plugin:`, error);
        }
      }

      this.childPlugins = [];
      this.viewContainers.clear();
      this.buttonGroupContainer = null;
      this.contentWrapper = null;
      this.viewContainer = null;
      this.activeViewId = null;

      const container = this.getContainer();
      if (container) {
        container.innerHTML = '';
      }

    } catch (error) {
      console.error(`[${this.metadata.id}] Failed to destroy plugin:`, error);
    }
  }

  /**
   * Get the plugin's default configuration
   */
  getDefaultConfig(): ViewSwitcherPluginConfig {
    return getDefaultViewSwitcherConfig();
  }

  /**
   * Validate the plugin configuration
   */
  validateConfig(config: any): boolean {
    const validation = validateViewSwitcherConfig(config);
    return validation.isValid;
  }
}

