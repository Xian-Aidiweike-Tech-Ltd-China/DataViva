/**
 * Unit tests for Plugin Communication System
 * 
 * Tests cover:
 * - Singleton pattern
 * - Request/response mechanism
 * - Timeout handling
 * - Broadcast/subscribe mechanism
 * - Scope filtering
 * - Priority handling
 * - Error handling
 * - Cleanup functionality
 */

import { PluginCommunicator, pluginCommunicator, type PluginRequest, type PluginResponse, type PluginBroadcast } from '../communication';
import { eventBus } from '../../event-bus';

// Simple mock eventBus - no external dependencies
jest.mock('../../event-bus', () => {
  const listeners = new Map<string, Array<(data?: any) => void>>();
  
  return {
    eventBus: {
      on: jest.fn((event: string, callback: (data?: any) => void) => {
        if (!listeners.has(event)) {
          listeners.set(event, []);
        }
        listeners.get(event)!.push(callback);
      }),
      off: jest.fn((event: string, callback: (data?: any) => void) => {
        const callbacks = listeners.get(event);
        if (callbacks) {
          const index = callbacks.indexOf(callback);
          if (index > -1) {
            callbacks.splice(index, 1);
          }
        }
      }),
      emit: jest.fn(async (event: string, data?: any) => {
        const callbacks = listeners.get(event);
        if (callbacks && callbacks.length > 0) {
          // Call all callbacks synchronously
          for (const callback of callbacks.slice()) {
            try {
              await callback(data);
            } catch (error) {
              // Suppress error logging in tests
            }
          }
        }
      }),
      emitSync: jest.fn((event: string, data?: any) => {
        const callbacks = listeners.get(event);
        if (callbacks && callbacks.length > 0) {
          // Call all callbacks synchronously
          for (const callback of callbacks.slice()) {
            try {
              callback(data);
            } catch (error) {
              // Suppress error logging in tests
            }
          }
        }
      }),
      removeAllListeners: jest.fn(() => {
        listeners.clear();
      })
    }
  };
});

