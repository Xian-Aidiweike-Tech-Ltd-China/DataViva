import { BasePlugin } from '@/plugins/base/BasePlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';

/**
 * Template for creating a new theme plugin
 * 
 * 🎯 AS A NEW DEVELOPER: You only need to focus on YOUR THEME LOGIC!
 * 
 * Theme plugins provide styling, colors, fonts, and visual themes for the platform.
 * They typically:
 * - Define color palettes
 * - Provide font configurations
 * - Define style tokens
 * - Apply themes to the platform
 * 
 * Everything else is handled automatically:
 * - Event handling → this.emit(), this.broadcastToPlugins()
 * - Configuration management → this.setConfig(), this.getConfig()
 * - Lifecycle tracking → this.markRendered(), this.markLoading()
 * - Error handling → this.handleError()
 * 
 * Instructions:
 * 1. Replace 'MyThemePlugin' with your plugin class name
 * 2. Update the metadata object with your plugin information
 * 3. Add YOUR LOGIC in initialize() and applyTheme() methods
 * 4. That's it! Everything else is automatic.
 */

export default class MyThemePlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'my-theme-plugin',
    name: 'My Theme Plugin',
    version: '1.0.0',
    type: 'control' as PluginType, // Theme plugins typically use 'control' type
    description: 'A template theme plugin for the data visualization platform',
    author: 'Your Name',
    capabilities: ['apply-theme', 'provide-tokens', 'style-injection'],
    category: 'theme', // Must be 'theme' for theme plugins
    configSchema: {
      type: 'object',
      properties: {
        // Define your theme configuration schema
        name: {
          type: 'string',
          description: 'Theme name',
          default: 'My Theme'
        },
        colors: {
          type: 'object',
          description: 'Color palette'
        },
        fonts: {
          type: 'object',
          description: 'Font configuration'
        },
        tokens: {
          type: 'object',
          description: 'Design tokens'
        }
      }
    }
  };

  // Theme state
  private themeTokens: Record<string, any> = {};
  private applied: boolean = false;

  constructor() {
    super();
  }

  /**
   * Initialize the theme plugin with configuration
   * Called once when the theme is first loaded
   */
  async initialize(config?: any): Promise<void> {
    this.setConfig(config || {});
    
    // ============================================
    // 🎯 YOUR THEME INITIALIZATION LOGIC
    // ============================================
    // Load theme tokens, colors, fonts, etc.
    
    const themeConfig = this.getConfig();
    this.themeTokens = {
      colors: themeConfig.colors || {},
      fonts: themeConfig.fonts || {},
      spacing: themeConfig.spacing || {},
      // Add your theme tokens here
    };
    
    // Apply theme if auto-apply is enabled
    if (themeConfig.autoApply !== false) {
      await this.applyTheme();
    }
  }

  /**
   * Render the theme plugin (optional)
   * 
   * 🎯 OPTIONAL: Only implement if you need a UI
   * 
   * Most theme plugins don't need rendering - they just provide styles.
   * Only add this if you need a theme switcher UI or preview.
   */
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    // ✅ AUTOMATIC: Config merging
    if (config) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
    }

    this.markLoading();
    container.innerHTML = '';

    try {
      // ============================================
      // 🎯 YOUR UI LOGIC (if needed)
      // ============================================
      // Example: Theme preview or switcher UI
      const previewDiv = document.createElement('div');
      previewDiv.className = 'theme-preview';
      previewDiv.textContent = `Theme: ${this.getConfig().name || 'My Theme'}`;
      container.appendChild(previewDiv);
      
      // ============================================
      
      this.markRendered();
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Update the theme plugin
   */
  async update(data: any, config?: any): Promise<void> {
    if (config) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig({ ...this.getConfig(), ...mergedConfig });
      
      // Re-apply theme if config changed
      await this.applyTheme();
    }
  }

  /**
   * Apply the theme to the platform
   * 
   * 🎯 THIS IS WHERE YOUR THEME APPLICATION LOGIC GOES!
   */
  async applyTheme(): Promise<void> {
    try {
      // ============================================
      // 🎯 YOUR THEME APPLICATION LOGIC
      // ============================================
      
      // Example 1: Inject CSS variables
      const root = document.documentElement;
      const tokens = this.themeTokens;
      
      if (tokens.colors) {
        Object.entries(tokens.colors).forEach(([key, value]) => {
          root.style.setProperty(`--color-${key}`, value as string);
        });
      }
      
      // Example 2: Inject stylesheet
      // const styleId = 'my-theme-styles';
      // let styleElement = document.getElementById(styleId) as HTMLStyleElement;
      // if (!styleElement) {
      //   styleElement = document.createElement('style');
      //   styleElement.id = styleId;
      //   document.head.appendChild(styleElement);
      // }
      // styleElement.textContent = this.generateCSS();
      
      // Example 3: Emit theme change event
      this.emit('theme:applied', {
        themeId: this.metadata.id,
        tokens: this.themeTokens
      });
      
      // Broadcast to all plugins
      this.broadcastToPlugins('theme:changed', {
        theme: this.getConfig(),
        tokens: this.themeTokens
      }, { scope: 'dashboard' });
      
      this.applied = true;
      
      // ============================================
    } catch (error) {
      this.handleError(error as Error);
      throw error;
    }
  }

  /**
   * Get theme tokens
   */
  getThemeTokens(): Record<string, any> {
    return { ...this.themeTokens };
  }

  /**
   * Check if theme is applied
   */
  isApplied(): boolean {
    return this.applied;
  }

  /**
   * Remove theme (revert to default)
   */
  async removeTheme(): Promise<void> {
    try {
      // Remove injected styles
      const root = document.documentElement;
      const tokens = this.themeTokens;
      
      if (tokens.colors) {
        Object.keys(tokens.colors).forEach((key) => {
          root.style.removeProperty(`--color-${key}`);
        });
      }
      
      // Remove stylesheet if added
      // const styleElement = document.getElementById('my-theme-styles');
      // if (styleElement) {
      //   styleElement.remove();
      // }
      
      this.applied = false;
      
      // Emit theme removed event
      this.emit('theme:removed', { themeId: this.metadata.id });
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Destroy the theme plugin and clean up resources
   */
  async destroy(): Promise<void> {
    try {
      // Remove theme before destroying
      if (this.applied) {
        await this.removeTheme();
      }
      
      // ✅ AUTOMATIC: Container and lifecycle cleanup
      await super.destroy();
    } catch (error) {
      this.handleError(error as Error);
    }
  }

  /**
   * Get the plugin's default configuration
   */
  getDefaultConfig(): any {
    return {
      name: 'My Theme',
      colors: {
        primary: '#007bff',
        secondary: '#6c757d',
        background: '#ffffff',
        text: '#000000'
      },
      fonts: {
        family: 'Arial, sans-serif',
        size: '14px'
      }
    };
  }
}

