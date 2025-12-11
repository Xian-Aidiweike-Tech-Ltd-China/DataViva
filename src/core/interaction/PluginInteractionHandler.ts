/**
 * Plugin Interaction Handler
 * 
 * Handles plugin-level interaction configurations (PluginInteractions)
 * Listens to plugin interaction events and executes configured actions
 */

import { eventBus } from '../event-bus';
import { renderEngine } from '../render-engine';
import type { PluginInteractionEvent } from '../event-bus/typed-events';
import type { PluginInteractions, InteractionAction } from '@/types/dashboard';

export class PluginInteractionHandler {
  private static instance: PluginInteractionHandler;
  private pluginInteractions: Map<string, PluginInteractions> = new Map();
  private eventCallbacks: Array<{ eventType: string; callback: (event: any) => void }> = [];

  private constructor() {
    this.setupEventListeners();
  }

  static getInstance(): PluginInteractionHandler {
    if (!PluginInteractionHandler.instance) {
      PluginInteractionHandler.instance = new PluginInteractionHandler();
    }
    return PluginInteractionHandler.instance;
  }

  /**
   * Register plugin interactions configuration
   */
  registerPluginInteractions(pluginId: string, interactions: PluginInteractions): void {
    this.pluginInteractions.set(pluginId, interactions);
  }

  /**
   * Unregister plugin interactions
   */
  unregisterPluginInteractions(pluginId: string): void {
    this.pluginInteractions.delete(pluginId);
  }

  /**
   * Setup event listeners for plugin interactions
   */
  private setupEventListeners(): void {
    const callback = (event: PluginInteractionEvent) => {
      this.handlePluginInteraction(event);
    };
    eventBus.onTyped('plugin:interaction', callback);
    this.eventCallbacks.push({ eventType: 'plugin:interaction', callback });
  }

  /**
   * Handle plugin interaction event
   */
  private handlePluginInteraction(event: PluginInteractionEvent): void {
    const interactions = this.pluginInteractions.get(event.pluginId);
    if (!interactions) {
      return; // No interaction configuration for this plugin
    }

    // Map interaction type to configuration key
    const actionConfig = this.getActionConfig(event, interactions);
    if (!actionConfig) {
      return; // No action configured for this interaction type
    }

    // Execute the action
    this.executeAction(actionConfig, event);
  }

  /**
   * Get action configuration based on interaction type
   */
  private getActionConfig(
    event: PluginInteractionEvent,
    interactions: PluginInteractions
  ): InteractionAction | undefined {
    switch (event.interactionType) {
      case 'click':
      case 'button-click':
        return interactions.onClick;
      case 'hover':
        return interactions.onHover;
      case 'select':
        // Could map to onClick or a new onSelect
        return interactions.onClick;
      default:
        return undefined;
    }
  }

