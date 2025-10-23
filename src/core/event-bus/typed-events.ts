/**
 * Typed Event System
 * 
 * This defines strongly typed events for the plugin system,
 * ensuring type safety and better developer experience.
 */

import { UnifiedDataSet } from '@/types/data-protocol';

// Base event interface
export interface BaseEvent {
  timestamp: number;
  source: string;
  correlationId?: string;
}

// Data-related events
export interface DataUpdatedEvent extends BaseEvent {
  type: 'data:updated';
  pluginId: string;
  data: UnifiedDataSet;
  previousData?: UnifiedDataSet;
}

export interface DataRequestedEvent extends BaseEvent {
  type: 'data:requested';
  pluginId: string;
  dataSource: string;
  parameters?: Record<string, any>;
}

export interface DataErrorEvent extends BaseEvent {
  type: 'data:error';
  pluginId: string;
  error: Error;
  context?: any;
}

// Plugin lifecycle events
export interface PluginLoadedEvent extends BaseEvent {
  type: 'plugin:loaded';
  pluginId: string;
  pluginType: string;
  version: string;
}

export interface PluginUnloadedEvent extends BaseEvent {
  type: 'plugin:unloaded';
  pluginId: string;
  reason?: string;
}

export interface PluginErrorEvent extends BaseEvent {
  type: 'plugin:error';
  pluginId: string;
  error: Error;
  context?: any;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

// UI interaction events
export interface PluginResizeEvent extends BaseEvent {
  type: 'plugin:resize';
  pluginId: string;
  dimensions: {
    width: number;
    height: number;
    x: number;
    y: number;
  };
}

export interface PluginInteractionEvent extends BaseEvent {
  type: 'plugin:interaction';
  pluginId: string;
  interactionType: 'click' | 'hover' | 'select' | 'drag' | 'zoom' | 'pan' | 'input-change' | 'button-click';
  elementId?: string;
  data?: any;
  coordinates?: {
    x: number;
    y: number;
  };
}

// Dashboard events
export interface DashboardPageChangedEvent extends BaseEvent {
  type: 'dashboard:page-changed';
  previousPageId?: string;
  currentPageId: string;
  pageTitle: string;
}

export interface DashboardConfigUpdatedEvent extends BaseEvent {
  type: 'dashboard:config-updated';
  changes: Record<string, any>;
  affectedPlugins: string[];
}

// System events
export interface SystemErrorEvent extends BaseEvent {
  type: 'system:error';
  component: string;
  error: Error;
  context?: any;
}

export interface SystemWarningEvent extends BaseEvent {
  type: 'system:warning';
  component: string;
  message: string;
  context?: any;
}

// Union type for all events
export type PluginEvent = 
  | DataUpdatedEvent
  | DataRequestedEvent
  | DataErrorEvent
  | PluginLoadedEvent
  | PluginUnloadedEvent
  | PluginErrorEvent
  | PluginResizeEvent
  | PluginInteractionEvent
  | DashboardPageChangedEvent
  | DashboardConfigUpdatedEvent
  | SystemErrorEvent
  | SystemWarningEvent;

// Event type mapping for type safety
export type EventTypeMap = {
  'data:updated': DataUpdatedEvent;
  'data:requested': DataRequestedEvent;
  'data:error': DataErrorEvent;
  'plugin:loaded': PluginLoadedEvent;
  'plugin:unloaded': PluginUnloadedEvent;
  'plugin:error': PluginErrorEvent;
  'plugin:resize': PluginResizeEvent;
  'plugin:interaction': PluginInteractionEvent;
  'dashboard:page-changed': DashboardPageChangedEvent;
  'dashboard:config-updated': DashboardConfigUpdatedEvent;
  'system:error': SystemErrorEvent;
  'system:warning': SystemWarningEvent;
};

// Typed event callback
export type TypedEventCallback<T extends PluginEvent = PluginEvent> = (event: T) => void | Promise<void>;

// Event filter interface
export interface EventFilter {
  source?: string;
  pluginId?: string;
  correlationId?: string;
  timestampRange?: {
    start: number;
    end: number;
  };
}
