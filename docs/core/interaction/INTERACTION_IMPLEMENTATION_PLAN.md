# 联动功能实现计划

## 概述

本文档提供联动功能的详细实现建议，包括交互规则处理器、交互动作实现、插件级别交互配置处理等。

## 实现优先级

### 第一阶段（v0.1.0 可选，v0.2.0 推荐）
1. ✅ 基础交互事件处理（已有）
2. ⚠️ 插件级别交互配置处理（PluginInteractions）
3. ⚠️ 基础交互动作（filter, highlight, navigate）

### 第二阶段（v0.2.0+）
4. ❌ 交互规则处理器（InteractionRuleHandler）
5. ❌ 高级交互动作（modal, api-call, dataRefresh）
6. ❌ 跨页面交互（CrossPageInteraction）

---

## 一、插件级别交互配置处理

### 1.1 架构设计

**位置：** `src/core/interaction/PluginInteractionHandler.ts`

**职责：**
- 监听插件的交互事件
- 根据插件的 `interactions` 配置执行相应动作
- 处理 `onClick`, `onHover`, `onDataUpdate` 等配置

### 1.2 实现代码

```typescript
// src/core/interaction/PluginInteractionHandler.ts

import { eventBus } from '../event-bus';
import { renderEngine } from '../render-engine';
import type { PluginInteractionEvent } from '../event-bus/typed-events';
import type { PluginInteractions, InteractionAction } from '@/types/dashboard';

/**
 * Plugin Interaction Handler
 * 
 * Handles plugin-level interaction configurations (PluginInteractions)
 * Listens to plugin interaction events and executes configured actions
 */
export class PluginInteractionHandler {
  private static instance: PluginInteractionHandler;
  private pluginInteractions: Map<string, PluginInteractions> = new Map();
  private unsubscribeFunctions: Array<() => void> = [];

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
    const unsubscribe = eventBus.onTyped('plugin:interaction', (event: PluginInteractionEvent) => {
      this.handlePluginInteraction(event);
    });
    this.unsubscribeFunctions.push(unsubscribe);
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
      // Fallback: broadcast filter event
      eventBus.emitTyped({
        type: 'plugin:interaction',
        pluginId: action.target,
        interactionType: 'filter',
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
      // Fallback: broadcast highlight event
      eventBus.emitTyped({
        type: 'plugin:interaction',
        pluginId: action.target,
        interactionType: 'highlight',
        data: highlightParams
      });
    }
  }

  /**
   * Execute navigate action
   */
  private async executeNavigateAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    const target = action.target || action.targetPage;
    if (!target) {
      console.warn('[PluginInteractionHandler] Navigate action missing target');
      return;
    }

    // Emit navigation event
    eventBus.emitTyped({
      type: 'dashboard:page-changed',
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
  private async executePageChangeAction(action: InteractionAction, event: PluginInteractionEvent): Promise<void> {
    const targetPage = action.targetPage || action.target;
    if (!targetPage) {
      console.warn('[PluginInteractionHandler] Page change action missing target page');
      return;
    }

    eventBus.emitTyped({
      type: 'dashboard:page-changed',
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

    // Emit data refresh event for the target plugin
    eventBus.emitTyped({
      type: 'data:refresh',
      pluginId: action.target,
      data: event.data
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
    this.unsubscribeFunctions.forEach(unsub => unsub());
    this.unsubscribeFunctions = [];
    this.pluginInteractions.clear();
  }
}

export const pluginInteractionHandler = PluginInteractionHandler.getInstance();
```

### 1.3 集成到 PluginRenderer

```typescript
// 在 src/components/PluginRenderer.vue 中添加

import { pluginInteractionHandler } from '@/core/interaction/PluginInteractionHandler';

// 在 initializePlugin 中注册交互配置
const initializePlugin = async (initialData?: any) => {
  // ... existing code ...
  
  // Register plugin interactions if configured
  if (props.config?.interactions) {
    pluginInteractionHandler.registerPluginInteractions(
      enginePluginId.value,
      props.config.interactions
    );
  }
  
  // ... rest of initialization ...
};

// 在组件卸载时清理
onUnmounted(() => {
  if (props.config?.interactions) {
    pluginInteractionHandler.unregisterPluginInteractions(enginePluginId.value);
  }
});
```

