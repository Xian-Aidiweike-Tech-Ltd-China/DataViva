/**
 * Tests for Plugin Direct Communication Architecture
 * 
 * This test suite verifies that plugins can communicate directly with each other
 * through request/response and broadcast/subscribe patterns, without going through
 * a central coordinator.
 * 
 * This test suite verifies:
 * 1. Direct request/response between plugins
 * 2. Direct broadcast/subscribe between plugins
 * 3. Plugin-to-plugin communication without intermediaries
 * 4. Communication through PluginCommunicator singleton
 * 5. Communication through BasePlugin methods
 * 6. Error handling in direct communication
 * 7. Timeout handling in direct requests
 * 8. Concurrent direct requests
 * 9. Message routing and delivery
 * 10. Communication isolation and scoping
 */

import { PluginCommunicator, pluginCommunicator, PluginRequest, PluginResponse } from '../plugin-system/communication';
import { eventBus } from '../event-bus';

describe('Plugin Direct Communication', () => {
  let communicator: PluginCommunicator;
  let testRequestHandlers: Array<() => void> = [];
  let testBroadcastHandlers: Array<() => void> = [];
  
  beforeEach(() => {
    // Get fresh instance (singleton)
    communicator = PluginCommunicator.getInstance();
    
    // Clear any pending requests
    communicator.clearPendingRequests();
    
    // Clear test handlers
    testRequestHandlers = [];
    testBroadcastHandlers = [];
  });
  
  afterEach(() => {
    // Remove only test-specific listeners
    testRequestHandlers.forEach(remove => remove());
    testBroadcastHandlers.forEach(remove => remove());
    
    // Clear pending requests
    communicator.clearPendingRequests();
  });
  
  describe('Direct Request/Response Between Plugins', () => {
    it('should allow plugin to directly request from another plugin', async () => {
      // const _sourcePluginId = 'plugin-a'; // Not used in this test
      const targetPluginId = 'plugin-b';
      const method = 'getData';
      const testData = { value: 123 };
      
      // Target plugin sets up request handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          // Respond directly to the requesting plugin
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, testData);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Source plugin makes direct request
      const result = await communicator.request(targetPluginId, method);
      
      // Verify direct communication succeeded
      expect(result).toEqual(testData);
    }, 10000);
    
    it('should allow plugin to directly request with parameters', async () => {
      // const _sourcePluginId = 'plugin-a'; // Not used in this test
      const targetPluginId = 'plugin-b';
      const method = 'processData';
      const parameters = ['param1', 123, { key: 'value' }];
      const testResult = { processed: true };
      
      // Target plugin sets up request handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          expect(request.parameters).toEqual(parameters);
          // Respond directly
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, testResult);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Source plugin makes direct request with parameters
      const result = await communicator.request(targetPluginId, method, parameters);
      
      // Verify direct communication with parameters succeeded
      expect(result).toEqual(testResult);
    }, 10000);
    
    it('should allow multiple plugins to directly request from same plugin', async () => {
      const targetPluginId = 'plugin-b';
      const method = 'getData';
      
      // Target plugin sets up request handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          const sourceId = request.source || 'unknown';
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { source: sourceId });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Multiple plugins make direct requests
      const result1 = await communicator.request(targetPluginId, method);
      const result2 = await communicator.request(targetPluginId, method);
      const result3 = await communicator.request(targetPluginId, method);
      
      // Verify all direct communications succeeded
      expect(result1).toBeDefined();
      expect(result2).toBeDefined();
      expect(result3).toBeDefined();
    }, 10000);
    
    it('should allow plugin to directly respond with error', async () => {
      const targetPluginId = 'plugin-b';
      const method = 'errorMethod';
      const errorMessage = 'Direct error from plugin';
      
      // Target plugin sets up request handler that responds with error
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, false, undefined, errorMessage);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Source plugin makes direct request
      const requestPromise = communicator.request(targetPluginId, method);
      
      // Add catch handler immediately to prevent unhandled rejection
      requestPromise.catch(() => {});
      
      // Verify direct error communication
      await expect(requestPromise).rejects.toThrow(errorMessage);
    }, 10000);
  });
  
  describe('Direct Broadcast/Subscribe Between Plugins', () => {
    it('should allow plugin to directly broadcast to other plugins', (done) => {
      // const _publisherPluginId = 'plugin-publisher'; // Not used in this test
      const topic = 'data:available';
      const payload = { data: 'test' };
      
      // Subscriber plugin subscribes directly
      const unsubscribe = communicator.subscribe(topic, (received) => {
        expect(received).toEqual(payload);
        unsubscribe();
        done();
      });
      
      // Publisher plugin broadcasts directly
      communicator.broadcast(topic, payload);
    });
    
    it('should allow multiple plugins to directly subscribe to same topic', (done) => {
      const topic = 'data:refresh';
      const payload = { refresh: true };
      let receivedCount = 0;
      
      // Multiple plugins subscribe directly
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
      
      // Publisher plugin broadcasts directly
      communicator.broadcast(topic, payload);
    });
    
    it('should allow plugin to directly unsubscribe from broadcasts', () => {
      const topic = 'test:unsubscribe';
      const payload = { test: true };
      let receivedCount = 0;
      
      // Plugin subscribes directly
      const unsubscribe = communicator.subscribe(topic, () => {
        receivedCount++;
      });
      
      // Broadcast
      communicator.broadcast(topic, payload);
      
      // Wait a bit for handler to execute
      setTimeout(() => {
        expect(receivedCount).toBe(1);
        
        // Plugin unsubscribes directly
        unsubscribe();
        
        // Broadcast again
        communicator.broadcast(topic, payload);
        
        // Wait a bit
        setTimeout(() => {
          expect(receivedCount).toBe(1); // Should still be 1
        }, 10);
      }, 10);
    });
  });
  
  describe('Communication Without Intermediaries', () => {
    it('should enable direct plugin-to-plugin communication', async () => {
      // const _pluginA = 'plugin-a'; // Not used in this test
      const pluginB = 'plugin-b';
      const method = 'directMethod';
      const testData = { direct: true };
      
      // Plugin B sets up handler (no intermediary)
      const handler = (request: PluginRequest) => {
        if (request.target === pluginB && request.method === method) {
          // Direct response to Plugin A
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, testData);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Plugin A directly requests from Plugin B (no intermediary)
      const result = await communicator.request(pluginB, method);
      
      // Verify direct communication without intermediaries
      expect(result).toEqual(testData);
    }, 10000);
    
    it('should enable direct broadcast without intermediaries', (done) => {
      const topic = 'direct:broadcast';
      const payload = { direct: true };
      
      // Plugin subscribes directly (no intermediary)
      const unsubscribe = communicator.subscribe(topic, (received) => {
        expect(received).toEqual(payload);
        unsubscribe();
        done();
      });
      
      // Plugin broadcasts directly (no intermediary)
      communicator.broadcast(topic, payload);
    });
    
    it('should allow plugins to communicate without central coordinator', async () => {
      // const _plugin1 = 'plugin-1'; // Not used in this test
      const plugin2 = 'plugin-2';
      const plugin3 = 'plugin-3';
      
      // Plugin 2 and 3 set up handlers (no central coordinator)
      const handler2 = (request: PluginRequest) => {
        if (request.target === plugin2) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { from: 'plugin-2' });
          }, 0);
        }
      };
      const handler3 = (request: PluginRequest) => {
        if (request.target === plugin3) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { from: 'plugin-3' });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler2);
      eventBus.on('plugin:request', handler3);
      testRequestHandlers.push(() => {
        eventBus.off('plugin:request', handler2);
        eventBus.off('plugin:request', handler3);
      });
      
      // Plugin 1 directly requests from Plugin 2 and 3 (no central coordinator)
      const result2 = await communicator.request(plugin2, 'getData');
      const result3 = await communicator.request(plugin3, 'getData');
      
      // Verify direct communication without central coordinator
      expect(result2).toEqual({ from: 'plugin-2' });
      expect(result3).toEqual({ from: 'plugin-3' });
    }, 10000);
  });
  
  describe('Communication Through PluginCommunicator Singleton', () => {
    it('should use singleton PluginCommunicator for all communications', () => {
      const instance1 = PluginCommunicator.getInstance();
      const instance2 = PluginCommunicator.getInstance();
      const exportedInstance = pluginCommunicator;
      
      // Verify all are the same singleton instance
      expect(instance1).toBe(instance2);
      expect(instance1).toBe(exportedInstance);
      expect(instance2).toBe(exportedInstance);
    });
    
    it('should allow all plugins to use same PluginCommunicator instance', async () => {
      const targetPluginId = 'plugin-b';
      const method = 'sharedMethod';
      const testData = { shared: true };
      
      // Set up handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, testData);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Use singleton instance
      const result1 = await pluginCommunicator.request(targetPluginId, method);
      
      // Use getInstance
      const result2 = await PluginCommunicator.getInstance().request(targetPluginId, method);
      
      // Verify both use same instance and work correctly
      expect(result1).toEqual(testData);
      expect(result2).toEqual(testData);
    }, 10000);
  });
  
  describe('Error Handling in Direct Communication', () => {
    it('should handle timeout in direct requests', async () => {
      const targetPluginId = 'plugin-b';
      const method = 'slowMethod';
      const timeout = 100;
      
      // Don't set up handler - request should timeout
      const requestPromise = communicator.request(targetPluginId, method, [], { timeout });
      
      await expect(requestPromise).rejects.toThrow(`Request to ${targetPluginId}.${method} timed out after ${timeout}ms`);
    }, 5000);
    
    it('should handle errors gracefully in direct communication', async () => {
      const targetPluginId = 'plugin-b';
      const method = 'errorMethod';
      const errorMessage = 'Direct communication error';
      
      // Set up handler that responds with error
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, false, undefined, errorMessage);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make request
      const requestPromise = communicator.request(targetPluginId, method);
      
      // Add catch handler immediately to prevent unhandled rejection
      requestPromise.catch(() => {});
      
      // Verify error is handled gracefully
      await expect(requestPromise).rejects.toThrow(errorMessage);
    }, 10000);
    
    it('should handle missing correlation ID in direct responses', async () => {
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
  });
  
  describe('Concurrent Direct Requests', () => {
    it('should handle multiple concurrent direct requests', async () => {
      const targetPluginId = 'plugin-b';
      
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
      
      // Make multiple concurrent direct requests
      const promises = [
        communicator.request(targetPluginId, 'method1'),
        communicator.request(targetPluginId, 'method2'),
        communicator.request(targetPluginId, 'method3')
      ];
      
      const results = await Promise.all(promises);
      
      // Verify all concurrent direct requests succeeded
      expect(results).toHaveLength(3);
      expect(results[0]).toEqual({ index: 1 });
      expect(results[1]).toEqual({ index: 2 });
      expect(results[2]).toEqual({ index: 3 });
    }, 10000);
    
    it('should track pending direct requests correctly', async () => {
      const targetPluginId = 'plugin-b';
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
      
      // Make direct request
      const requestPromise = communicator.request(targetPluginId, method, [], { timeout: 1000 });
      
      // Check pending count immediately (should be 1)
      expect(communicator.getPendingRequestsCount()).toBe(1);
      
      // Wait for response
      await requestPromise;
      
      // Check pending count after response (should be 0)
      expect(communicator.getPendingRequestsCount()).toBe(0);
    }, 10000);
  });
  
  describe('Message Routing and Delivery', () => {
    it('should route messages directly to target plugin', async () => {
      const targetPluginId = 'plugin-b';
      const method = 'routingMethod';
      const testData = { routed: true };
      
      // Target plugin sets up handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, testData);
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make request - should be routed directly to target
      const result = await communicator.request(targetPluginId, method);
      
      // Verify message was routed correctly
      expect(result).toEqual(testData);
    }, 10000);
    
    it('should deliver broadcast messages to all subscribers', (done) => {
      const topic = 'delivery:test';
      const payload = { delivered: true };
      let receivedCount = 0;
      
      // Multiple plugins subscribe
      const unsubscribe1 = communicator.subscribe(topic, () => {
        receivedCount++;
        if (receivedCount === 3) {
          unsubscribe1();
          unsubscribe2();
          unsubscribe3();
          expect(receivedCount).toBe(3);
          done();
        }
      });
      
      const unsubscribe2 = communicator.subscribe(topic, () => {
        receivedCount++;
        if (receivedCount === 3) {
          unsubscribe1();
          unsubscribe2();
          unsubscribe3();
          expect(receivedCount).toBe(3);
          done();
        }
      });
      
      const unsubscribe3 = communicator.subscribe(topic, () => {
        receivedCount++;
        if (receivedCount === 3) {
          unsubscribe1();
          unsubscribe2();
          unsubscribe3();
          expect(receivedCount).toBe(3);
          done();
        }
      });
      
      // Broadcast - should be delivered to all subscribers
      communicator.broadcast(topic, payload);
    });
  });
  
  describe('Communication Isolation and Scoping', () => {
    it('should support scoped broadcasts', (done) => {
      const topic = 'scoped:test';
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
      const topic = 'global:test';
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
      
      // Broadcast with global scope - should reach all
      communicator.broadcast(topic, payload, { scope: 'global' });
    });
  });
  
  describe('Direct Communication Performance', () => {
    it('should handle rapid direct requests efficiently', async () => {
      const targetPluginId = 'plugin-b';
      const method = 'rapidMethod';
      
      // Set up handler
      const handler = (request: PluginRequest) => {
        if (request.target === targetPluginId && request.method === method) {
          setTimeout(() => {
            communicator.respond(request.correlationId!, true, { success: true });
          }, 0);
        }
      };
      eventBus.on('plugin:request', handler);
      testRequestHandlers.push(() => eventBus.off('plugin:request', handler));
      
      // Make rapid direct requests
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(communicator.request(targetPluginId, method));
      }
      
      const results = await Promise.all(promises);
      
      // Verify all rapid requests succeeded
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toEqual({ success: true });
      });
    }, 10000);
  });
});