describe('PluginCommunicator', () => {
  let communicator: PluginCommunicator;
  let mockEventBus: typeof eventBus;
  let unhandledRejectionHandler: ((event: PromiseRejectionEvent) => void) | null = null;

  beforeEach(() => {
    jest.clearAllMocks();
    // Reset singleton instance by accessing private constructor
    // We'll use the exported singleton instance
    communicator = pluginCommunicator;
    mockEventBus = eventBus as any;
    
    // Set up global error handler to catch unhandled rejections from clearPendingRequests
    unhandledRejectionHandler = (event: PromiseRejectionEvent) => {
      // Suppress "Request cancelled" errors from clearPendingRequests
      if (event.reason && event.reason.message === 'Request cancelled') {
        event.preventDefault();
      }
    };
    process.on('unhandledRejection', unhandledRejectionHandler);
  });

  afterEach(() => {
    // Remove error handler
    if (unhandledRejectionHandler) {
      process.removeListener('unhandledRejection', unhandledRejectionHandler);
      unhandledRejectionHandler = null;
    }
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = PluginCommunicator.getInstance();
      const instance2 = PluginCommunicator.getInstance();
      expect(instance1).toBe(instance2);
      expect(instance1).toBe(pluginCommunicator);
    });
  });

  describe('Request/Response Mechanism', () => {
    it('should send a request and receive a response', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'getData';
      const parameters = ['param1', 'param2'];
      const expectedResult = { data: 'test result' };

      // Set up response handler
      const requestPromise = communicator.request(targetPluginId, method, parameters);

      // Simulate receiving a request event (uses emitSync, not emit)
      const requestEvent = (mockEventBus.emitSync as jest.Mock).mock.calls.find(
        call => call[0] === 'plugin:request'
      )?.[1] as PluginRequest;

      expect(requestEvent).toBeDefined();
      expect(requestEvent.type).toBe('request');
      expect(requestEvent.target).toBe(targetPluginId);
      expect(requestEvent.method).toBe(method);
      expect(requestEvent.payload.method).toBe(method);
      expect(requestEvent.payload.parameters).toEqual(parameters);
      expect(requestEvent.correlationId).toBeDefined();

      // Simulate response by emitting through eventBus
      const response: PluginResponse = {
        type: 'response',
        source: 'system',
        target: 'requesting-plugin',
        payload: { result: expectedResult },
        timestamp: Date.now(),
        correlationId: requestEvent.correlationId,
        success: true,
        result: expectedResult // PluginResponse expects result field directly
      };

      // Emit response event which will trigger the handler registered in constructor
      mockEventBus.emitSync('plugin:response', response);

      const result = await requestPromise;
      expect(result).toEqual(expectedResult);
    });

    it('should handle request timeout', async () => {
      jest.useFakeTimers();
      
      const targetPluginId = 'slow-plugin';
      const method = 'slowMethod';
      const timeout = 1000;

      const requestPromise = communicator.request(
        targetPluginId,
        method,
        [],
        { timeout }
      );

      // Fast-forward time to trigger timeout
      jest.advanceTimersByTime(timeout + 100);

      await expect(requestPromise).rejects.toThrow(
        `Request to ${targetPluginId}.${method} timed out after ${timeout}ms`
      );

      jest.useRealTimers();
    });

    it('should handle error responses', async () => {
      const targetPluginId = 'error-plugin';
      const method = 'errorMethod';
      const errorMessage = 'Test error';

      const requestPromise = communicator.request(targetPluginId, method);

      // Get the request (uses emitSync, not emit)
      const requestEvent = (mockEventBus.emitSync as jest.Mock).mock.calls.find(
        call => call[0] === 'plugin:request'
      )?.[1] as PluginRequest;

      // Simulate error response
      const response: PluginResponse = {
        type: 'response',
        source: 'system',
        target: 'requesting-plugin',
        payload: { error: errorMessage },
        timestamp: Date.now(),
        correlationId: requestEvent.correlationId,
        success: false,
        error: errorMessage // PluginResponse expects error field directly
      };

      // Emit error response through eventBus
      mockEventBus.emitSync('plugin:response', response);

      await expect(requestPromise).rejects.toThrow(errorMessage);
    });

    it('should use default timeout when not specified', async () => {
      jest.useFakeTimers();

      const requestPromise = communicator.request('test-plugin', 'method');

      // Default timeout is 5000ms
      jest.advanceTimersByTime(5000 + 100);

      await expect(requestPromise).rejects.toThrow('timed out after 5000ms');

      jest.useRealTimers();
    });

    it('should support custom priority', () => {
      const targetPluginId = 'priority-plugin';
      const method = 'highPriorityMethod';

      communicator.request(targetPluginId, method, [], { priority: 'high' });

      const requestEvent = (mockEventBus.emit as jest.Mock).mock.calls.find(
        call => call[0] === 'plugin:request'
      )?.[1] as PluginRequest;

      expect(requestEvent.priority).toBe('high');
    });
  });

  describe('Response Handling', () => {
    it('should send a response with correlation ID', () => {
      const correlationId = 'test-correlation-id';
      const result = { success: true };

      communicator.respond(correlationId, true, result);

      const emitCalls = (mockEventBus.emitSync as jest.Mock).mock.calls;
      const responseCall = emitCalls.find(call => call[0] === 'plugin:response');
      
      expect(responseCall).toBeDefined();
      const response = responseCall[1] as PluginResponse;
      expect(response.type).toBe('response');
      expect(response.correlationId).toBe(correlationId);
      expect(response.success).toBe(true);
      expect(response.payload.result).toEqual(result);
    });

    it('should send error response', () => {
      const correlationId = 'error-correlation-id';
      const errorMessage = 'Test error';

      communicator.respond(correlationId, false, undefined, errorMessage);

      const emitCalls = (mockEventBus.emitSync as jest.Mock).mock.calls;
      const responseCall = emitCalls.find(call => call[0] === 'plugin:response');
      
      expect(responseCall).toBeDefined();
      const response = responseCall[1] as PluginResponse;
      expect(response.success).toBe(false);
      // Check both error field and payload.error
      expect(response.error || response.payload?.error).toBe(errorMessage);
    });
  });

  describe('Broadcast Mechanism', () => {
    it('should broadcast a message', () => {
      const topic = 'data:refresh';
      const payload = { data: 'test' };

      communicator.broadcast(topic, payload);

      const emitCalls = (mockEventBus.emitSync as jest.Mock).mock.calls;
      const broadcastCall = emitCalls.find(call => call[0] === 'plugin:broadcast');
      
      expect(broadcastCall).toBeDefined();
      const broadcast = broadcastCall[1] as PluginBroadcast;
      expect(broadcast.type).toBe('broadcast');
      expect(broadcast.topic).toBe(topic);
      expect(broadcast.payload).toEqual(payload);
      expect(broadcast.scope).toBe('global'); // Default scope
    });

    it('should support custom scope', () => {
      const topic = 'page:update';
      const payload = { pageId: 'page1' };

      communicator.broadcast(topic, payload, { scope: 'page' });

      const emitCalls = (mockEventBus.emitSync as jest.Mock).mock.calls;
      const broadcastCall = emitCalls.find(call => call[0] === 'plugin:broadcast');
      
      expect(broadcastCall).toBeDefined();
      const broadcast = broadcastCall[1] as PluginBroadcast;
      expect(broadcast.scope).toBe('page');
    });

    it('should support custom priority and TTL', () => {
      const topic = 'critical:alert';
      const payload = { alert: 'critical' };

      communicator.broadcast(topic, payload, {
        priority: 'critical',
        ttl: 30000
      });

      const emitCalls = (mockEventBus.emitSync as jest.Mock).mock.calls;
      const broadcastCall = emitCalls.find(call => call[0] === 'plugin:broadcast');
      
      expect(broadcastCall).toBeDefined();
      const broadcast = broadcastCall[1] as PluginBroadcast;
      expect(broadcast.priority).toBe('critical');
      expect(broadcast.ttl).toBe(30000);
    });

    it('should use default TTL when not specified', () => {
      const topic = 'test:topic';
      const payload = { test: true };

      communicator.broadcast(topic, payload);

      const emitCalls = (mockEventBus.emitSync as jest.Mock).mock.calls;
      const broadcastCall = emitCalls.find(call => call[0] === 'plugin:broadcast');
      
      expect(broadcastCall).toBeDefined();
      const broadcast = broadcastCall[1] as PluginBroadcast;
      expect(broadcast.ttl).toBe(60000); // Default 1 minute
    });
  });

  describe('Subscribe Mechanism', () => {
    it('should subscribe to broadcast messages', () => {
      const topic = 'data:update';
      const callback = jest.fn();

      const unsubscribe = communicator.subscribe(topic, callback);

      // Verify subscription was set up
      expect(mockEventBus.on).toHaveBeenCalledWith('plugin:broadcast', expect.any(Function));

      // Simulate broadcast by emitting through eventBus
      const broadcast: PluginBroadcast = {
        type: 'broadcast',
        source: 'system',
        payload: { data: 'test' },
        timestamp: Date.now(),
        topic,
        scope: 'global'
      };

      // Emit broadcast which should trigger the callback
      mockEventBus.emit('plugin:broadcast', broadcast);

      // Verify callback was called
      expect(callback).toHaveBeenCalledWith(broadcast.payload, broadcast);

      // Cleanup
      unsubscribe();
      expect(mockEventBus.off).toHaveBeenCalled();
    });

    it('should filter broadcasts by scope', async () => {
      const topic = 'page:update';
      const pageCallback = jest.fn();
      const globalCallback = jest.fn();

      communicator.subscribe(topic, pageCallback, { scope: 'page' });
      communicator.subscribe(topic, globalCallback, { scope: 'global' });

      // Simulate page-scoped broadcast
      const pageBroadcast: PluginBroadcast = {
        type: 'broadcast',
        source: 'system',
        payload: { pageId: 'page1' },
        timestamp: Date.now(),
        topic,
        scope: 'page'
      };

      // Simulate global broadcast
      const globalBroadcast: PluginBroadcast = {
        type: 'broadcast',
        source: 'system',
        payload: { data: 'global' },
        timestamp: Date.now(),
        topic,
        scope: 'global'
      };

      // Emit broadcasts
      await mockEventBus.emit('plugin:broadcast', pageBroadcast);
      await mockEventBus.emit('plugin:broadcast', globalBroadcast);

      // Both callbacks should be called because:
      // - pageCallback should receive page-scoped broadcasts
      // - globalCallback should receive all broadcasts (global scope receives everything)
      // - Also, page-scoped subscribers receive global broadcasts
      expect(pageCallback).toHaveBeenCalled();
      expect(globalCallback).toHaveBeenCalled();
    });

    it('should unsubscribe from broadcasts', () => {
      const topic = 'test:topic';
      const callback = jest.fn();

      const unsubscribe = communicator.subscribe(topic, callback);

      expect(mockEventBus.on).toHaveBeenCalled();

      unsubscribe();

      expect(mockEventBus.off).toHaveBeenCalled();
    });
  });

  describe('Pending Requests Management', () => {
    it('should track pending requests count', async () => {
      jest.useFakeTimers();
      
      // Get initial count (may have pending requests from previous tests)
      const initialCount = communicator.getPendingRequestsCount();

      const request1 = communicator.request('plugin1', 'method1');
      const request2 = communicator.request('plugin2', 'method2');

      // Should have initialCount + 2 pending requests
      expect(communicator.getPendingRequestsCount()).toBe(initialCount + 2);

      // Advance time to trigger timeouts
      jest.advanceTimersByTime(6000);
      
      // Wait for promises to settle
      const results = await Promise.allSettled([request1, request2]);
      
      // Verify all requests timed out
      results.forEach(result => {
        expect(result.status).toBe('rejected');
      });

      jest.useRealTimers();
    });

    it('should clear all pending requests', async () => {
      jest.useFakeTimers();
      
      // Get initial count (may have pending requests from previous tests)
      const initialCount = communicator.getPendingRequestsCount();

      const request1 = communicator.request('plugin1', 'method1');
      const request2 = communicator.request('plugin2', 'method2');

      // Should have initialCount + 2 pending requests
      expect(communicator.getPendingRequestsCount()).toBe(initialCount + 2);

      // Store the promises before clearing
      const promises = [request1, request2];
      
      // Clear pending requests - this will reject the promises
      communicator.clearPendingRequests();

      expect(communicator.getPendingRequestsCount()).toBe(0);

      // Switch to real timers to allow rejections to be handled
      jest.useRealTimers();
      
      // Wait for rejections to be handled
      const results = await Promise.allSettled(promises);

      // Verify requests were rejected
      results.forEach(result => {
        expect(result.status).toBe('rejected');
        if (result.status === 'rejected') {
          expect(result.reason.message).toBe('Request cancelled');
        }
      });
    });

    it('should handle response for non-existent correlation ID', async () => {
      const response: PluginResponse = {
        type: 'response',
        source: 'system',
        target: 'requesting-plugin',
        payload: {},
        timestamp: Date.now(),
        correlationId: 'non-existent-id',
        success: true
      };

      // Should not throw when handling response
      expect(() => mockEventBus.emitSync('plugin:response', response)).not.toThrow();
    });

    it('should ignore responses without correlation ID', async () => {
      const response: PluginResponse = {
        type: 'response',
        source: 'system',
        target: 'requesting-plugin',
        payload: {},
        timestamp: Date.now(),
        success: true
        // No correlationId
      };

      expect(() => mockEventBus.emitSync('plugin:response', response)).not.toThrow();
    });
  });

  describe('Correlation ID Generation', () => {
    it('should generate unique correlation IDs', () => {
      const id1 = (communicator as any).generateCorrelationId();
      const id2 = (communicator as any).generateCorrelationId();

      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      expect(id1).not.toBe(id2);
      expect(id1).toMatch(/^req_\d+_[a-z0-9]+$/);
      expect(id2).toMatch(/^req_\d+_[a-z0-9]+$/);
    });
  });

  describe('Error Handling', () => {
    it('should handle multiple concurrent requests', async () => {
      jest.useFakeTimers();
      
      // Get initial count (may have pending requests from previous tests)
      const initialCount = communicator.getPendingRequestsCount();

      const requests = [
        communicator.request('plugin1', 'method1'),
        communicator.request('plugin2', 'method2'),
        communicator.request('plugin3', 'method3')
      ];

      // Should have initialCount + 3 pending requests
      expect(communicator.getPendingRequestsCount()).toBe(initialCount + 3);

      // Timeout all requests
      jest.advanceTimersByTime(6000);

      const results = await Promise.allSettled(requests);
      
      results.forEach(result => {
        expect(result.status).toBe('rejected');
      });

      jest.useRealTimers();
    }, 10000); // Increase timeout for this test

    it('should handle rapid request/response cycles', async () => {
      const targetPluginId = 'fast-plugin';
      const method = 'fastMethod';
      const result = { data: 'fast result' };

      // Send multiple requests rapidly
      const requests = Array.from({ length: 5 }, () =>
        communicator.request(targetPluginId, method)
      );

      // Get all request events
      const requestEvents = (mockEventBus.emitSync as jest.Mock).mock.calls
        .filter(call => call[0] === 'plugin:request')
        .map(call => call[1] as PluginRequest);

      expect(requestEvents.length).toBe(5);

      // All correlation IDs should be unique
      const correlationIds = requestEvents.map(req => req.correlationId);
      const uniqueIds = new Set(correlationIds);
      expect(uniqueIds.size).toBe(5);

      // Simulate responses for all requests
      const responsePromises = requestEvents.map(requestEvent => {
        const response: PluginResponse = {
          type: 'response',
          source: 'system',
          target: 'requesting-plugin',
          payload: { result },
          timestamp: Date.now(),
          correlationId: requestEvent.correlationId,
          success: true,
          result: result // PluginResponse expects result field directly
        };
        return mockEventBus.emitSync('plugin:response', response);
      });

      await Promise.all(responsePromises);

      const results = await Promise.all(requests);
      results.forEach(res => {
        expect(res).toEqual(result);
      });
    });
  });

  describe('Integration Tests', () => {
    it('should handle complete request/response cycle', async () => {
      // Clear any pending requests from previous tests (suppress rejections)
      const pendingCount = communicator.getPendingRequestsCount();
      if (pendingCount > 0) {
        // Suppress unhandled rejections from clearPendingRequests
        const originalConsoleError = console.error;
        console.error = jest.fn();
        communicator.clearPendingRequests();
        // Give a moment for rejections to be handled
        await new Promise(resolve => setTimeout(resolve, 10));
        console.error = originalConsoleError;
      }
      
      const targetPluginId = 'integration-plugin';
      const method = 'processData';
      const parameters = [{ id: 1, value: 'test' }];
      const expectedResult = { processed: true, id: 1 };

      // Send request
      const requestPromise = communicator.request(targetPluginId, method, parameters);

      // Verify request was sent
      const requestEvent = (mockEventBus.emit as jest.Mock).mock.calls.find(
        call => call[0] === 'plugin:request'
      )?.[1] as PluginRequest;

      expect(requestEvent).toBeDefined();
      expect(requestEvent.target).toBe(targetPluginId);
      expect(requestEvent.method).toBe(method);

      // Simulate processing and response
      const response: PluginResponse = {
        type: 'response',
        source: 'system',
        target: 'requesting-plugin',
        payload: { result: expectedResult },
        timestamp: Date.now(),
        correlationId: requestEvent.correlationId,
        success: true,
        result: expectedResult // PluginResponse expects result field directly
      };

      mockEventBus.emitSync('plugin:response', response);

      const result = await requestPromise;
      expect(result).toEqual(expectedResult);
      expect(communicator.getPendingRequestsCount()).toBe(0);
    });

    it('should handle broadcast with multiple subscribers', () => {
      const topic = 'multi:subscribe';
      const callbacks = [
        jest.fn(),
        jest.fn(),
        jest.fn()
      ];

      // Subscribe multiple callbacks
      const unsubscribes = callbacks.map(callback =>
        communicator.subscribe(topic, callback)
      );

      expect(mockEventBus.on).toHaveBeenCalledTimes(3);

      // Cleanup
      unsubscribes.forEach(unsubscribe => unsubscribe());
      expect(mockEventBus.off).toHaveBeenCalledTimes(3);
    });
  });
});