---

## 二、交互规则处理器（InteractionRuleHandler）

### 2.1 架构设计

**位置：** `src/core/interaction/InteractionRuleHandler.ts`

**职责：**
- 处理全局和页面级别的交互规则（InteractionRule）
- 支持规则类型：pageNavigation, dataSync, stateSharing, eventForwarding
- 支持条件判断和持久化

### 2.2 实现代码

```typescript
// src/core/interaction/InteractionRuleHandler.ts

import { eventBus } from '../event-bus';
import { renderEngine } from '../render-engine';
import type { InteractionRule, InteractionSource, InteractionTarget } from '@/types/dashboard';
import type { PluginInteractionEvent } from '../event-bus/typed-events';

/**
 * Interaction Rule Handler
 * 
 * Handles global and page-level interaction rules
 * Processes rules based on source events and executes target actions
 */
export class InteractionRuleHandler {
  private static instance: InteractionRuleHandler;
  private globalRules: InteractionRule[] = [];
  private pageRules: Map<string, InteractionRule[]> = new Map();
  private unsubscribeFunctions: Array<() => void> = [];
  private stateStore: Map<string, any> = new Map(); // For state sharing

  private constructor() {
    this.setupEventListeners();
  }

  static getInstance(): InteractionRuleHandler {
    if (!InteractionRuleHandler.instance) {
      InteractionRuleHandler.instance = new InteractionRuleHandler();
    }
    return InteractionRuleHandler.instance;
  }

  /**
   * Register global interaction rules
   */
  registerGlobalRules(rules: InteractionRule[]): void {
    this.globalRules = rules || [];
  }

  /**
   * Register page-level interaction rules
   */
  registerPageRules(pageId: string, rules: InteractionRule[]): void {
    this.pageRules.set(pageId, rules || []);
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    // Listen to plugin interactions
    const unsubscribe1 = eventBus.onTyped('plugin:interaction', (event: PluginInteractionEvent) => {
      this.processRules(event);
    });
    this.unsubscribeFunctions.push(unsubscribe1);

    // Listen to page changes
    const unsubscribe2 = eventBus.onTyped('dashboard:page-changed', (event) => {
      // Could trigger page-specific rules
    });
    this.unsubscribeFunctions.push(unsubscribe2);
  }

  /**
   * Process rules for an event
   */
  private processRules(event: PluginInteractionEvent): void {
    // Get all applicable rules (global + current page)
    const applicableRules = this.getApplicableRules(event);
    
    for (const rule of applicableRules) {
      if (this.matchesRule(rule, event)) {
        this.executeRule(rule, event);
      }
    }
  }

  /**
   * Get applicable rules for an event
   */
  private getApplicableRules(event: PluginInteractionEvent): InteractionRule[] {
    const rules: InteractionRule[] = [];
    
    // Add global rules
    rules.push(...this.globalRules);
    
    // Add page-specific rules (if we can determine current page)
    // This would need integration with dashboard state
    // For now, we'll include all page rules
    
    return rules;
  }

  /**
   * Check if event matches rule source
   */
  private matchesRule(rule: InteractionRule, event: PluginInteractionEvent): boolean {
    const source = rule.source;
    
    // Check plugin match
    if (source.plugin && source.plugin !== event.pluginId) {
      return false;
    }
    
    // Check event match
    if (source.event && source.event !== event.interactionType) {
      return false;
    }
    
    // Check conditions if any
    if (rule.conditions && rule.conditions.length > 0) {
      return this.evaluateConditions(rule.conditions, event);
    }
    
    return true;
  }

  /**
   * Evaluate rule conditions
   */
  private evaluateConditions(conditions: any[], event: PluginInteractionEvent): boolean {
    // Simple condition evaluation
    // Can be enhanced with expression engine
    for (const condition of conditions) {
      // Example: { field: 'data.category', operator: 'equals', value: 'electronics' }
      const fieldValue = this.getNestedValue(event.data, condition.field);
      
      switch (condition.operator) {
        case 'equals':
          if (fieldValue !== condition.value) return false;
          break;
        case 'notEquals':
          if (fieldValue === condition.value) return false;
          break;
        case 'contains':
          if (!String(fieldValue).includes(condition.value)) return false;
          break;
        // Add more operators as needed
        default:
          console.warn(`[InteractionRuleHandler] Unknown operator: ${condition.operator}`);
      }
    }
    
    return true;
  }

  /**
   * Execute rule
   */
  private async executeRule(rule: InteractionRule, event: PluginInteractionEvent): Promise<void> {
    try {
      switch (rule.type) {
        case 'pageNavigation':
          await this.executePageNavigation(rule, event);
          break;
        case 'dataSync':
          await this.executeDataSync(rule, event);
          break;
        case 'stateSharing':
          await this.executeStateSharing(rule, event);
          break;
        case 'eventForwarding':
          await this.executeEventForwarding(rule, event);
          break;
        default:
          console.warn(`[InteractionRuleHandler] Unknown rule type: ${rule.type}`);
      }
    } catch (error) {
      console.error(`[InteractionRuleHandler] Error executing rule ${rule.id}:`, error);
    }
  }

  /**
   * Execute page navigation rule
   */
  private async executePageNavigation(rule: InteractionRule, event: PluginInteractionEvent): Promise<void> {
    const targetPage = rule.target.page;
    if (!targetPage) {
      console.warn('[InteractionRuleHandler] Page navigation rule missing target page');
      return;
    }

    eventBus.emitTyped({
      type: 'dashboard:page-changed',
      currentPageId: targetPage,
      pageTitle: targetPage
    });
  }

  /**
   * Execute data sync rule
   */
  private async executeDataSync(rule: InteractionRule, event: PluginInteractionEvent): Promise<void> {
    const targetPlugin = rule.target.plugin;
    if (!targetPlugin) {
      console.warn('[InteractionRuleHandler] Data sync rule missing target plugin');
      return;
    }

    const targetInstance = renderEngine.getInstance(targetPlugin);
    if (targetInstance && typeof targetInstance.update === 'function') {
      await targetInstance.update(event.data);
    }
  }

  /**
   * Execute state sharing rule
   */
  private async executeStateSharing(rule: InteractionRule, event: PluginInteractionEvent): Promise<void> {
    const stateKey = rule.target.stateKey || `${rule.source.plugin}_${rule.source.event}`;
    
    // Store state
    this.stateStore.set(stateKey, event.data);
    
    // If persist is enabled, could store in localStorage
    if (rule.persist) {
      try {
        localStorage.setItem(`interaction_state_${stateKey}`, JSON.stringify(event.data));
      } catch (error) {
        console.warn('[InteractionRuleHandler] Failed to persist state:', error);
      }
    }
    
    // Notify target plugins if specified
    if (rule.target.plugin) {
      const targetInstance = renderEngine.getInstance(rule.target.plugin);
      if (targetInstance && typeof targetInstance.onStateUpdate === 'function') {
        await targetInstance.onStateUpdate(stateKey, event.data);
      }
    }
  }

  /**
   * Execute event forwarding rule
   */
  private async executeEventForwarding(rule: InteractionRule, event: PluginInteractionEvent): Promise<void> {
    const targetEvent = rule.target.event || event.interactionType;
    const targetPlugin = rule.target.plugin;
    
    if (targetPlugin) {
      // Forward to specific plugin
      eventBus.emitTyped({
        type: 'plugin:interaction',
        pluginId: targetPlugin,
        interactionType: targetEvent as any,
        data: event.data,
        elementId: event.elementId,
        coordinates: event.coordinates
      });
    } else {
      // Broadcast to all plugins
      eventBus.emitTyped({
        type: 'plugin:interaction',
        pluginId: '*', // Wildcard for all plugins
        interactionType: targetEvent as any,
        data: event.data
      });
    }
  }

  /**
   * Get shared state
   */
  getSharedState(stateKey: string): any {
    return this.stateStore.get(stateKey);
  }

  /**
   * Get nested value from object
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.unsubscribeFunctions.forEach(unsub => unsub());
    this.unsubscribeFunctions = [];
    this.globalRules = [];
    this.pageRules.clear();
    this.stateStore.clear();
  }
}

export const interactionRuleHandler = InteractionRuleHandler.getInstance();
```

