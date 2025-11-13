/**
 * Plugin Helpers
 * 
 * Collection of helper classes that abstract common plugin concerns.
 * These helpers allow plugin developers to focus only on their core logic.
 */

export { ConfigManager } from './ConfigManager';
export { ReactiveStateManager } from './ReactiveStateManager';
export { DataExtractor } from './DataExtractor';
export { ContainerManager } from './ContainerManager';
export { LifecycleManager } from './LifecycleManager';
export { getNestedValue, setNestedValue, hasNestedValue } from './DataAccessUtils';
export { transformDataForPlugin } from './PluginDataTransformer';
export type { PluginDataFormatConfig, PluginDataMappingConfig } from './PluginDataTransformer';

