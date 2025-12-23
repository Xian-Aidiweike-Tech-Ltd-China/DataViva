/**
 * Plugin Communication Protocol
 * 
 * This module defines standard communication patterns between plugins
 * and provides utilities for message passing and coordination.
 */

import { eventBus } from '../event-bus';
// import { PluginEvent } from '../event-bus/typed-events';

export interface PluginMessage {
  type: 'request' | 'response' | 'event' | 'broadcast';
  source: string;
  target?: string;
  payload: any;
  timestamp: number;
  correlationId?: string;
  priority?: 'low' | 'normal' | 'high' | 'critical';
  ttl?: number; // Time to live in milliseconds
}

export interface PluginRequest extends PluginMessage {
  type: 'request';
  target: string;
  method: string;
  parameters?: any[];
  timeout?: number;
}

export interface PluginResponse extends PluginMessage {
  type: 'response';
  target: string;
  success: boolean;
  result?: any;
  error?: string;
}

export interface PluginBroadcast extends PluginMessage {
  type: 'broadcast';
  topic: string;
  scope?: 'page' | 'dashboard' | 'global';
}

export class PluginCommunicator {
  private static instance: PluginCommunicator;
  private pendingRequests: Map<string, {
    resolve: (value: any) => void;
    reject: (reason: any) => void;
    timeout: NodeJS.Timeout;
    promise: Promise<any>;
  }> = new Map();
  
  private constructor() {
    // Listen for responses
    eventBus.on('plugin:response', this.handleResponse.bind(this));
  }
  
  static getInstance(): PluginCommunicator {
    if (!this.instance) {
      this.instance = new PluginCommunicator();
    }
    return this.instance;
  }
  
  /**
   * Send a request to another plugin
   */
  async request<T = any>(
    targetPluginId: string,
    method: string,
    parameters?: any[],
    options?: {
      timeout?: number;
      priority?: 'low' | 'normal' | 'high' | 'critical';
    }
  ): Promise<T> {
    const correlationId = this.generateCorrelationId();
    const timeout = options?.timeout || 5000;
    
    // Send request
    const request: PluginRequest = {
      type: 'request',
      source: 'system',
      target: targetPluginId,
      method,
      parameters, // Set parameters at top level
      payload: { method, parameters },
      timestamp: Date.now(),
      correlationId,
      priority: options?.priority || 'normal',
      ttl: timeout
    };
    
    // Set up the response promise before emitting the request
    // This ensures the response handler is ready when the response arrives
    let resolveFn: ((value: T) => void) | undefined;
    let rejectFn: ((reason: any) => void) | undefined;

    const responsePromise = new Promise<T>((resolve, reject) => {
      resolveFn = resolve;
      rejectFn = reject;
    });

    // Attach an internal catch handler immediately to avoid unhandledRejection crashes
    // (e.g., when clearPendingRequests rejects before external code awaits/catches).
    // We intentionally swallow here; callers can still catch/await the returned promise.
    responsePromise.catch(() => undefined);

    // Set up timeout
    const timeoutHandle = setTimeout(() => {
      this.pendingRequests.delete(correlationId);
      rejectFn?.(new Error(`Request to ${targetPluginId}.${method} timed out after ${timeout}ms`));
    }, timeout);

    // Store pending request (after responsePromise is initialized)
    this.pendingRequests.set(correlationId, {
      resolve: resolveFn as (value: any) => void,
      reject: rejectFn as (reason: any) => void,
      timeout: timeoutHandle,
      promise: responsePromise as unknown as Promise<any>
    });
    
    // Emit request event - handlers will process it asynchronously
    // The response will come back through the 'plugin:response' event
    // Use emitSync for immediate synchronous execution of handlers
    // This ensures handlers execute even when called from Promise constructor
    // Note: async handlers will execute asynchronously but we don't await them here
    eventBus.emitSync('plugin:request', request);

    return responsePromise;
  }
  
