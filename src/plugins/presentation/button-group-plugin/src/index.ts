import { createApp, h, Fragment, reactive } from 'vue';
import { BasePresentationPlugin } from '../../BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';
import { validateButtonGroupConfig } from './schemas';
import { getDefaultButtonGroupConfig } from './config/defaults';
import type { ButtonGroupConfig, ButtonConfig, ButtonStyle } from './types';
import { normalizeButtonGroupConfig } from './utils';

import { themeRegistry } from '@/utils/theme-registry';
import getButtonGroupThemeContribution from '../theme-contribution';

themeRegistry.registerThemeContributor(PLUGIN_METADATA.id, getButtonGroupThemeContribution);

type ResolvedButtonStyle = ButtonStyle & {
  padding: string;
  fontSize: string;
  borderRadius: string;
  border: string;
  background: string;
  backgroundColor: string;
  color: string;
  textColor: string;
  transition: string;
};

const DEFAULT_BUTTON_STYLE: ResolvedButtonStyle = {
  padding: '8px 16px',
  fontSize: '14px',
  fontWeight: '600',
  letterSpacing: '0px',
  borderRadius: '4px',
  border: '1px solid #e0e0e0',
  borderImage: 'none',
  background: 'transparent',
  backgroundColor: 'transparent',
  textColor: '#333',
  color: 'transparent',
  transition: 'all 0.2s',
  backdropFilter: 'none',
  filter: 'none'
};

export default class ButtonGroupPlugin extends BasePresentationPlugin {
  readonly metadata = PLUGIN_METADATA;

  private config: ButtonGroupConfig = getDefaultButtonGroupConfig();
  protected container: HTMLElement | undefined = undefined;
  private vueApp: any = null;
  private activeButtonId: string = '';
  // isInitialized is a method in base class, don't declare as property
  private containerDiv: HTMLElement | null = null;
  private reactiveState: { config: ButtonGroupConfig; activeButtonId: string } | null = null;

  constructor() {
    super();
  }

  async initialize(config?: any): Promise<void> {
    const normalizedConfig = normalizeButtonGroupConfig(config);
    this.config = getDefaultButtonGroupConfig(normalizedConfig);
    
    // Validate configuration
    const validation = validateButtonGroupConfig(this.config);
    
    if (!validation.isValid) {
      console.error(`[ButtonGroupPlugin] Invalid configuration: ${validation.errors?.join(', ')}`);
      throw new Error(`Invalid button group configuration: ${validation.errors?.join(', ')}`);
    }
    
    this.markInitialized();
  }