### 2.3 集成到 DashboardViewer

```typescript
// 在 src/components/DashboardViewer.vue 中添加

import { interactionRuleHandler } from '@/core/interaction/InteractionRuleHandler';

// 在加载dashboard时注册规则
watch(() => dashboard.value, (newDashboard) => {
  if (newDashboard) {
    // Register global rules
    if (newDashboard.globalInteractions) {
      interactionRuleHandler.registerGlobalRules(newDashboard.globalInteractions);
    }
    
    // Register page rules
    newDashboard.pages?.forEach(page => {
      if (page.interactions) {
        interactionRuleHandler.registerPageRules(page.id, page.interactions);
      }
    });
  }
});
```

---

## 三、插件接口扩展

### 3.1 扩展 BasePlugin 接口

为了支持 filter 和 highlight 等操作，插件可以实现以下方法：

```typescript
// 在 src/plugins/base/BasePlugin.ts 中添加（可选方法）

export abstract class BasePlugin {
  // ... existing code ...
  
  /**
   * Filter data (optional - plugins can implement if they support filtering)
   */
  filter?(filterParams: Record<string, any>): Promise<void> | void {
    // Default implementation: broadcast filter event
    this.broadcastToPlugins('filter', filterParams, { scope: 'dashboard' });
  }

  /**
   * Highlight data (optional - plugins can implement if they support highlighting)
   */
  highlight?(highlightParams: Record<string, any>): Promise<void> | void {
    // Default implementation: broadcast highlight event
    this.broadcastToPlugins('highlight', highlightParams, { scope: 'dashboard' });
  }

  /**
   * Handle state update (for state sharing)
   */
  onStateUpdate?(stateKey: string, state: any): Promise<void> | void {
    // Default: do nothing
  }
}
```

