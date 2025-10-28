import { h } from 'vue';
import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
// import { NCard, NButton, NSpace, NInput, NSelect } from 'naive-ui';

// Panel configuration interfaces
export interface PanelPosition {
    x?: number;
    y?: number;
    w?: number;
    h?: number;
}

export interface PanelBackground {
  type?: 'solid' | 'gradient' | 'image' | 'pattern';
  color?: string;
  gradient?: {
    type?: 'linear' | 'radial';
    colors?: string[];
    angle?: number; // For linear gradients
    position?: string; // For radial gradients
  };
  image?: {
    url: string;
    position?: string;
    size?: 'cover' | 'contain' | 'auto';
    repeat?: 'no-repeat' | 'repeat' | 'repeat-x' | 'repeat-y';
    opacity?: number;
  };
  pattern?: {
    type: 'dots' | 'lines' | 'grid' | 'diagonal';
    color?: string;
    size?: number;
    opacity?: number;
  };
  opacity?: number; // Overall background opacity
}

export interface PanelLayout {
  type?: 'flex' | 'grid' | 'absolute';
  direction?: 'row' | 'column';
  gap?: number;
  justifyContent?: 'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems?: 'start' | 'end' | 'center' | 'stretch' | 'baseline';
  // Simplified grid system similar to page layout
  gridColumns?: number;
  gridRows?: number;
}

export interface ChildPluginConfig {
  id: string;
  pluginId: string;
  config?: any;
  dataSource?: any; // Add dataSource property
  position?: PanelPosition;
  // Simplified grid positioning similar to page layout
  gridColumn?: { start: number; end: number };
  gridRow?: { start: number; end: number };
}

export interface PanelConfig {
  title: string;
  showHeader: boolean;
  background?: PanelBackground;
  layout?: PanelLayout;
  children?: ChildPluginConfig[];
}

// Child plugin instance interface
interface ChildPluginInstance {
  plugin: any;
  config: ChildPluginConfig;
  container: HTMLElement;
}

// Vue component for panel rendering
const PanelComponent = {
  props: {
    config: {
      type: Object as () => PanelConfig,
      default: (): PanelConfig => ({
        title: 'My Panel',
        showHeader: true,
        background: {
          type: 'solid',
          color: '#ffffff',
          opacity: 1
        },
        children: []
      })
    }
  },
  setup(props: { config: PanelConfig }) {
    return () => h('div', {
      class: 'panel-container',
      style: {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }
    }, [
      props.config.showHeader ? h('div', {
        class: 'panel-header',
        style: {
          padding: '12px 16px',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f5f5f5'
        }
      }, props.config.title) : null,
      h('div', { 
        class: 'panel-content',
        style: {
          flex: 1,
          padding: '16px',
          overflow: 'auto'
        }
      }, 'Panel content will be rendered here')
    ]);
  }
};

/**
 * Panel Plugin - Container for organizing and managing child plugins
 * 
 * This plugin provides a flexible container system with comprehensive styling options.
 * All visual aspects of the panel can be customized through JSON configuration.
 * 
 * @example
 * ```json
 * {
 *   "title": "My Panel",
 *   "showHeader": true,
 *   "contentStyle": {
 *     "padding": "20px",
 *     "paddingTop": "24px",
 *     "paddingBottom": "12px",
 *     "background": "rgba(255, 255, 255, 0.05)",
 *     "borderRadius": "8px"
 *   },
 *   "layout": {
 *     "type": "grid",
 *     "gridColumns": 2,
 *     "gridRows": 2,
 *     "gap": 16
 *   },
 *   "children": [
 *     {
 *       "id": "chart1",
 *       "pluginId": "echarts",
 *       "gridColumn": { "start": 1, "end": 2 },
 *       "gridRow": { "start": 1, "end": 2 },
 *       "config": { "chartType": "line" }
 *     },
 *     {
 *       "id": "chart2", 
 *       "pluginId": "echarts",
 *       "gridColumn": { "start": 2, "end": 3 },
 *       "gridRow": { "start": 1, "end": 2 },
 *       "config": { "chartType": "line" }
 *     },
 *     {
 *       "id": "table1",
 *       "pluginId": "table",
 *       "gridColumn": { "start": 1, "end": 3 },
 *       "gridRow": { "start": 2, "end": 3 },
 *       "config": { "columns": [], "data": [] }
 *     }
 *   ]
 * }
 * ```
 */
