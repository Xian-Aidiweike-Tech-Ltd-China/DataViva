/**
 * Plugin Architecture Example
 * 
 * This file demonstrates how to use the new plugin architecture
 * with unified data protocol, typed events, and communication systems.
 */

import { BasePlugin } from '@/plugins/base/BasePlugin';
import { PluginMetadata } from '@/types/plugin';
import { UnifiedDataSet } from '@/types/data-protocol';
import { PluginEvent } from '@/core/event-bus/typed-events';

// Example: A data source plugin that fetches and transforms data
export class DataSourcePlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'data-source-example',
    name: 'Example Data Source',
    version: '1.0.0',
    type: 'control' as const,
    description: 'Example data source plugin demonstrating the new architecture',
    author: 'Platform Team',
    capabilities: ['fetch-data', 'transform-data']
  };

  private unsubscribeFunctions: (() => void)[] = [];

  async initialize(_config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing...`);
    
    // Set up event listeners for typed events
    this.onTypedEvent('data:requested', (event) => {
      console.log(`[${this.metadata.id}] Data requested by ${event.pluginId}`);
      this.handleDataRequest(event);
    });

    // Subscribe to broadcast messages
    const unsubscribe = this.subscribeToBroadcasts('data:refresh', (payload) => {
      console.log(`[${this.metadata.id}] Received refresh broadcast:`, payload);
      this.refreshData();
    });
    this.unsubscribeFunctions.push(unsubscribe);

    this.setConfig(_config);
  }

  async render(container: HTMLElement, data: any, _config?: any): Promise<void> {
    this.container = container;
    
    // Transform incoming data to unified format
    const unifiedData = await this.transformData(data, 'api', {
      dataId: 'example-data',
      dataName: 'Example Dataset',
      source: 'api.example.com'
    });

    // Validate the data
    const validation = this.validateData(unifiedData);
    if (!validation.isValid) {
      this.handleError(new Error(`Data validation failed: ${validation.errors.join(', ')}`));
      return;
    }

    // Set the data and emit update event
    this.setData(unifiedData);

    // Render the data (simplified example)
    container.innerHTML = `
      <div class="data-source">
        <h3>Data Source: ${unifiedData.name}</h3>
        <p>Data points: ${unifiedData.data.length}</p>
        <p>Quality: ${validation.metrics.overall.toFixed(2)}</p>
        <button onclick="this.refreshData()">Refresh</button>
      </div>
    `;

    // Add click handler
    const button = container.querySelector('button');
    if (button) {
      button.addEventListener('click', () => this.refreshData());
    }
  }

  async update(data: any, _config?: any): Promise<void> {
    if (data) {
      const unifiedData = await this.transformData(data, 'api');
      this.setData(unifiedData);
      
      // Update the display
      if (this.container) {
        const dataPointsElement = this.container.querySelector('p');
        if (dataPointsElement) {
          dataPointsElement.textContent = `Data points: ${unifiedData.data.length}`;
        }
      }
    }
  }

  async destroy(): Promise<void> {
    console.log(`[${this.metadata.id}] Destroying...`);
    
    // Clean up event listeners
    this.unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
    this.unsubscribeFunctions = [];
  }

  private async handleDataRequest(event: any): Promise<void> {
    try {
      // Simulate data fetching
      const mockData = {
        timestamp: Date.now(),
        values: Array.from({ length: 10 }, (_, i) => ({
          id: i,
          value: Math.random() * 100,
          category: `Category ${i % 3}`
        }))
      };

      const unifiedData = await this.transformData(mockData, 'api');
      this.setData(unifiedData);

      // Broadcast that data is available
      this.broadcastToPlugins('data:available', {
        source: this.metadata.id,
        data: unifiedData
      });

    } catch (error) {
      this.handleError(error as Error, { event });
    }
  }

  private async refreshData(): Promise<void> {
    try {
      // Simulate API call
      const response = await fetch('/api/data');
      const data = await response.json();
      
      const unifiedData = await this.transformData(data, 'api');
      this.setData(unifiedData);

      // Emit data updated event
      this.emitTypedEvent(this.createDataUpdateEvent(this.metadata.id, unifiedData));

    } catch (error) {
      this.handleError(error as Error, { action: 'refresh' });
    }
  }

  private createDataUpdateEvent(pluginId: string, data: UnifiedDataSet): PluginEvent {
    return {
      type: 'data:updated',
      timestamp: Date.now(),
      source: pluginId,
      pluginId,
      data
    };
  }
}

// Example: A visualization plugin that consumes data from other plugins
export class VisualizationPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'visualization-example',
    name: 'Example Visualization',
    version: '1.0.0',
    type: 'chart' as const,
    description: 'Example visualization plugin demonstrating data consumption',
    author: 'Platform Team',
    capabilities: ['render', 'update', 'resize']
  };

  private unsubscribeFunctions: (() => void)[] = [];

  async initialize(config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing...`);

    // Listen for data updates from other plugins
    this.onTypedEvent('data:updated', (event) => {
      console.log(`[${this.metadata.id}] Data updated from ${event.pluginId}`);
      this.handleDataUpdate(event.data);
    });

    // Subscribe to data availability broadcasts
    const unsubscribe = this.subscribeToBroadcasts('data:available', (payload) => {
      console.log(`[${this.metadata.id}] Data available from ${payload.source}`);
      this.handleDataAvailable(payload.data);
    });
    this.unsubscribeFunctions.push(unsubscribe);

    this.setConfig(config);
  }

  async render(container: HTMLElement, data: any, _config?: any): Promise<void> {
    this.container = container;
    
    container.innerHTML = `
      <div class="visualization">
        <h3>Visualization</h3>
        <div class="chart-container">
          <canvas id="chart-${this.metadata.id}"></canvas>
        </div>
        <div class="controls">
          <button onclick="this.requestData()">Request Data</button>
          <button onclick="this.exportData()">Export Data</button>
        </div>
      </div>
    `;

    // Add event listeners
    const requestButton = container.querySelector('button[onclick*="requestData"]');
    const exportButton = container.querySelector('button[onclick*="exportData"]');
    
    if (requestButton) {
      requestButton.addEventListener('click', () => this.requestData());
    }
    if (exportButton) {
      exportButton.addEventListener('click', () => this.exportData());
    }

    if (data) {
      this.handleDataUpdate(data);
    }
  }

  async update(data: any, _config?: any): Promise<void> {
    if (data) {
      this.handleDataUpdate(data);
    }
  }

  async destroy(): Promise<void> {
    console.log(`[${this.metadata.id}] Destroying...`);
    
    // Clean up event listeners
    this.unsubscribeFunctions.forEach(unsubscribe => unsubscribe());
    this.unsubscribeFunctions = [];
  }

  private handleDataUpdate(data: UnifiedDataSet): void {
    this.setData(data);
    this.renderChart(data);
  }

  private handleDataAvailable(data: UnifiedDataSet): void {
    this.setData(data);
    this.renderChart(data);
  }

  private renderChart(data: UnifiedDataSet): void {
    if (!this.container) return;

    const canvas = this.container.querySelector('canvas');
    if (!canvas) return;

    // Simple chart rendering (in a real implementation, you'd use a charting library)
    const ctx = (canvas as HTMLCanvasElement).getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (data.data.length > 0) {
      // Draw a simple bar chart
      const barWidth = canvas.width / data.data.length;
      data.data.forEach((point, index) => {
        const value = typeof point.value === 'number' ? point.value : 0;
        const barHeight = (value / 100) * canvas.height;
        
        ctx.fillStyle = `hsl(${index * 36}, 70%, 50%)`;
        ctx.fillRect(index * barWidth, canvas.height - barHeight, barWidth - 2, barHeight);
      });
    }
  }

  private async requestData(): Promise<void> {
    try {
      // Request data from data source plugin
      const data = await this.requestFromPlugin('data-source-example', 'getData');
      this.handleDataUpdate(data);
    } catch (error) {
      this.handleError(error as Error, { action: 'requestData' });
    }
  }

  private exportData(): void {
    const data = this.getData();
    if (data) {
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `${data.name}.json`;
      a.click();
      
      URL.revokeObjectURL(url);
    }
  }
}