### 3.2 ECharts 插件示例实现

```typescript
// 在 src/plugins/presentation/echarts-plugin/src/index.ts 中添加

export default class EchartsPlugin extends BasePresentationPlugin {
  // ... existing code ...
  
  /**
   * Filter chart data
   */
  async filter(filterParams: Record<string, any>): Promise<void> {
    const currentData = this.getData();
    if (!currentData) return;
    
    // Apply filter based on parameters
    // Example: filterParams = { field: 'category', value: 'electronics' }
    const filteredData = this.applyFilter(currentData, filterParams);
    
    // Update chart with filtered data
    await this.update(filteredData);
  }

  /**
   * Highlight chart data
   */
  async highlight(highlightParams: Record<string, any>): Promise<void> {
    // Example: highlightParams = { field: 'category', value: 'electronics' }
    // Highlight specific series or data points
    if (this.chart) {
      // ECharts highlight API
      this.chart.dispatchAction({
        type: 'highlight',
        dataIndex: this.findDataIndex(highlightParams)
      });
    }
  }

  private applyFilter(data: UnifiedDataSet, filterParams: Record<string, any>): UnifiedDataSet {
    // Implement filtering logic
    // This is a simplified example
    if (!data.data || !Array.isArray(data.data)) {
      return data;
    }
    
    const filtered = data.data.filter(point => {
      const fieldValue = this.getNestedValue(point.value, filterParams.field);
      return fieldValue === filterParams.value;
    });
    
    return {
      ...data,
      data: filtered
    };
  }

  private findDataIndex(highlightParams: Record<string, any>): number {
    // Find data index based on highlight parameters
    // Implementation depends on chart structure
    return 0;
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }
}
```