export default class PanelPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'panel-plugin',
    name: 'Panel Plugin',
    version: '1.0.0',
    type: 'panel' as PluginType,
    description: 'Container panel plugin for organizing and managing child plugins',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'layout', 'child-management'],
    category: 'visualization',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', default: 'My Panel' },
        showHeader: { type: 'boolean', default: true },
        headerStyle: {
          type: 'object',
          properties: {
            padding: { type: 'string', default: '12px 16px' },
            paddingBottom: { type: 'string', default: '0' },
            background: { type: 'string', default: 'transparent' },
            borderBottom: { type: 'string', default: 'none' },
            fontWeight: { type: 'string', default: '600' },
            fontSize: { type: 'string', default: '14px' },
            color: { type: 'string', default: 'rgb(31, 34, 37)' },
            textAlign: { type: 'string', default: 'left' },
            borderRadius: { type: 'string', default: '0' }
          }
        },
        cardStyle: {
          type: 'object',
          properties: {
            background: { type: 'string', default: '#ffffff' },
            borderRadius: { type: 'string', default: '4px' },
            border: { type: 'string', default: 'none' },
            boxShadow: { type: 'string', default: 'none' },
            padding: { type: 'string', default: '0' },
            margin: { type: 'string', default: '0' },
            width: { type: 'string', default: '100%' },
            height: { type: 'string', default: '100%' },
            overflow: { type: 'string', default: 'hidden' }
          }
        },
        contentStyle: {
            type: 'object',
            properties: {
            padding: { 
              type: 'string', 
              default: '16px',
              description: 'Padding for the panel content area (e.g., "16px", "12px 16px", "8px 12px 16px 20px")'
            },
            paddingTop: { type: 'string', default: '16px' },
            paddingRight: { type: 'string', default: '16px' },
            paddingBottom: { type: 'string', default: '16px' },
            paddingLeft: { type: 'string', default: '16px' },
            background: { type: 'string', default: 'transparent' },
            borderRadius: { type: 'string', default: '0' },
            overflow: { type: 'string', default: 'auto' },
            flex: { type: 'string', default: '1' },
            color: { type: 'string', default: 'rgb(31, 34, 37)' }
          }
        },
        background: { type: 'object' },
        layout: { type: 'object' },
        children: { type: 'array' }
      }
    }
  };

  // Plugin state
  private childPlugins: ChildPluginInstance[] = [];
  private theme: any = null;

  constructor() {
    super();
  }

  // Default configuration
  defaultConfig() {
    return {
      title: 'My Panel',
      showHeader: true,
      headerStyle: {
        padding: '12px 16px',
        paddingBottom: '0',
        background: 'transparent',
        borderBottom: 'none',
        fontWeight: '600',
        fontSize: '14px',
        color: 'rgb(31, 34, 37)',
        textAlign: 'left',
        borderRadius: '0'
      },
      cardStyle: {
        background: '#ffffff',
        borderRadius: '4px',
        border: 'none',
        boxShadow: 'none',
        padding: '0',
        margin: '0',
        width: '100%',
        height: '100%',
        overflow: 'hidden'
      },
      contentStyle: {
        padding: '16px',
        background: 'transparent',
        borderRadius: '0',
        overflow: 'auto',
        flex: '1',
        color: 'rgb(31, 34, 37)'
      },
      background: {
        type: 'solid',
        color: '#ffffff',
        opacity: 1
      },
      layout: {
        type: 'flex',
        direction: 'column',
        gap: 16,
        justifyContent: 'start',
        alignItems: 'stretch'
      },
      children: []
    };
  }

  // Vue component to render
  component() {
    return PanelComponent;
  }

  // Initialize the plugin
  async initialize(_context?: any, config?: any): Promise<void> {
    this.setConfig(config || {});
  }

  // Render the panel
  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!container) {
      throw new Error('Container element is required');
    }

      this.container = container;
    this.setConfig({ ...this.getConfig(), ...config });
    if (data) {
      this.setData(data);
    }

      container.innerHTML = '';

    // Get configuration with defaults
    const currentConfig = this.getConfig();
    const headerStyle = { ...this.defaultConfig().headerStyle, ...currentConfig.headerStyle };
    const cardStyle = { ...this.defaultConfig().cardStyle, ...currentConfig.cardStyle };
    const contentStyle = { ...this.defaultConfig().contentStyle, ...currentConfig.contentStyle };

    // Build panel styles with background support
    let panelStyles: Record<string, any> = {};
    
    // Get theme background if available
    const themeBackground = this.theme?.commonStyles?.panel?.background;
    
    // Merge theme background with config background (config takes priority)
    const mergedBackground = currentConfig.background || themeBackground;
    
    // Handle panel background from config or theme
    if (mergedBackground) {
      // Remove background from cardStyle to avoid conflict
      const { background, ...cardStyleWithoutBg } = cardStyle;
      panelStyles = { 
        ...cardStyleWithoutBg,
        display: 'flex',
        flexDirection: 'column',
        ...this.generateBackgroundStyles(mergedBackground) 
      };
    } else {
      // Use cardStyle as-is if no custom background
      panelStyles = {
        display: 'flex',
        flexDirection: 'column',
        ...cardStyle
      };
    }
    
    // Create panel structure
      const panelDiv = document.createElement('div');
    panelDiv.className = 'panel-container';
      panelDiv.style.cssText = this.generateStyleCSS(panelStyles);

    // Create header if enabled
    if (currentConfig.showHeader) {
      const header = document.createElement('div');
        header.className = 'panel-header';
      header.style.cssText = this.generateStyleCSS(headerStyle);
      header.textContent = currentConfig.title || 'My Panel';
        panelDiv.appendChild(header);
      }

      // Create content area
      const contentDiv = document.createElement('div');
      contentDiv.className = 'panel-content';
    contentDiv.style.cssText = this.generateStyleCSS(contentStyle);

    // Render child plugins
    if (currentConfig.children && currentConfig.children.length > 0) {
      await this.renderChildPlugins(contentDiv);
    } else {
      contentDiv.textContent = 'No child plugins configured';
    }

      panelDiv.appendChild(contentDiv);
      container.appendChild(panelDiv);

  }

  // Update the panel
  async update(data: any, config?: any): Promise<void> {
    try {
      this.setConfig({ ...this.getConfig(), ...config });
      if (data) {
        this.setData(data);
      }
      
      // Update child plugins
      for (const child of this.childPlugins) {
        if (child.plugin.update) {
          await child.plugin.update(data, config);
        }
      }
    } catch (error) {
      console.error(`[${this.metadata.id}] Error updating PanelPlugin:`, error);
      throw error;
    }
  }

  // Resize the panel
  resize(): void {
    this.handleResize({ width: this.container?.clientWidth || 0, height: this.container?.clientHeight || 0, x: this.container?.offsetLeft || 0, y: this.container?.offsetTop || 0 });
  }

  // Set theme
  setTheme(theme: string | object): void {
    // Store theme for later use
    this.theme = theme;
    
    // Apply theme to panel and child plugins
    for (const child of this.childPlugins) {
      if (child.plugin.setTheme) {
        child.plugin.setTheme(theme);
      }
    }
  }

  // Destroy the panel
  async destroy(): Promise<void> {
    
    // Destroy child plugins
    for (const child of this.childPlugins) {
      if (child.plugin.destroy) {
        await child.plugin.destroy();
      }
    }
    
    this.childPlugins = [];
    
    if (this.container) {
      this.container.innerHTML = '';
    }
    
  }

  // Render child plugins
  private async renderChildPlugins(container: HTMLElement): Promise<void> {
    const currentConfig = this.getConfig();
    const layout = currentConfig.layout || { type: 'flex', direction: 'column', gap: 16 };
    
    // Set up container layout (preserve existing styles)
    const existingStyles = container.style.cssText;
    if (layout.type === 'grid') {
      container.style.cssText = existingStyles + `
        display: grid;
        grid-template-columns: repeat(${layout.gridColumns || 2}, 1fr);
        grid-template-rows: repeat(${layout.gridRows || 2}, 1fr);
        gap: ${layout.gap || 16}px;
      `;
    } else if (layout.type === 'flex') {
      container.style.cssText = existingStyles + `
        display: flex;
        flex-direction: ${layout.direction || 'column'};
        gap: ${layout.gap || 16}px;
        ${layout.justifyContent ? `justify-content: ${layout.justifyContent};` : ''}
        ${layout.alignItems ? `align-items: ${layout.alignItems};` : ''}
      `;
    }

    for (const childConfig of currentConfig.children || []) {
      try {
        // Create container for child plugin
        const childContainer = document.createElement('div');
        childContainer.className = 'child-plugin-container';
        
        // Apply grid positioning if specified
        let gridStyles = '';
        if (layout.type === 'grid' && childConfig.gridColumn && childConfig.gridRow) {
          gridStyles = `
            grid-column: ${childConfig.gridColumn.start} / ${childConfig.gridColumn.end};
            grid-row: ${childConfig.gridRow.start} / ${childConfig.gridRow.end};
          `;
        }
        
        childContainer.style.cssText = `
          width: 100%;
          height: 100%;
          min-width: 200px;
          min-height: 200px;
          border-radius: 4px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          ${gridStyles}
        `;

        // Load and instantiate child plugin
        const { pluginLoader } = await import('@/core/plugin-system/plugin-loader');
        const PluginClass = await pluginLoader.loadPlugin(childConfig.pluginId);
        
        if (!PluginClass) {
          throw new Error(`Plugin not found: ${childConfig.pluginId}`);
        }

        const childPlugin = new PluginClass();
        
        // Initialize child plugin with data source support
        await childPlugin.initialize(childConfig.config);
        
        // If child has a data source, fetch data and set it up
        let childData = null;
        let dataSourceConfig = childConfig.dataSource || null;
        if (childConfig.dataSource) {
          try {
            const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');
            
            // Resolve data source reference if it's a string
            dataSourceConfig = childConfig.dataSource;
            if (typeof childConfig.dataSource === 'string') {
              // Try to get the dashboard data sources from the global store
              const dashboardStore = await import('@/stores/dashboard');
              const dashboard = dashboardStore.useDashboardStore().currentDashboard;
              if (dashboard && (dashboard as any).dataSources) {
                const dataSources = (dashboard as any).dataSources;
                if (dataSources[childConfig.dataSource]) {
                  dataSourceConfig = dataSources[childConfig.dataSource];
                } else {
                  console.warn(`[${this.metadata.id}] Data source ${childConfig.dataSource} not found in dashboard dataSources`);
                  return;
                }
              } else {
                console.warn(`[${this.metadata.id}] Dashboard dataSources not available for resolution`);
                return;
              }
            }
            
            const unifiedData = await dataSourceManager.fetchData(dataSourceConfig);
            
            // For ECharts plugins, pass the full UnifiedDataSet to work with data adapters
            if (childConfig.pluginId === 'echarts') {
              childData = unifiedData;
            } else {
              // Extract and transform data from UnifiedDataSet to plugin-specific format for other plugins
              childData = this.extractDataFromUnifiedDataSet(unifiedData, childConfig);
            }
            
            // Set up polling for data updates
            await dataSourceManager.setupDataUpdateCallback(dataSourceConfig, async (newData) => {
              let extractedData;
              if (childConfig.pluginId === 'echarts') {
                extractedData = newData; // Pass full UnifiedDataSet for ECharts
              } else {
                extractedData = this.extractDataFromUnifiedDataSet(newData, childConfig);
              }
              if (childPlugin.update) {
                await childPlugin.update(extractedData, childConfig.config);
              }
            });
          } catch (error) {
            console.error(`[${this.metadata.id}] Failed to fetch data for child plugin ${childConfig.id}:`, error);
          }
        }
        
        // Render with config and data
        const finalConfig = {
          ...childConfig.config,
          dataSource: dataSourceConfig,  // Pass full data source config including dataMapping
          ...(childData || {})
        };
        await childPlugin.render(childContainer, childData, finalConfig);

        // Store child plugin instance
        this.childPlugins.push({
          plugin: childPlugin,
          config: childConfig,
          container: childContainer
        });

        container.appendChild(childContainer);
      } catch (error) {
        console.error(`[${this.metadata.id}] Failed to render child plugin ${childConfig.id}:`, error);
        
        // Create error placeholder
        const errorDiv = document.createElement('div');
        errorDiv.className = 'child-plugin-error';
        errorDiv.style.cssText = `
          width: 100%;
          height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #ffebee;
          color: #c62828;
          border: 1px solid #ffcdd2;
          border-radius: 4px;
          margin-bottom: 16px;
        `;
        errorDiv.textContent = `Error loading plugin: ${childConfig.pluginId}`;
        container.appendChild(errorDiv);
      }
    }
  }

  // Extract data from UnifiedDataSet to plugin-specific format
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

    // For echarts plugins, extract data for chart visualization
    if (childConfig.pluginId === 'echarts') {
      // Get the original data from the first data point's value
      const originalData = unifiedData.data[0]?.value || {};

      // For echarts, we need to structure the data based on the chart type
      // This is a simplified approach - in a real implementation, you'd want more sophisticated mapping
      const chartData = {
        ...originalData,
        // Add any additional processing needed for echarts
      };


      return chartData;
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

    // For other plugins, return the raw data
    return unifiedData.data;
  }

  // Generate CSS from style object
  private generateStyleCSS(styleObj: any): string {
    if (!styleObj) return '';
    
    return Object.entries(styleObj)
      .map(([key, value]) => {
        // Convert camelCase to kebab-case
        const cssProperty = key.replace(/([A-Z])/g, '-$1').toLowerCase();
        return `${cssProperty}: ${value}`;
      })
      .join('; ');
  }

  // Generate background styles based on background type
  private generateBackgroundStyles(background: any): Record<string, any> {
    const styles: Record<string, any> = {};
    
    if (!background) return styles;
    
    // Ensure background extends into border area
    styles.backgroundOrigin = 'border-box';
    
    // Array to store multiple background layers (in order: color, pattern, gradient, image)
    const backgroundLayers: string[] = [];
    const backgroundSizes: string[] = [];
    const backgroundPositions: string[] = [];
    const backgroundRepeats: string[] = [];
    
    // 1. Solid color (bottom layer)
    if (background.color && (!background.type || background.type === 'solid')) {
      styles.backgroundColor = background.color;
    }
    
    // 2. Pattern (second layer)
    if (background.pattern) {
      const pattern = background.pattern;
      if (pattern.type === 'grid') {
        backgroundLayers.push(`linear-gradient(${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px), linear-gradient(90deg, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
        backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
        backgroundPositions.push('center');
        backgroundRepeats.push('repeat');
      } else if (pattern.type === 'dots') {
        backgroundLayers.push(`radial-gradient(circle, ${pattern.color || 'rgba(255,255,255,0.1)'} 1px, transparent 1px)`);
        backgroundSizes.push(`${pattern.size || 30}px ${pattern.size || 30}px`);
        backgroundPositions.push('center');
        backgroundRepeats.push('repeat');
      }
    }
    
    // 3. Gradient (third layer)
    if (background.gradient) {
      const gradient = background.gradient;
      const colors = gradient.colors.join(', ');
      if (gradient.type === 'linear') {
        const angle = gradient.angle || 0;
        backgroundLayers.push(`linear-gradient(${angle}deg, ${colors})`);
      } else {
        const position = gradient.position || 'center';
        backgroundLayers.push(`radial-gradient(${position}, ${colors})`);
      }
      backgroundSizes.push('100% 100%');
      backgroundPositions.push('center');
      backgroundRepeats.push('no-repeat');
    }
    
    // 4. Image (top layer)
    if (background.image && background.image.url) {
      backgroundLayers.push(`url(${background.image.url})`);
      backgroundSizes.push(background.image.size || '100% 100%');
      backgroundPositions.push(background.image.position || 'center');
      backgroundRepeats.push(background.image.repeat || 'no-repeat');
    }
    
    // Apply combined backgrounds
    if (backgroundLayers.length > 0) {
      styles.backgroundImage = backgroundLayers.join(', ');
      styles.backgroundSize = backgroundSizes.join(', ');
      styles.backgroundPosition = backgroundPositions.join(', ');
      styles.backgroundRepeat = backgroundRepeats.join(', ');
    }
    
    // Apply opacity if specified at top level
    if (background.opacity !== undefined) {
      styles.opacity = background.opacity;
    }
    
    return styles;
  }

}