  /**
   * Execute interaction action
   */
  private async executeAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    try {
      switch (action.type) {
        case 'filter':
          await this.executeFilterAction(action, event);
          break;
        case 'highlight':
          await this.executeHighlightAction(action, event);
          break;
        case 'navigate':
          await this.executeNavigateAction(action, event);
          break;
        case 'modal':
          await this.executeModalAction(action, event);
          break;
        case 'api-call':
          await this.executeApiCallAction(action, event);
          break;
        case 'pageChange':
          await this.executePageChangeAction(action, event);
          break;
        case 'dataRefresh':
          await this.executeDataRefreshAction(action, event);
          break;
        default:
          console.warn(`[PluginInteractionHandler] Unknown action type: ${action.type}`);
      }
    } catch (error) {
      console.error(`[PluginInteractionHandler] Error executing action ${action.type}:`, error);
    }
  }

  /**
   * Execute filter action
   */
  private async executeFilterAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    if (!action.target) {
      console.warn('[PluginInteractionHandler] Filter action missing target');
      return;
    }

    const targetPlugin = renderEngine.getInstance(action.target);
    if (!targetPlugin) {
      console.warn(`[PluginInteractionHandler] Target plugin not found: ${action.target}`);
      return;
    }

    // Extract filter parameters from action and event data
    const filterParams = this.resolveParameters(action.parameters, event.data);
    
    // Call filter method on target plugin (if available)
    if (typeof targetPlugin.filter === 'function') {
      await targetPlugin.filter(filterParams);
    } else {
      // Fallback: broadcast filter event as click interaction
      eventBus.emitTyped({
        type: 'plugin:interaction',
        timestamp: Date.now(),
        source: 'PluginInteractionHandler',
        pluginId: action.target,
        interactionType: 'click',
        data: filterParams
      });
    }
  }

  /**
   * Execute highlight action
   */
  private async executeHighlightAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    if (!action.target) {
      console.warn('[PluginInteractionHandler] Highlight action missing target');
      return;
    }

    const targetPlugin = renderEngine.getInstance(action.target);
    if (!targetPlugin) {
      console.warn(`[PluginInteractionHandler] Target plugin not found: ${action.target}`);
      return;
    }

    // Extract highlight parameters
    const highlightParams = this.resolveParameters(action.parameters, event.data);
    
    // Call highlight method on target plugin (if available)
    if (typeof targetPlugin.highlight === 'function') {
      await targetPlugin.highlight(highlightParams);
    } else {
      // Fallback: broadcast highlight event as click interaction
      eventBus.emitTyped({
        type: 'plugin:interaction',
        timestamp: Date.now(),
        source: 'PluginInteractionHandler',
        pluginId: action.target,
        interactionType: 'click',
        data: highlightParams
      });
    }
  }

  /**
   * Execute navigate action
   */
  private async executeNavigateAction(action: InteractionAction, _event: PluginInteractionEvent): Promise<void> {
    const target = action.target || action.targetPage;
    if (!target) {
      console.warn('[PluginInteractionHandler] Navigate action missing target');
      return;
    }

    // Emit navigation event
    eventBus.emitTyped({
      type: 'dashboard:page-changed',
      timestamp: Date.now(),
      source: 'PluginInteractionHandler',
      currentPageId: target,
      pageTitle: target
    });
  }

  /**
   * Execute modal action
   */
  private async executeModalAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    if (!action.target) {
      console.warn('[PluginInteractionHandler] Modal action missing target');
      return;
    }

    const modalPlugin = renderEngine.getInstance(action.target);
    if (!modalPlugin) {
      console.warn(`[PluginInteractionHandler] Modal plugin not found: ${action.target}`);
      return;
    }

    // Extract modal parameters
    const modalParams = this.resolveParameters(action.parameters, event.data);
    
    // Open modal with data
    if (typeof modalPlugin.open === 'function') {
      await modalPlugin.open(modalParams);
    }
  }

  /**
   * Execute API call action
   */
  private async executeApiCallAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    if (!action.parameters?.endpoint) {
      console.warn('[PluginInteractionHandler] API call action missing endpoint');
      return;
    }

    // Resolve parameters
    const params = this.resolveParameters(action.parameters, event.data);
    
    // Make API call (could use DataSourceManager or fetch directly)
    try {
      const response = await fetch(params.endpoint, {
        method: params.method || 'GET',
        headers: params.headers || {},
        body: params.body ? JSON.stringify(params.body) : undefined
      });
      
      const data = await response.json();
      
      // If target is specified, update target plugin with response
      if (action.target) {
        const targetPlugin = renderEngine.getInstance(action.target);
        if (targetPlugin && typeof targetPlugin.update === 'function') {
          await targetPlugin.update(data);
        }
      }
    } catch (error) {
      console.error('[PluginInteractionHandler] API call failed:', error);
    }
  }

  /**
   * Execute page change action
   */
  private async executePageChangeAction(action: InteractionAction, _event: PluginInteractionEvent): Promise<void> {
    const targetPage = action.targetPage || action.target;
    if (!targetPage) {
      console.warn('[PluginInteractionHandler] Page change action missing target page');
      return;
    }

    eventBus.emitTyped({
      type: 'dashboard:page-changed',
      timestamp: Date.now(),
      source: 'PluginInteractionHandler',
      currentPageId: targetPage,
      pageTitle: targetPage
    });
  }

  /**
   * Execute data refresh action
   */
  private async executeDataRefreshAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    if (!action.target) {
      console.warn('[PluginInteractionHandler] Data refresh action missing target');
      return;
    }

    // Emit data request event for the target plugin to trigger data refresh
    eventBus.emitTyped({
      type: 'data:requested',
      timestamp: Date.now(),
      source: 'PluginInteractionHandler',
      pluginId: action.target,
      dataSource: action.target,
      parameters: event.data
    });
  }

  /**
   * Resolve parameters with event data substitution
   * Supports template strings like "${clickedData.category}"
   */
  private resolveParameters(parameters: Record<string, any> | undefined, eventData: any): Record<string, any> {
    if (!parameters) {
      return {};
    }

    const resolved: Record<string, any> = {};
    
    for (const [key, value] of Object.entries(parameters)) {
      if (typeof value === 'string' && value.startsWith('${') && value.endsWith('}')) {
        // Template string: ${clickedData.category}
        const path = value.slice(2, -1); // Remove ${ and }
        resolved[key] = this.getNestedValue(eventData, path);
      } else {
        resolved[key] = value;
      }
    }
    
    return resolved;
  }

  /**
   * Get nested value from object using dot notation
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.eventCallbacks.forEach(({ eventType, callback }) => {
      eventBus.offTyped(eventType as any, callback);
    });
    this.eventCallbacks = [];
    this.pluginInteractions.clear();
  }
}

export const pluginInteractionHandler = PluginInteractionHandler.getInstance();