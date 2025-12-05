/**
 * Tests for Plugin Communication Protocol
 * 
 * Tests the request/response pattern, broadcast/subscribe mechanism,
 * and error handling in plugin communication.
 */

import { PluginCommunicator, pluginCommunicator, PluginRequest, PluginResponse, PluginBroadcast } from '../communication';
import { eventBus } from '../../event-bus';

describe('PluginCommunicator', () => {
  let communicator: PluginCommunicator;
  let testRequestHandlers: Array<() => void> = [];
  let testBroadcastHandlers: Array<() => void> = [];
  let testResponseHandlers: Array<() => void> = [];
  
  beforeEach(() => {
    // Get fresh instance (singleton)
    communicator = PluginCommunicator.getInstance();
    
    // Clear any pending requests
    communicator.clearPendingRequests();
    
    // Clear test handlers
    testRequestHandlers = [];
    testBroadcastHandlers = [];
    testResponseHandlers = [];
  });
  
  afterEach(() => {
    // Remove only test-specific listeners, preserve PluginCommunicator's handleResponse
    testRequestHandlers.forEach(remove => remove());
    testBroadcastHandlers.forEach(remove => remove());
    testResponseHandlers.forEach(remove => remove());
    
    // Clear pending requests
    communicator.clearPendingRequests();
  });
  
  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = PluginCommunicator.getInstance();
      const instance2 = PluginCommunicator.getInstance();
      expect(instance1).toBe(instance2);
    });
    
    it('should export singleton instance', () => {
      expect(pluginCommunicator).toBeInstanceOf(PluginCommunicator);
      expect(pluginCommunicator).toBe(PluginCommunicator.getInstance());
    });
  });
  
  describe('Request/Response Pattern', () => {
    it('should send request and receive response', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'getData';
      const testData = { value: 123 };
      
      // Set up request handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          // Respond to the request - use setTimeout to ensure async execution
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, testData);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make request
      const result = await communicator.request(targetPluginId, method);
      
      expect(result).toEqual(testData);
    }, 10000);
    
    it('should handle request with parameters', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'processData';
      const parameters = ['param1', 123, { key: 'value' }];
      const testResult = { processed: true };
      
      // Set up request handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          expect(request.parameters).toEqual(parameters);
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, testResult);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make request
      const result = await communicator.request(targetPluginId, method, parameters);
      
      expect(result).toEqual(testResult);
    }, 10000);
    
    it('should handle request timeout', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'slowMethod';
      const timeout = 100;
      
      // Don't set up a handler - request should timeout
      const requestPromise = communicator.request(targetPluginId, method, [], { timeout });
      
      await expect(requestPromise).rejects.toThrow(`Request to ${targetPluginId}.${method} timed out after ${timeout}ms`);
    }, 5000);
    
    it('should handle request errors', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'errorMethod';
      const errorMessage = 'Something went wrong';
      
      // Set up request handler that responds with error
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, false, undefined, errorMessage);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make request and expect error
      const requestPromise = communicator.request(targetPluginId, method);
      
      // Add catch handler immediately to prevent unhandled rejection
      requestPromise.catch(() => {});
      
      await expect(requestPromise).rejects.toThrow(errorMessage);
    }, 10000);
    
    it('should support custom timeout', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'customTimeout';
      const customTimeout = 2000;
      
      // Set up handler that responds after delay
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { success: true });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      const result = await communicator.request(targetPluginId, method, [], { timeout: customTimeout });
      
      expect(result).toEqual({ success: true });
    }, 10000);
    
    it('should support priority levels', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'priorityMethod';
      const priority = 'high';
      
      let receivedPriority: string | undefined;
      
      // Set up request handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          receivedPriority = request.priority;
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { success: true });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      await communicator.request(targetPluginId, method, [], { priority: priority as any });
      
      expect(receivedPriority).toBe(priority);
    }, 10000);
    
    it('should track pending requests', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'trackingMethod';
      
      // Set up handler that delays response
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { success: true });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make request
      const requestPromise = communicator.request(targetPluginId, method, [], { timeout: 1000 });
      
      // Check pending count immediately (should be 1)
      expect(communicator.getPendingRequestsCount()).toBe(1);
      
      // Wait for response
      await requestPromise;
      
      // Check pending count after response (should be 0)
      expect(communicator.getPendingRequestsCount()).toBe(0);
    }, 10000);
  });
  
  describe('Broadcast/Subscribe Pattern', () => {
    it('should broadcast message to subscribers', (done) => {
      const topic = 'test:topic';
      const payload = { message: 'Hello' };
      let receivedPayload: any;
      
      // Subscribe to broadcast
      const unsubscribe = communicator.subscribe(topic, (received) => {
        receivedPayload = received;
        expect(receivedPayload).toEqual(payload);
        unsubscribe();
        done();
      });
      
      // Broadcast message
      communicator.broadcast(topic, payload);
    });
    
    it('should support multiple subscribers', (done) => {
      const topic = 'test:multi';
      const payload = { count: 1 };
      let receivedCount = 0;
      
      // Subscribe multiple times
      const unsubscribe1 = communicator.subscribe(topic, () => {
        receivedCount++;
        if (receivedCount === 2) {
          unsubscribe1();
          unsubscribe2();
          expect(receivedCount).toBe(2);
          done();
        }
      });
      
      const unsubscribe2 = communicator.subscribe(topic, () => {
        receivedCount++;
        if (receivedCount === 2) {
          unsubscribe1();
          unsubscribe2();
          expect(receivedCount).toBe(2);
          done();
        }
      });
      
      // Broadcast message
      communicator.broadcast(topic, payload);
    });
    
    it('should support scoped broadcasts', (done) => {
      const topic = 'test:scoped';
      const payload = { scope: 'page' };
      let receivedCount = 0;
      
      // Subscribe to page scope
      const unsubscribe1 = communicator.subscribe(topic, () => {
        receivedCount++;
        unsubscribe1();
        unsubscribe2();
        expect(receivedCount).toBe(1); // Only page scope should receive
        done();
      }, { scope: 'page' });
      
      // Subscribe to dashboard scope (should not receive)
      const unsubscribe2 = communicator.subscribe(topic, () => {
        receivedCount++;
      }, { scope: 'dashboard' });
      
      // Broadcast with page scope
      communicator.broadcast(topic, payload, { scope: 'page' });
    });
    
    it('should allow global broadcasts to reach all scopes', (done) => {
      const topic = 'test:global';
      const payload = { global: true };
      let receivedCount = 0;
      
      // Subscribe to different scopes
      const unsubscribe1 = communicator.subscribe(topic, () => {
        receivedCount++;
        if (receivedCount === 2) {
          unsubscribe1();
          unsubscribe2();
          expect(receivedCount).toBe(2);
          done();
        }
      }, { scope: 'page' });
      
      const unsubscribe2 = communicator.subscribe(topic, () => {
        receivedCount++;
        if (receivedCount === 2) {
          unsubscribe1();
          unsubscribe2();
          expect(receivedCount).toBe(2);
          done();
        }
      }, { scope: 'dashboard' });
      
      // Broadcast with global scope
      communicator.broadcast(topic, payload, { scope: 'global' });
    });
    
    it('should allow unsubscribing from broadcasts', () => {
      const topic = 'test:unsubscribe';
      const payload = { test: true };
      let receivedCount = 0;
      
      // Subscribe
      const unsubscribe = communicator.subscribe(topic, () => {
        receivedCount++;
      });
      
      // Broadcast
      communicator.broadcast(topic, payload);
      
      // Wait a bit for handler to execute
      setTimeout(() => {
        expect(receivedCount).toBe(1);
        
        // Unsubscribe
        unsubscribe();
        
        // Broadcast again
        communicator.broadcast(topic, payload);
        
        // Wait a bit
        setTimeout(() => {
          expect(receivedCount).toBe(1); // Should still be 1
        }, 10);
      }, 10);
    });
    
    it('should support custom TTL for broadcasts', () => {
      const topic = 'test:ttl';
      const payload = { ttl: 5000 };
      const customTTL = 30000;
      
      let receivedMessage: PluginBroadcast | undefined;
      
      // Subscribe to broadcast event directly
      eventBus.on('plugin:broadcast', (message: PluginBroadcast) => {
        if (message.topic === topic) {
          receivedMessage = message;
        }
      });
      
      // Broadcast with custom TTL
      communicator.broadcast(topic, payload, { ttl: customTTL });
      
      // Wait a bit for handler to execute
      setTimeout(() => {
        expect(receivedMessage).toBeDefined();
        expect(receivedMessage?.ttl).toBe(customTTL);
      }, 10);
    });
    
    it('should support priority for broadcasts', () => {
      const topic = 'test:priority';
      const payload = { priority: 'high' };
      const priority = 'critical';
      
      let receivedMessage: PluginBroadcast | undefined;
      
      // Subscribe to broadcast event directly
      eventBus.on('plugin:broadcast', (message: PluginBroadcast) => {
        if (message.topic === topic) {
          receivedMessage = message;
        }
      });
      
      // Broadcast with priority
      communicator.broadcast(topic, payload, { priority: priority as any });
      
      // Wait a bit for handler to execute
      setTimeout(() => {
        expect(receivedMessage).toBeDefined();
        expect(receivedMessage?.priority).toBe(priority);
      }, 10);
    });
  });
  
  describe('Error Handling', () => {
    it('should handle missing correlation ID in response', async () => {
      const response: PluginResponse = {
        type: 'response',
        source: 'system',
        target: 'test',
        payload: {},
        timestamp: Date.now(),
        success: true
        // No correlationId
      };
      
      // Should not throw
      eventBus.emitSync('plugin:response', response);
      
      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Should not have any pending requests
      expect(communicator.getPendingRequestsCount()).toBe(0);
    });
    
    it('should handle response for non-existent request', async () => {
      const response: PluginResponse = {
        type: 'response',
        source: 'system',
        target: 'test',
        payload: {},
        timestamp: Date.now(),
        correlationId: 'non-existent-id',
        success: true
      };
      
      // Should not throw
      eventBus.emitSync('plugin:response', response);
      
      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Should not have any pending requests
      expect(communicator.getPendingRequestsCount()).toBe(0);
    });
  });
  
  describe('Request Management', () => {
    it('should clear all pending requests', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'clearMethod';
      
      // Make request without handler (will timeout)
      const requestPromise1 = communicator.request(targetPluginId, method, [], { timeout: 1000 });
      const requestPromise2 = communicator.request(targetPluginId, method, [], { timeout: 1000 });
      
      // Add catch handlers to prevent unhandled rejections
      requestPromise1.catch(() => {});
      requestPromise2.catch(() => {});
      
      // Check pending count
      expect(communicator.getPendingRequestsCount()).toBe(2);
      
      // Clear all pending requests
      communicator.clearPendingRequests();
      
      // Check pending count
      expect(communicator.getPendingRequestsCount()).toBe(0);
      
      // Wait a bit
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Both requests should be rejected
      await expect(requestPromise1).rejects.toThrow('Request cancelled');
      await expect(requestPromise2).rejects.toThrow('Request cancelled');
    });
    
    it('should handle multiple concurrent requests', async () => {
      const targetPluginId = 'test-plugin';
      
      // Set up handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId) {
          const index = parseInt(request.method.replace('method', ''));
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { index });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make multiple requests
      const promises = [
        communicator.request(targetPluginId, 'method1'),
        communicator.request(targetPluginId, 'method2'),
        communicator.request(targetPluginId, 'method3')
      ];
      
      const resolvedResults = await Promise.all(promises);
      
      expect(resolvedResults).toHaveLength(3);
      expect(resolvedResults[0]).toEqual({ index: 1 });
      expect(resolvedResults[1]).toEqual({ index: 2 });
      expect(resolvedResults[2]).toEqual({ index: 3 });
    }, 10000);
  });
  
  describe('Message Structure', () => {
    it('should create request with correct structure', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'structureMethod';
      const parameters = ['param1', 'param2'];
      const priority = 'high';
      
      let receivedRequest: PluginRequest | undefined;
      
      // Set up handler to capture request
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          receivedRequest = request;
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { success: true });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      await communicator.request(targetPluginId, method, parameters, { priority: priority as any });
      
      // Wait a bit for handler to execute
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(receivedRequest).toBeDefined();
      expect(receivedRequest?.type).toBe('request');
      expect(receivedRequest?.source).toBe('system');
      expect(receivedRequest?.target).toBe(targetPluginId);
      expect(receivedRequest?.method).toBe(method);
      expect(receivedRequest?.parameters).toEqual(parameters);
      expect(receivedRequest?.priority).toBe(priority);
      expect(receivedRequest?.correlationId).toBeDefined();
      expect(receivedRequest?.timestamp).toBeDefined();
    }, 10000);
    
    it('should create response with correct structure', async () => {
      const targetPluginId = 'test-plugin';
      const method = 'responseStructure';
      const result = { data: 'test' };
      
      let receivedResponse: PluginResponse | undefined;
      
      // Set up handler to capture response
      const responseHandler = (response: PluginResponse) => {
        receivedResponse = response;
      };
      eventBus.on('plugin:response', responseHandler);
      testResponseHandlers.push(() => eventBus.off('plugin:response', responseHandler));
      
      // Set up request handler
      const requestHandler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, result);
          }, 0);
        }
      };
      eventBus.on('plugin:request', requestHandler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', requestHandler));
      
      await communicator.request(targetPluginId, method);
      
      // Wait a bit for handler to execute
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(receivedResponse).toBeDefined();
      expect(receivedResponse?.type).toBe('response');
      expect(receivedResponse?.source).toBe('system');
      expect(receivedResponse?.target).toBe('requesting-plugin');
      expect(receivedResponse?.success).toBe(true);
      expect(receivedResponse?.result).toEqual(result);
      expect(receivedResponse?.correlationId).toBeDefined();
      expect(receivedResponse?.timestamp).toBeDefined();
    }, 10000);
    
    it('should create broadcast with correct structure', () => {
      const topic = 'test:structure';
      const payload = { test: true };
      const scope = 'page';
      const priority = 'high';
      const ttl = 5000;
      
      let receivedBroadcast: PluginBroadcast | undefined;
      
      // Subscribe to broadcast event directly
      eventBus.on('plugin:broadcast', (message: PluginBroadcast) => {
        if (message.topic === topic) {
          receivedBroadcast = message;
        }
      });
      
      communicator.broadcast(topic, payload, { scope, priority: priority as any, ttl });
      
      // Wait a bit for handler to execute
      setTimeout(() => {
        expect(receivedBroadcast).toBeDefined();
        expect(receivedBroadcast?.type).toBe('broadcast');
        expect(receivedBroadcast?.source).toBe('system');
        expect(receivedBroadcast?.topic).toBe(topic);
        expect(receivedBroadcast?.payload).toEqual(payload);
        expect(receivedBroadcast?.scope).toBe(scope);
        expect(receivedBroadcast?.priority).toBe(priority);
        expect(receivedBroadcast?.ttl).toBe(ttl);
        expect(receivedBroadcast?.timestamp).toBeDefined();
      }, 10);
    });
  });
});