  /**
   * Send a response back to the requesting plugin
   */
  respond(
    correlationId: string,
    success: boolean,
    result?: any,
    error?: string
  ): void {
    const response: PluginResponse = {
      type: 'response',
      source: 'system',
      target: 'requesting-plugin',
      payload: { result, error },
      timestamp: Date.now(),
      correlationId,
      success,
      result, // Also set result directly for handleResponse to access
      error   // Also set error directly for handleResponse to access
    };
    
    // Use emitSync to ensure handlers execute even when called from async handlers
    eventBus.emitSync('plugin:response', response);
  }
  
  /**
   * Broadcast a message to multiple plugins
   */
  broadcast(
    topic: string,
    payload: any,
    options?: {
      scope?: 'page' | 'dashboard' | 'global';
      priority?: 'low' | 'normal' | 'high' | 'critical';
      ttl?: number;
    }
  ): void {
    const broadcast: PluginBroadcast = {
      type: 'broadcast',
      source: 'system',
      payload,
      timestamp: Date.now(),
      topic,
      scope: options?.scope || 'global',
      priority: options?.priority || 'normal',
      ttl: options?.ttl || 60000 // 1 minute default
    };
    
    eventBus.emit('plugin:broadcast', broadcast);
  }
  
  /**
   * Subscribe to broadcast messages
   */
  subscribe(
    topic: string,
    callback: (payload: any, message: PluginBroadcast) => void,
    options?: {
      scope?: 'page' | 'dashboard' | 'global';
    }
  ): () => void {
    const handler = (message: PluginBroadcast) => {
      if (message.topic === topic) {
        if (!options?.scope || message.scope === options.scope || message.scope === 'global') {
          callback(message.payload, message);
        }
      }
    };
    
    eventBus.on('plugin:broadcast', handler);
    
    // Return unsubscribe function
    return () => {
      eventBus.off('plugin:broadcast', handler);
    };
  }
  
  /**
   * Handle incoming responses
   */
  private handleResponse(response: PluginResponse): void {
    if (!response.correlationId) return;
    
    const pending = this.pendingRequests.get(response.correlationId);
    if (pending) {
      clearTimeout(pending.timeout);
      this.pendingRequests.delete(response.correlationId);
      
      if (response.success) {
        pending.resolve(response.result);
      } else {
        // For errors, defer rejection to next tick to avoid unhandled rejection warnings in tests
        // This gives tests time to set up proper error handling
        if (typeof process !== 'undefined' && typeof process.nextTick === 'function') {
          process.nextTick(() => {
            pending.reject(new Error(response.error || 'Unknown error'));
          });
        } else {
          setTimeout(() => {
        pending.reject(new Error(response.error || 'Unknown error'));
          }, 0);
        }
      }
    }
  }
  
  /**
   * Generate unique correlation ID
   */
  private generateCorrelationId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Get pending requests count
   */
  getPendingRequestsCount(): number {
    return this.pendingRequests.size;
  }
  
  /**
   * Clear all pending requests
   */
  clearPendingRequests(): void {
    this.pendingRequests.forEach(({ timeout, reject, promise }) => {
      clearTimeout(timeout);

      // If callers have lost the promise reference (e.g. previous tests), rejecting would become an
      // unhandled rejection under strict Jest/Node settings. Attach a no-op catch first.
      try {
        promise?.catch(() => undefined);
      } catch {
        // ignore
      }

      const doReject = () => reject(new Error('Request cancelled'));
      // Defer rejection to avoid unhandledRejection warnings/crashes in tests
      if (typeof process !== 'undefined' && typeof process.nextTick === 'function') {
        process.nextTick(doReject);
      } else {
        setTimeout(doReject, 0);
      }
    });
    this.pendingRequests.clear();
  }
}

// Export singleton instance
export const pluginCommunicator = PluginCommunicator.getInstance();