// Example: A panel plugin that coordinates multiple child plugins
export class PanelPlugin extends BasePlugin {
  readonly metadata: PluginMetadata = {
    id: 'panel-example',
    name: 'Example Panel',
    version: '1.0.0',
    type: 'control' as const,
    description: 'Example panel plugin demonstrating coordination',
    author: 'Platform Team',
    capabilities: ['render', 'update', 'coordinate']
  };

  private childPlugins: Map<string, any> = new Map();

  async initialize(config?: any): Promise<void> {
    console.log(`[${this.metadata.id}] Initializing...`);

    // Listen for interactions from child plugins
    this.onTypedEvent('plugin:interaction', (event) => {
      console.log(`[${this.metadata.id}] Child plugin interaction:`, event);
      this.handleChildInteraction(event);
    });

    this.setConfig(config);
  }

  async render(container: HTMLElement, _data: any, _config?: any): Promise<void> {
    this.container = container;
    
    container.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3>Panel: ${this.metadata.name}</h3>
          <div class="panel-controls">
            <button onclick="this.addChildPlugin()">Add Child</button>
            <button onclick="this.removeChildPlugin()">Remove Child</button>
          </div>
        </div>
        <div class="panel-content" id="panel-content-${this.metadata.id}">
          <!-- Child plugins will be rendered here -->
        </div>
      </div>
    `;

    // Add event listeners
    const addButton = container.querySelector('button[onclick*="addChildPlugin"]');
    const removeButton = container.querySelector('button[onclick*="removeChildPlugin"]');
    
    if (addButton) {
      addButton.addEventListener('click', () => this.addChildPlugin());
    }
    if (removeButton) {
      removeButton.addEventListener('click', () => this.removeChildPlugin());
    }
  }

  async update(data: any, config?: any): Promise<void> {
    // Update child plugins
    this.childPlugins.forEach(plugin => {
      if (plugin.update) {
        plugin.update(data, config);
      }
    });
  }

  async destroy(): Promise<void> {
    console.log(`[${this.metadata.id}] Destroying...`);
    
    // Destroy all child plugins
    this.childPlugins.forEach(plugin => {
      if (plugin.destroy) {
        plugin.destroy();
      }
    });
    this.childPlugins.clear();
  }

  private handleChildInteraction(event: any): void {
    // Coordinate interactions between child plugins
    console.log(`[${this.metadata.id}] Coordinating interaction:`, event);
    
    // Broadcast the interaction to other child plugins
    this.broadcastToPlugins('child:interaction', {
      source: event.pluginId,
      interaction: event.interactionType,
      data: event.data
    }, { scope: 'page' });
  }

  private addChildPlugin(): void {
    const childId = `child-${Date.now()}`;
    const childElement = document.createElement('div');
    childElement.id = `child-${childId}`;
    
    const contentContainer = this.container?.querySelector(`#panel-content-${this.metadata.id}`);
    if (contentContainer) {
      contentContainer.appendChild(childElement);
      
      // In a real implementation, you'd create and initialize a child plugin here
      console.log(`[${this.metadata.id}] Added child plugin: ${childId}`);
    }
  }

  private removeChildPlugin(): void {
    const contentContainer = this.container?.querySelector(`#panel-content-${this.metadata.id}`);
    if (contentContainer && contentContainer.lastChild) {
      contentContainer.removeChild(contentContainer.lastChild);
      console.log(`[${this.metadata.id}] Removed child plugin`);
    }
  }
}
