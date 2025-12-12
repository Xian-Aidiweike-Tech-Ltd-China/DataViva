/**
 * Tests for Event Bus Communication Architecture
 * 
 * This test suite verifies the event bus communication mechanism,
 * including pub-sub patterns, typed events, event history, and inter-component
 * communication through events.
 * 
 * This test suite verifies:
 * 1. Pub-sub communication pattern
 * 2. Typed event system
 * 3. Event history tracking
 * 4. Listener management
 * 5. Error handling in event handlers
 * 6. Synchronous and asynchronous event emission
 * 7. Event filtering and querying
 * 8. Inter-component communication through events
 * 9. Event deduplication and ordering
 * 10. Event bus singleton pattern
 */

import { eventBus } from '../event-bus';
import type { 
  DataUpdatedEvent, 
  PluginLoadedEvent
} from '../event-bus/typed-events';

describe('Event Bus Communication', () => {
  beforeEach(() => {
    // Clear all listeners and history before each test
    eventBus.removeAllListeners();
    eventBus.clearHistory();
    jest.clearAllMocks();
  });

  describe('Pub-Sub Communication Pattern', () => {
    it('should support publish-subscribe pattern', async () => {
      const subscriber = jest.fn();
      
      // Subscribe
      eventBus.on('test:event', subscriber);
      
      // Publish
      await eventBus.emit('test:event', { data: 'test' });
      
      // Verify subscriber was called
      expect(subscriber).toHaveBeenCalledWith({ data: 'test' });
      expect(subscriber).toHaveBeenCalledTimes(1);
    });
    
    it('should support multiple subscribers for same event', async () => {
      const subscriber1 = jest.fn();
      const subscriber2 = jest.fn();
      const subscriber3 = jest.fn();
      
      // Subscribe multiple subscribers
      eventBus.on('test:event', subscriber1);
      eventBus.on('test:event', subscriber2);
      eventBus.on('test:event', subscriber3);
      
      // Publish
      await eventBus.emit('test:event', { data: 'test' });
      
      // Verify all subscribers were called
      expect(subscriber1).toHaveBeenCalledTimes(1);
      expect(subscriber2).toHaveBeenCalledTimes(1);
      expect(subscriber3).toHaveBeenCalledTimes(1);
    });
    
    it('should support unsubscribe', async () => {
      const subscriber = jest.fn();
      
      // Subscribe
      eventBus.on('test:event', subscriber);
      
      // Unsubscribe
      eventBus.off('test:event', subscriber);
      
      // Publish
      await eventBus.emit('test:event', { data: 'test' });
      
      // Verify subscriber was not called
      expect(subscriber).not.toHaveBeenCalled();
    });
    
    it('should support one-time subscribers', async () => {
      const subscriber = jest.fn();
      
      // Subscribe once
      eventBus.once('test:event', subscriber);
      
      // Publish first time
      await eventBus.emit('test:event', { data: 'test1' });
      
      // Publish second time
      await eventBus.emit('test:event', { data: 'test2' });
      
      // Verify subscriber was called only once
      expect(subscriber).toHaveBeenCalledTimes(1);
      expect(subscriber).toHaveBeenCalledWith({ data: 'test1' });
    });
  });
  
  describe('Typed Event System', () => {
    it('should support typed events', async () => {
      const subscriber = jest.fn();
      const event: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'test-plugin',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Subscribe to typed event
      eventBus.onTyped('plugin:loaded', subscriber);
      
      // Emit typed event
      await eventBus.emitTyped(event);
      
      // Verify subscriber was called with typed event
      expect(subscriber).toHaveBeenCalledWith(event);
      expect(subscriber).toHaveBeenCalledTimes(1);
    });
    
    it('should support multiple typed event subscribers', async () => {
      const subscriber1 = jest.fn();
      const subscriber2 = jest.fn();
      const event: DataUpdatedEvent = {
        type: 'data:updated',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'test-plugin',
        data: {
          id: 'test-data',
          name: 'Test Data',
          type: 'tabular',
          data: [],
          schema: { fields: [] },
          metadata: {
            source: 'test',
            lastUpdated: Date.now(),
            version: '1.0.0'
          }
        }
      };
      
      // Subscribe multiple subscribers
      eventBus.onTyped('data:updated', subscriber1);
      eventBus.onTyped('data:updated', subscriber2);
      
      // Emit typed event
      await eventBus.emitTyped(event);
      
      // Verify all subscribers were called
      expect(subscriber1).toHaveBeenCalledWith(event);
      expect(subscriber2).toHaveBeenCalledWith(event);
    });
    
    it('should support unsubscribing from typed events', async () => {
      const subscriber = jest.fn();
      const event: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'test-plugin',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Subscribe
      eventBus.onTyped('plugin:loaded', subscriber);
      
      // Unsubscribe
      eventBus.offTyped('plugin:loaded', subscriber);
      
      // Emit
      await eventBus.emitTyped(event);
      
      // Verify subscriber was not called
      expect(subscriber).not.toHaveBeenCalled();
    });
    
    it('should emit typed events to both typed and legacy listeners', async () => {
      const typedSubscriber = jest.fn();
      const legacySubscriber = jest.fn();
      const event: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'test-plugin',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Subscribe both typed and legacy
      eventBus.onTyped('plugin:loaded', typedSubscriber);
      eventBus.on('plugin:loaded', legacySubscriber);
      
      // Emit typed event
      await eventBus.emitTyped(event);
      
      // Verify both subscribers were called
      expect(typedSubscriber).toHaveBeenCalledWith(event);
      expect(legacySubscriber).toHaveBeenCalledWith(event);
    });
  });
  
  describe('Event History Tracking', () => {
    it('should track event history', async () => {
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Emit events
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      // Get history
      const history = eventBus.getEventHistory();
      
      // Verify history
      expect(history).toHaveLength(2);
      expect(history[0]).toEqual(event1);
      expect(history[1]).toEqual(event2);
    });
    
    it('should limit event history size', async () => {
      // Emit more than maxHistorySize (1000) events
      for (let i = 0; i < 1001; i++) {
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: `plugin-${i}`,
          pluginType: 'presentation',
          version: '1.0.0'
        };
        await eventBus.emitTyped(event);
      }
      
      // Get history
      const history = eventBus.getEventHistory();
      
      // Verify history is limited
      expect(history.length).toBeLessThanOrEqual(1000);
    });
    
    it('should filter event history by source', async () => {
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'source1',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'source2',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Emit events
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      // Filter by source
      const filtered = eventBus.getEventHistory({ source: 'source1' });
      
      // Verify filter
      expect(filtered).toHaveLength(1);
      expect(filtered[0].source).toBe('source1');
    });
    
    it('should filter event history by pluginId', async () => {
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Emit events
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      // Filter by pluginId
      const filtered = eventBus.getEventHistory({ pluginId: 'plugin1' });
      
      // Verify filter
      expect(filtered).toHaveLength(1);
      // Use PluginLoadedEvent which has pluginId property
      expect((filtered[0] as PluginLoadedEvent).pluginId).toBe('plugin1');
    });
    
    it('should filter event history by correlationId', async () => {
      const correlationId = 'test-correlation-id';
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '1.0.0',
        correlationId
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Emit events
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      // Filter by correlationId
      const filtered = eventBus.getEventHistory({ correlationId });
      
      // Verify filter
      expect(filtered).toHaveLength(1);
      expect(filtered[0].correlationId).toBe(correlationId);
    });
    
    it('should filter event history by timestamp range', async () => {
      const now = Date.now();
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: now - 1000,
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: now,
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Emit events
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      // Filter by timestamp range
      const filtered = eventBus.getEventHistory({
        timestampRange: {
          start: now - 500,
          end: now + 500
        }
      });
      
      // Verify filter
      expect(filtered).toHaveLength(1);
      expect((filtered[0] as PluginLoadedEvent).pluginId).toBe('plugin2');
    });
    
    it('should clear event history', async () => {
      const event: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Emit event
      await eventBus.emitTyped(event);
      expect(eventBus.getEventHistory()).toHaveLength(1);
      
      // Clear history
      eventBus.clearHistory();
      
      // Verify history is cleared
      expect(eventBus.getEventHistory()).toHaveLength(0);
    });
  });
  
  describe('Listener Management', () => {
    it('should count listeners correctly', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      
      // Initially no listeners
      expect(eventBus.listenerCount('test:event')).toBe(0);
      
      // Add listeners
      eventBus.on('test:event', listener1);
      expect(eventBus.listenerCount('test:event')).toBe(1);
      
      eventBus.on('test:event', listener2);
      expect(eventBus.listenerCount('test:event')).toBe(2);
    });
    
    it('should count all listener types', () => {
      const legacyListener = jest.fn();
      const onceListener = jest.fn();
      const typedListener = jest.fn();
      
      // Add different types of listeners
      eventBus.on('test:event', legacyListener);
      eventBus.once('test:event', onceListener);
      // Register typed listener on the same event to test counting all types
      eventBus.onTyped('test:event' as any, typedListener as any);
      
      // Verify count includes all types
      expect(eventBus.listenerCount('test:event')).toBe(3);
    });
    
    it('should get registered events', () => {
      const listener = jest.fn();
      
      // Register events
      eventBus.on('event1', listener);
      eventBus.on('event2', listener);
      
      // Get registered events
      const registered = eventBus.getRegisteredEvents();
      
      // Verify
      expect(registered).toContain('event1');
      expect(registered).toContain('event2');
    });
    
    it('should get registered typed events', () => {
      const listener = jest.fn();
      
      // Register typed events
      eventBus.onTyped('plugin:loaded', listener);
      eventBus.onTyped('data:updated', listener);
      
      // Get registered typed events
      const registered = eventBus.getRegisteredTypedEvents();
      
      // Verify
      expect(registered).toContain('plugin:loaded');
      expect(registered).toContain('data:updated');
    });
    
    it('should get all registered events with details', () => {
      const listener = jest.fn();
      
      // Register both legacy and typed events
      eventBus.on('legacy:event', listener);
      eventBus.onTyped('plugin:loaded', listener);
      // Register both legacy and typed listeners for 'both:event' to test 'both' type
      eventBus.on('both:event', listener);
      eventBus.onTyped('both:event' as any, listener as any);
      
      // Get all registered events
      const all = eventBus.getAllRegisteredEvents();
      
      // Verify
      expect(all.legacy).toContain('legacy:event');
      expect(all.typed).toContain('plugin:loaded');
      expect(all.all).toContain('legacy:event');
      expect(all.all).toContain('plugin:loaded');
      expect(all.all).toContain('both:event');
      
      // Verify details
      const legacyOnly = all.details.find(e => e.name === 'legacy:event');
      const typedOnly = all.details.find(e => e.name === 'plugin:loaded');
      const both = all.details.find(e => e.name === 'both:event');
      
      expect(legacyOnly?.type).toBe('legacy');
      expect(typedOnly?.type).toBe('typed');
      expect(both?.type).toBe('both');
    });
    
    it('should remove all listeners for an event', async () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      
      // Register listeners
      eventBus.on('test:event', listener1);
      eventBus.on('test:event', listener2);
      
      // Remove all listeners
      eventBus.removeAllListeners('test:event');
      
      // Emit event
      await eventBus.emit('test:event', {});
      
      // Verify listeners were not called
      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
    });
    
    it('should remove all listeners when no event specified', async () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      
      // Register listeners for different events
      eventBus.on('event1', listener1);
      eventBus.on('event2', listener2);
      
      // Remove all listeners
      eventBus.removeAllListeners();
      
      // Emit events
      await eventBus.emit('event1', {});
      await eventBus.emit('event2', {});
      
      // Verify listeners were not called
      expect(listener1).not.toHaveBeenCalled();
      expect(listener2).not.toHaveBeenCalled();
    });
  });
  
  describe('Error Handling', () => {
    it('should handle errors in event handlers gracefully', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const errorHandler = jest.fn().mockImplementation(() => {
        throw new Error('Handler error');
      });
      const normalHandler = jest.fn();
      
      // Register handlers
      eventBus.on('test:event', errorHandler);
      eventBus.on('test:event', normalHandler);
      
      // Emit event
      await eventBus.emit('test:event', {});
      
      // Verify both handlers were called
      expect(errorHandler).toHaveBeenCalled();
      expect(normalHandler).toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalled();
      
      consoleErrorSpy.mockRestore();
    });
    
    it('should handle errors in typed event handlers gracefully', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      const errorHandler = jest.fn().mockImplementation(() => {
        throw new Error('Typed handler error');
      });
      const normalHandler = jest.fn();
      const event: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'test-plugin',
        pluginType: 'presentation',
        version: '1.0.0'
      };
      
      // Register handlers
      eventBus.onTyped('plugin:loaded', errorHandler);
      eventBus.onTyped('plugin:loaded', normalHandler);
      
      // Emit typed event
      await eventBus.emitTyped(event);
      
      // Verify both handlers were called
      expect(errorHandler).toHaveBeenCalled();
      expect(normalHandler).toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalled();
      
      consoleErrorSpy.mockRestore();
    });
  });
  
  describe('Synchronous and Asynchronous Event Emission', () => {
    it('should support asynchronous event emission', async () => {
      const handler = jest.fn();
      
      // Register handler
      eventBus.on('test:event', handler);
      
      // Emit asynchronously
      await eventBus.emit('test:event', { data: 'test' });
      
      // Verify handler was called
      expect(handler).toHaveBeenCalledWith({ data: 'test' });
    });
    
    it('should support synchronous event emission', () => {
      const handler = jest.fn();
      
      // Register handler
      eventBus.on('test:event', handler);
      
      // Emit synchronously
      eventBus.emitSync('test:event', { data: 'test' });
      
      // Verify handler was called
      expect(handler).toHaveBeenCalledWith({ data: 'test' });
    });
    
    it('should handle async handlers in synchronous emission', async () => {
      const asyncHandler = jest.fn().mockResolvedValue(undefined);
      
      // Register async handler
      eventBus.on('test:event', asyncHandler);
      
      // Emit synchronously (async handler will start but not be awaited)
      eventBus.emitSync('test:event', { data: 'test' });
      
      // Wait a bit for async handler to complete
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Verify handler was called
      expect(asyncHandler).toHaveBeenCalledWith({ data: 'test' });
    });
  });
  
  describe('Inter-Component Communication', () => {
    it('should enable communication between components', async () => {
      const component1Handler = jest.fn();
      const component2Handler = jest.fn();
      
      // Component 1 subscribes
      eventBus.on('component:message', component1Handler);
      
      // Component 2 subscribes
      eventBus.on('component:message', component2Handler);
      
      // Component 3 publishes
      await eventBus.emit('component:message', { from: 'component3', data: 'hello' });
      
      // Verify both components received the message
      expect(component1Handler).toHaveBeenCalledWith({ from: 'component3', data: 'hello' });
      expect(component2Handler).toHaveBeenCalledWith({ from: 'component3', data: 'hello' });
    });
    
    it('should support request-response pattern through events', async () => {
      const requestId = 'request-123';
      const responseHandler = jest.fn();
      
      // Component 1 subscribes to responses
      eventBus.on(`response:${requestId}`, responseHandler);
      
      // Component 2 publishes request
      await eventBus.emit('request:data', { requestId, data: 'request' });
      
      // Component 3 handles request and publishes response
      const requestHandler = jest.fn(async (data: any) => {
        await eventBus.emit(`response:${data.requestId}`, { requestId: data.requestId, result: 'response' });
      });
      eventBus.on('request:data', requestHandler);
      
      // Trigger request
      await eventBus.emit('request:data', { requestId, data: 'request' });
      
      // Wait for response
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Verify response was received
      expect(responseHandler).toHaveBeenCalled();
    });
    
    it('should support broadcast pattern', async () => {
      const subscriber1 = jest.fn();
      const subscriber2 = jest.fn();
      const subscriber3 = jest.fn();
      
      // Multiple components subscribe
      eventBus.on('broadcast:message', subscriber1);
      eventBus.on('broadcast:message', subscriber2);
      eventBus.on('broadcast:message', subscriber3);
      
      // Component broadcasts message
      await eventBus.emit('broadcast:message', { message: 'broadcast' });
      
      // Verify all subscribers received the message
      expect(subscriber1).toHaveBeenCalledWith({ message: 'broadcast' });
      expect(subscriber2).toHaveBeenCalledWith({ message: 'broadcast' });
      expect(subscriber3).toHaveBeenCalledWith({ message: 'broadcast' });
    });
  });
  
  describe('Event Ordering and Concurrency', () => {
    it('should maintain event order for same event', async () => {
      const handler = jest.fn();
      const receivedOrder: number[] = [];
      
      // Register handler that tracks order
      eventBus.on('test:event', (data: any) => {
        receivedOrder.push(data.id);
        handler(data);
      });
      
      // Emit events in order
      await eventBus.emit('test:event', { id: 1 });
      await eventBus.emit('test:event', { id: 2 });
      await eventBus.emit('test:event', { id: 3 });
      
      // Verify order is maintained
      expect(receivedOrder).toEqual([1, 2, 3]);
    });
    
    it('should handle concurrent event emissions', async () => {
      const handler = jest.fn();
      
      // Register handler
      eventBus.on('test:event', handler);
      
      // Emit events concurrently
      await Promise.all([
        eventBus.emit('test:event', { id: 1 }),
        eventBus.emit('test:event', { id: 2 }),
        eventBus.emit('test:event', { id: 3 })
      ]);
      
      // Verify all events were handled
      expect(handler).toHaveBeenCalledTimes(3);
    });
  });
  
  describe('Event Bus Singleton Pattern', () => {
    it('should be a singleton instance', () => {
      // Import eventBus again to verify it's the same instance
      const { eventBus: eventBus2 } = require('../event-bus');
      
      // Register listener on first instance
      const handler = jest.fn();
      eventBus.on('test:event', handler);
      
      // Emit on second instance
      eventBus2.emit('test:event', {});
      
      // Verify handler was called (same instance)
      expect(handler).toHaveBeenCalled();
    });
  });
  
  describe('Edge Cases', () => {
    it('should handle emitting to non-existent events', async () => {
      await expect(eventBus.emit('non:existent', {})).resolves.not.toThrow();
    });
    
    it('should handle empty event names', async () => {
      const handler = jest.fn();
      eventBus.on('', handler);
      await eventBus.emit('', {});
      
      expect(handler).toHaveBeenCalled();
    });
    
    it('should handle listeners that return promises', async () => {
      const handler = jest.fn().mockResolvedValue('result');
      eventBus.on('test:event', handler);
      
      await eventBus.emit('test:event', {});
      
      expect(handler).toHaveBeenCalled();
    });
    
    it('should handle rapid event emissions', async () => {
      const handler = jest.fn();
      eventBus.on('test:event', handler);
      
      // Emit rapidly
      for (let i = 0; i < 100; i++) {
        await eventBus.emit('test:event', { id: i });
      }
      
      expect(handler).toHaveBeenCalledTimes(100);
    });
  });
});