---

## 四、使用示例

### 4.1 插件级别交互配置

```json
{
  "plugins": [
    {
      "id": "chart-1",
      "pluginId": "echarts",
      "interactions": {
        "onClick": {
          "type": "filter",
          "target": "table-1",
          "parameters": {
            "field": "category",
            "value": "${clickedData.category}"
          }
        }
      }
    },
    {
      "id": "table-1",
      "pluginId": "table"
    }
  ]
}
```

### 4.2 全局交互规则

```json
{
  "globalInteractions": [
    {
      "id": "rule-1",
      "type": "dataSync",
      "source": {
        "plugin": "chart-1",
        "event": "click"
      },
      "target": {
        "plugin": "table-1"
      },
      "conditions": [
        {
          "field": "data.category",
          "operator": "equals",
          "value": "electronics"
        }
      ]
    }
  ]
}
```

---

## 五、实施步骤

### 阶段一：基础实现（v0.2.0）
1. ✅ 创建 `PluginInteractionHandler`
2. ✅ 实现基础动作（filter, highlight, navigate）
3. ✅ 集成到 `PluginRenderer`
4. ✅ 扩展插件接口（可选方法）

### 阶段二：规则处理器（v0.3.0）
1. ✅ 创建 `InteractionRuleHandler`
2. ✅ 实现规则类型（pageNavigation, dataSync, stateSharing, eventForwarding）
3. ✅ 集成到 `DashboardViewer`
4. ✅ 添加条件判断

### 阶段三：高级功能（v0.4.0+）
1. ⚠️ 实现高级动作（modal, api-call, dataRefresh）
2. ⚠️ 跨页面交互
3. ⚠️ 状态持久化
4. ⚠️ 表达式引擎集成（用于条件判断）

---

## 六、测试建议

### 6.1 单元测试

```typescript
// src/core/interaction/__tests__/PluginInteractionHandler.test.ts

describe('PluginInteractionHandler', () => {
  it('should execute filter action', async () => {
    // Test filter action execution
  });
  
  it('should execute highlight action', async () => {
    // Test highlight action execution
  });
  
  it('should resolve template parameters', () => {
    // Test parameter resolution with ${} syntax
  });
});
```

### 6.2 集成测试

```typescript
// src/core/interaction/__tests__/InteractionRuleHandler.test.ts

describe('InteractionRuleHandler', () => {
  it('should match and execute rules', async () => {
    // Test rule matching and execution
  });
  
  it('should evaluate conditions', () => {
    // Test condition evaluation
  });
  
  it('should handle state sharing', () => {
    // Test state sharing functionality
  });
});
```

---

## 七、注意事项

1. **性能考虑**：交互处理应该是异步的，避免阻塞主线程
2. **错误处理**：所有动作执行都应该有错误处理
3. **向后兼容**：现有插件不需要修改即可使用基础功能
4. **可扩展性**：插件可以实现自定义的 filter/highlight 逻辑
5. **类型安全**：使用 TypeScript 确保类型安全

---

## 八、总结

这个实现计划提供了：

1. ✅ **插件级别交互配置处理** - 让插件可以配置交互行为
2. ✅ **交互规则处理器** - 支持全局和页面级别的规则
3. ✅ **基础交互动作** - filter, highlight, navigate 等
4. ✅ **可扩展架构** - 插件可以实现自定义逻辑

**建议：**
- v0.1.0：可以延后，使用现有的事件总线机制
- v0.2.0：实现插件级别交互配置处理（第一阶段）
- v0.3.0：实现交互规则处理器（第二阶段）