  async render(container: HTMLElement, _data: any, config?: any): Promise<void> {
    if (!(container instanceof HTMLElement)) {
      throw new Error(`Container must be an HTMLElement, got: ${typeof container}`);
    }
    
    // Setup container with custom styles (simplified approach)
    this.setupContainer(container, {
      minHeight: '50px',
      minWidth: '200px'
    });
    this.container = container;
    
    // Merge config with data source defaults (simplified approach)
    const normalizedConfig = normalizeButtonGroupConfig(config);
    const mergedConfig = this.mergeConfig(normalizedConfig);
    this.setConfig({ ...this.getConfig(), ...mergedConfig });
    
    // Update config if provided
    if (config) {
      this.config = { ...this.config, ...mergedConfig };
    }

    try {
      // Create Vue app for rendering
      this.createVueApp();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  async update(_data: any, config?: any): Promise<void> {
    // CRITICAL: update() should NEVER call render() or destroy/create Vue app
    // It should only update existing mounted component's reactive state
    if (!this.vueApp || !this.reactiveState || !this.container || !this.containerDiv) {
      console.warn(`[${this.metadata.id}] update() called but component is not mounted. This should not happen.`);
      return;
    }
    
    const normalizedConfig = config ? normalizeButtonGroupConfig(config) : config;
    // Only update config if explicitly provided - preserve existing styling during data-only refreshes (simplified approach)
    if (!this.shouldPreserveConfig(normalizedConfig)) {
      // Merge config with data source defaults (simplified approach)
      const mergedConfig = this.mergeConfig(normalizedConfig);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
      
      // Merge config
      this.config = { ...this.config, ...mergedConfig };
      
      // Update reactive state - Vue will reactively update the component
      // Deep merge to preserve existing styling properties
      this.reactiveState.config = {
        ...this.reactiveState.config, // Preserve existing config (including styles)
        ...this.config // Update with new config values
      };
      
      // Update container style if layout/alignment changed
      if ((normalizedConfig as any).layout || (normalizedConfig as any).alignment || (normalizedConfig as any).containerStyle || (normalizedConfig as any).styles) {
        this.containerDiv.style.cssText = this.getContainerStyle();
      }
    }
    // If no config provided, reactiveState.config remains unchanged (styling preserved)
  }

  resize(): void {
    // Buttons are responsive by default
  }

  setTheme(theme: string | object): void {
    this.theme = theme;
  }

  async destroy(): Promise<void> {
    this.destroyVueApp();
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  private createVueApp(): void {
    if (!this.container) return;

    // Destroy existing app if any
    this.destroyVueApp();

    // Create reactive state for Vue reactivity
    this.reactiveState = reactive({
      config: { ...this.config },
      activeButtonId: this.activeButtonId
    });

    // Create container div
    // Remove previous container div if present
    if (this.containerDiv && this.container.contains(this.containerDiv)) {
      this.container.removeChild(this.containerDiv);
    }

    const containerDiv = document.createElement('div');
    containerDiv.style.cssText = this.getContainerStyle();
    this.container.appendChild(containerDiv);
    this.containerDiv = containerDiv;

    // Store reactive state in closure for proper Vue tracking
    const reactiveState = this.reactiveState;

    // Create Vue app - render buttons directly without extra wrapper div
    // The containerDiv already has the containerStyle, so we don't need another wrapper
    // Use reactive state so updates don't require remounting
    this.vueApp = createApp({
      setup: () => {
        // Access reactive state in setup to ensure Vue tracks it properly
        return () => {
          // Get visible buttons from reactive config - Vue will track this access
          const visibleButtons = reactiveState.config.buttons.filter(btn => btn.visible !== false);
          const activeButtonId = reactiveState.activeButtonId;
          
          return h(Fragment, {}, visibleButtons.map(button => 
            h('button', {
              key: button.id,
              disabled: button.disabled,
              onClick: () => this.handleButtonClick(button),
              style: this.getButtonStyleString(button, activeButtonId === button.id),
              class: 'navigation-button'
            }, [
              button.icon ? h('span', { class: 'nav-icon', style: this.getIconStyle(button) }, button.icon) : null,
              button.label
            ])
          ));
        };
      }
    });

    // Mount the app
    this.vueApp.mount(containerDiv);
  }

  private destroyVueApp(): void {
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }
    this.reactiveState = null;
    if (this.container && this.containerDiv && this.container.contains(this.containerDiv)) {
      this.container.removeChild(this.containerDiv);
    }
    this.containerDiv = null;
  }

  /**
   * Map alignment values to CSS flexbox values
   */
  private mapAlignmentValue(value: string | undefined, defaultVal: string): string {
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
  }

  private getContainerStyle(): string {
    // Use reactive state if available, otherwise fall back to config
    const config = this.reactiveState?.config || this.config;
    const flexDirection = config.layout?.direction || 'row';
    const isColumn = flexDirection === 'column' || flexDirection === 'column-reverse';
    
    // For column layout: justifyContent controls vertical alignment, alignItems controls horizontal alignment
    // For row layout: justifyContent controls horizontal alignment, alignItems controls vertical alignment
    const horizontalAlign = this.mapAlignmentValue(config.alignment?.horizontal, 'flex-start');
    const verticalAlign = this.mapAlignmentValue(config.alignment?.vertical, 'center');
    
    const style: any = {
      display: 'flex',
      flexDirection: flexDirection,
      gap: config.layout?.gap || '8px',
      flexWrap: config.layout?.wrap ? 'wrap' : 'nowrap',
      // Map alignment correctly based on layout direction
      justifyContent: isColumn ? verticalAlign : horizontalAlign,
      alignItems: isColumn ? horizontalAlign : verticalAlign,
      width: '100%',
      height: '100%',
      boxSizing: 'border-box',
      ...config.containerStyle
    };

    return Object.entries(style)
      .map(([key, value]) => `${this.camelToKebab(key)}: ${value}`)
      .join('; ');
  }

  private getButtonStyleString(button: ButtonConfig, isActive: boolean): string {
    const baseConfig = this.getConfig() as ButtonGroupConfig;
    const globalButtonStyle = baseConfig?.buttonStyle || {};
    const resolvedStyle: ResolvedButtonStyle = {
      ...DEFAULT_BUTTON_STYLE,
      ...(globalButtonStyle as ButtonStyle),
      ...(button.buttonStyle || {})
    };
    const basePadding = resolvedStyle.padding;
    const baseFontSize = resolvedStyle.fontSize;
    const baseBorderRadius = resolvedStyle.borderRadius;
    const baseBorder = resolvedStyle.border
      ? resolvedStyle.border
      : resolvedStyle.borderColor
        ? `1px solid ${resolvedStyle.borderColor}`
        : DEFAULT_BUTTON_STYLE.border;
    const baseBg = resolvedStyle.background ?? resolvedStyle.backgroundColor ?? '';
    const baseColor = resolvedStyle.textColor;
    const activeBg = resolvedStyle.activeColor || baseBg;
    const activeColor = resolvedStyle.activeTextColor || '#ffffff';
    const activeBorder = resolvedStyle.activeBorderColor
      ? `1px solid ${resolvedStyle.activeBorderColor}`
      : baseBorder;

    const flexDirection = this.config.layout?.direction || 'row';
    const isColumn = flexDirection === 'column' || flexDirection === 'column-reverse';

    const widthRules = isColumn
      ? 'width: 100%; min-width: auto; max-width: 100%; white-space: normal; word-wrap: break-word; overflow-wrap: break-word;'
      : '';

    const boxShadow = isActive
      ? (resolvedStyle.activeBoxShadow || '')
      : (resolvedStyle.boxShadow || '');

    const defaultStateBg = baseBg || resolvedStyle.color || 'transparent';
    const bg = isActive ? activeBg : defaultStateBg;
    const color = isActive ? activeColor : baseColor;
    const border = isActive ? activeBorder : baseBorder;
    const transition = resolvedStyle.transition;

    const styleRules = [
      `padding: ${basePadding}`,
      `font-size: ${baseFontSize}`,
      resolvedStyle.fontWeight ? `font-weight: ${resolvedStyle.fontWeight}` : '',
      resolvedStyle.letterSpacing ? `letter-spacing: ${resolvedStyle.letterSpacing}` : '',
      resolvedStyle.textTransform ? `text-transform: ${resolvedStyle.textTransform}` : '',
      `border-radius: ${baseBorderRadius}`,
      `border: ${border}`,
      this.getBackgroundRule(bg),
      `color: ${color}`,
      resolvedStyle.borderImage ? `border-image: ${resolvedStyle.borderImage}` : '',
      'cursor: pointer',
      `transition: ${transition}`,
      widthRules,
      boxShadow ? `box-shadow: ${boxShadow}` : '',
      resolvedStyle.backdropFilter ? `backdrop-filter: ${resolvedStyle.backdropFilter}` : '',
      resolvedStyle.filter ? `filter: ${resolvedStyle.filter}` : ''
    ];

    return styleRules.filter(Boolean).join('; ');
  }

  // @ts-ignore - Method kept for potential future use
  private isActive(buttonId: string): boolean {
    if (!this.config.enableActiveState) return false;
    return this.activeButtonId === buttonId;
  }

  private getIconStyle(button: ButtonConfig): any {
    if (!button.buttonStyle?.iconColor) return { marginRight: '4px' };
    return {
      marginRight: '4px',
      fontSize: button.buttonStyle.iconSize || '16px',
      color: button.buttonStyle.iconColor
    };
  }

  private handleButtonClick(button: ButtonConfig): void {
    if (button.disabled) return;
    
    // Update active state if enabled - use reactive state to update without remounting
    if (this.config.enableActiveState && this.reactiveState) {
      this.activeButtonId = button.id;
      this.reactiveState.activeButtonId = button.id;
    }
    
    // Emit interaction event
    this.handleInteraction('button-click', button.id, { button });

    const effectiveAction = (button as any).action || ((button as any).emitEvent || (button as any).eventName ? 'event' : (button as any).target ? 'navigate' : (button as any).customHandler ? 'custom' : 'callback');
    const effectiveEventName = (button as any).eventName || (button as any).emitEvent;
    
    // Handle different action types
    switch (effectiveAction) {
      case 'event':
        if (effectiveEventName) {
          this.broadcastToPlugins(effectiveEventName, {
            buttonId: button.id,
            label: button.label,
            timestamp: Date.now(),
            ...(button.eventData || {}) // Merge custom event data
          }, { scope: 'dashboard' });
        }
        break;
        
      case 'navigate':
        if (button.target) {
          this.broadcastToPlugins('navigate', {
            target: button.target,
            buttonId: button.id
          }, { scope: 'dashboard' });
        }
        break;
        
      case 'custom':
        if (button.customHandler) {
          this.broadcastToPlugins(button.customHandler, {
            buttonId: button.id,
            label: button.label
          }, { scope: 'dashboard' });
        }
        break;
        
      case 'callback':
        // Emit callback event
        this.broadcastToPlugins('callback', {
          buttonId: button.id,
          label: button.label
        }, { scope: 'dashboard' });
        break;
    }
  }

  private camelToKebab(str: string): string {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
  }

  private getBackgroundRule(value: string): string {
    if (!value) return '';
    const property = value.includes('gradient') ? 'background' : 'background-color';
    return `${property}: ${value}`;
  }
}

