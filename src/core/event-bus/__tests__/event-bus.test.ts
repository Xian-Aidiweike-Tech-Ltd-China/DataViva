/**
 * Unit tests for Event Bus
 * 
 * Tests cover:
 * - Legacy event methods (on, off, emit, once)
 * - Typed event methods (onTyped, offTyped, emitTyped)
 * - Event history tracking
 * - Listener management
 * - Error handling
 * - Edge cases
 */

import { eventBus } from '../index';
import type { DataUpdatedEvent, PluginLoadedEvent } from '../typed-events';

describe('Event Bus', () => {
  beforeEach(() => {
    // Clear all listeners and history before each test
    eventBus.removeAllListeners();
    eventBus.clearHistory();
    jest.clearAllMocks();
  });

  describe('Legacy Event Methods', () => {
    describe('on', () => {
      it('should register event listeners', async () => {
        const listener = jest.fn();
        
        eventBus.on('test:event', listener);
        await eventBus.emit('test:event', {});
        
        expect(listener).toHaveBeenCalled();
      });

      it('should handle multiple listeners for same event', async () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        
        eventBus.on('test:event', listener1);
        eventBus.on('test:event', listener2);
        await eventBus.emit('test:event', {});
        
        expect(listener1).toHaveBeenCalledTimes(1);
        expect(listener2).toHaveBeenCalledTimes(1);
      });

      it('should pass data to listeners', async () => {
        const listener = jest.fn();
        const testData = { data: 'test' };
        
        eventBus.on('test:event', listener);
        await eventBus.emit('test:event', testData);
        
        expect(listener).toHaveBeenCalledWith(testData);
      });
    });

    describe('off', () => {
      it('should remove event listeners', async () => {
        const listener = jest.fn();
        
        eventBus.on('test:event', listener);
        eventBus.off('test:event', listener);
        await eventBus.emit('test:event', {});
        
        expect(listener).not.toHaveBeenCalled();
      });

      it('should handle removing non-existent listeners', () => {
        const listener = jest.fn();
        
        expect(() => {
          eventBus.off('test:event', listener);
        }).not.toThrow();
      });

      it('should only remove the specified listener', async () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        
        eventBus.on('test:event', listener1);
        eventBus.on('test:event', listener2);
        eventBus.off('test:event', listener1);
        await eventBus.emit('test:event', {});
        
        expect(listener1).not.toHaveBeenCalled();
        expect(listener2).toHaveBeenCalled();
      });
    });

    describe('emit', () => {
      it('should emit events', async () => {
        const listener = jest.fn();
        eventBus.on('test:event', listener);
        
        await eventBus.emit('test:event', { data: 'test' });
        
        expect(listener).toHaveBeenCalledWith({ data: 'test' });
      });

      it('should emit to multiple listeners', async () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        
        eventBus.on('test:event', listener1);
        eventBus.on('test:event', listener2);
        
        await eventBus.emit('test:event', { data: 'test' });
        
        expect(listener1).toHaveBeenCalled();
        expect(listener2).toHaveBeenCalled();
      });

      it('should handle async listeners', async () => {
        const listener = jest.fn().mockResolvedValue(undefined);
        eventBus.on('test:event', listener);
        
        await eventBus.emit('test:event', {});
        
        expect(listener).toHaveBeenCalled();
      });

      it('should handle errors in listeners gracefully', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
        const errorListener = jest.fn().mockImplementation(() => {
          throw new Error('Listener error');
        });
        const normalListener = jest.fn();
        
        eventBus.on('test:event', errorListener);
        eventBus.on('test:event', normalListener);
        
        await eventBus.emit('test:event', {});
        
        expect(errorListener).toHaveBeenCalled();
        expect(normalListener).toHaveBeenCalled();
        expect(consoleErrorSpy).toHaveBeenCalled();
        
        consoleErrorSpy.mockRestore();
      });
    });

    describe('once', () => {
      it('should call listener only once', async () => {
        const listener = jest.fn();
        
        eventBus.once('test:event', listener);
        await eventBus.emit('test:event', {});
        await eventBus.emit('test:event', {});
        
        expect(listener).toHaveBeenCalledTimes(1);
      });

      it('should remove listener after first call', async () => {
        const listener = jest.fn();
        
        eventBus.once('test:event', listener);
        await eventBus.emit('test:event', {});
        
        // Listener should be removed, so second emit shouldn't call it
        await eventBus.emit('test:event', {});
        
        expect(listener).toHaveBeenCalledTimes(1);
      });

      it('should handle multiple once listeners', async () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        
        eventBus.once('test:event', listener1);
        eventBus.once('test:event', listener2);
        await eventBus.emit('test:event', {});
        
        expect(listener1).toHaveBeenCalledTimes(1);
        expect(listener2).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('Typed Event Methods', () => {
    describe('onTyped', () => {
      it('should register typed event listeners', async () => {
        const listener = jest.fn();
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
              version: '0.1.0'
            }
          }
        };
        
        eventBus.onTyped('data:updated', listener);
        await eventBus.emitTyped(event);
        
        expect(listener).toHaveBeenCalledWith(event);
      });

      it('should handle multiple typed listeners', async () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: 'test-plugin',
          pluginType: 'presentation',
          version: '0.1.0'
        };
        
        eventBus.onTyped('plugin:loaded', listener1);
        eventBus.onTyped('plugin:loaded', listener2);
        await eventBus.emitTyped(event);
        
        expect(listener1).toHaveBeenCalledWith(event);
        expect(listener2).toHaveBeenCalledWith(event);
      });
    });

    describe('offTyped', () => {
      it('should remove typed event listeners', async () => {
        const listener = jest.fn();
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
              version: '0.1.0'
            }
          }
        };
        
        eventBus.onTyped('data:updated', listener);
        eventBus.offTyped('data:updated', listener);
        await eventBus.emitTyped(event);
        
        expect(listener).not.toHaveBeenCalled();
      });
    });

    describe('emitTyped', () => {
      it('should emit typed events', async () => {
        const listener = jest.fn();
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: 'test-plugin',
          pluginType: 'presentation',
          version: '0.1.0'
        };
        
        eventBus.onTyped('plugin:loaded', listener);
        await eventBus.emitTyped(event);
        
        expect(listener).toHaveBeenCalledWith(event);
      });

      it('should add typed events to history', async () => {
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: 'test-plugin',
          pluginType: 'presentation',
          version: '0.1.0'
        };
        
        await eventBus.emitTyped(event);
        const history = eventBus.getEventHistory();
        
        expect(history).toHaveLength(1);
        expect(history[0]).toEqual(event);
      });

      it('should emit to both typed and legacy listeners', async () => {
        const typedListener = jest.fn();
        const legacyListener = jest.fn();
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: 'test-plugin',
          pluginType: 'presentation',
          version: '0.1.0'
        };
        
        eventBus.onTyped('plugin:loaded', typedListener);
        eventBus.on('plugin:loaded', legacyListener);
        await eventBus.emitTyped(event);
        
        expect(typedListener).toHaveBeenCalledWith(event);
        expect(legacyListener).toHaveBeenCalledWith(event);
      });

      it('should handle errors in typed listeners gracefully', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
        const errorListener = jest.fn().mockImplementation(() => {
          throw new Error('Typed listener error');
        });
        const normalListener = jest.fn();
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: 'test-plugin',
          pluginType: 'presentation',
          version: '0.1.0'
        };
        
        eventBus.onTyped('plugin:loaded', errorListener);
        eventBus.onTyped('plugin:loaded', normalListener);
        await eventBus.emitTyped(event);
        
        expect(errorListener).toHaveBeenCalled();
        expect(normalListener).toHaveBeenCalled();
        expect(consoleErrorSpy).toHaveBeenCalled();
        
        consoleErrorSpy.mockRestore();
      });
    });
  });

  describe('Event History', () => {
    it('should track event history', async () => {
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      const history = eventBus.getEventHistory();
      expect(history).toHaveLength(2);
      expect(history[0]).toEqual(event1);
      expect(history[1]).toEqual(event2);
    });

    it('should limit history size', async () => {
      // Emit more than maxHistorySize (1000) events
      for (let i = 0; i < 1001; i++) {
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: `plugin-${i}`,
          pluginType: 'presentation',
          version: '0.1.0'
        };
        await eventBus.emitTyped(event);
      }
      
      const history = eventBus.getEventHistory();
      expect(history.length).toBeLessThanOrEqual(1000);
    });

    it('should filter history by source', async () => {
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'source1',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'source2',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      const filtered = eventBus.getEventHistory({ source: 'source1' });
      expect(filtered).toHaveLength(1);
      expect(filtered[0].source).toBe('source1');
    });

    it('should filter history by pluginId', async () => {
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      const filtered = eventBus.getEventHistory({ pluginId: 'plugin1' });
      expect(filtered).toHaveLength(1);
      expect((filtered[0] as PluginLoadedEvent).pluginId).toBe('plugin1');
    });

    it('should filter history by correlationId', async () => {
      const correlationId = 'test-correlation-id';
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '0.1.0',
        correlationId
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      const filtered = eventBus.getEventHistory({ correlationId });
      expect(filtered).toHaveLength(1);
      expect(filtered[0].correlationId).toBe(correlationId);
    });

    it('should filter history by timestamp range', async () => {
      const now = Date.now();
      const event1: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: now - 1000,
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      const event2: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: now,
        source: 'test',
        pluginId: 'plugin2',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      
      await eventBus.emitTyped(event1);
      await eventBus.emitTyped(event2);
      
      const filtered = eventBus.getEventHistory({
        timestampRange: {
          start: now - 500,
          end: now + 500
        }
      });
      expect(filtered).toHaveLength(1);
      expect((filtered[0] as PluginLoadedEvent).pluginId).toBe('plugin2');
    });

    it('should clear history', async () => {
      const event: PluginLoadedEvent = {
        type: 'plugin:loaded',
        timestamp: Date.now(),
        source: 'test',
        pluginId: 'plugin1',
        pluginType: 'presentation',
        version: '0.1.0'
      };
      
      await eventBus.emitTyped(event);
      expect(eventBus.getEventHistory()).toHaveLength(1);
      
      eventBus.clearHistory();
      expect(eventBus.getEventHistory()).toHaveLength(0);
    });
  });

  describe('Listener Management', () => {
    describe('removeAllListeners', () => {
      it('should remove all listeners for an event', async () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        
        eventBus.on('test:event', listener1);
        eventBus.on('test:event', listener2);
        eventBus.removeAllListeners('test:event');
        await eventBus.emit('test:event', {});
        
        expect(listener1).not.toHaveBeenCalled();
        expect(listener2).not.toHaveBeenCalled();
      });

      it('should remove all listeners when no event specified', async () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        
        eventBus.on('event1', listener1);
        eventBus.on('event2', listener2);
        eventBus.removeAllListeners();
        
        await eventBus.emit('event1', {});
        await eventBus.emit('event2', {});
        
        expect(listener1).not.toHaveBeenCalled();
        expect(listener2).not.toHaveBeenCalled();
      });

      it('should remove typed listeners as well', async () => {
        const typedListener = jest.fn();
        const legacyListener = jest.fn();
        const event: PluginLoadedEvent = {
          type: 'plugin:loaded',
          timestamp: Date.now(),
          source: 'test',
          pluginId: 'test-plugin',
          pluginType: 'presentation',
          version: '0.1.0'
        };
        
        eventBus.onTyped('plugin:loaded', typedListener);
        eventBus.on('plugin:loaded', legacyListener);
        eventBus.removeAllListeners('plugin:loaded');
        
        await eventBus.emitTyped(event);
        
        expect(typedListener).not.toHaveBeenCalled();
        expect(legacyListener).not.toHaveBeenCalled();
      });
    });

    describe('listenerCount', () => {
      it('should return correct listener count', () => {
        const listener1 = jest.fn();
        const listener2 = jest.fn();
        
        expect(eventBus.listenerCount('test:event')).toBe(0);
        
        eventBus.on('test:event', listener1);
        expect(eventBus.listenerCount('test:event')).toBe(1);
        
        eventBus.on('test:event', listener2);
        expect(eventBus.listenerCount('test:event')).toBe(2);
      });

      it('should count once listeners', () => {
        const listener = jest.fn();
        
        eventBus.once('test:event', listener);
        expect(eventBus.listenerCount('test:event')).toBe(1);
      });

      it('should count typed listeners', () => {
        const listener = jest.fn();
        
        eventBus.onTyped('plugin:loaded', listener);
        expect(eventBus.listenerCount('plugin:loaded')).toBe(1);
      });

      it('should count all listener types', () => {
        const legacyListener = jest.fn();
        const onceListener = jest.fn();
        const typedListener = jest.fn();
        
        eventBus.on('test:event', legacyListener);
        eventBus.once('test:event', onceListener);
        // Register typed listener on the same event to test counting all types
        eventBus.onTyped('test:event' as any, typedListener as any);
        
        expect(eventBus.listenerCount('test:event')).toBe(3);
      });
    });

    describe('getRegisteredEvents', () => {
      it('should return registered legacy event names', () => {
        const listener = jest.fn();
        
        eventBus.on('event1', listener);
        eventBus.on('event2', listener);
        
        const registered = eventBus.getRegisteredEvents();
        expect(registered).toContain('event1');
        expect(registered).toContain('event2');
      });

      it('should not return events with no listeners', () => {
        const listener = jest.fn();
        
        eventBus.on('event1', listener);
        eventBus.off('event1', listener);
        
        const registered = eventBus.getRegisteredEvents();
        expect(registered).not.toContain('event1');
      });

      it('should include once events', () => {
        const listener = jest.fn();
        
        eventBus.once('event1', listener);
        
        const registered = eventBus.getRegisteredEvents();
        expect(registered).toContain('event1');
      });
    });

    describe('getRegisteredTypedEvents', () => {
      it('should return registered typed event names', () => {
        const listener = jest.fn();
        
        eventBus.onTyped('plugin:loaded', listener);
        eventBus.onTyped('data:updated', listener);
        
        const registered = eventBus.getRegisteredTypedEvents();
        expect(registered).toContain('plugin:loaded');
        expect(registered).toContain('data:updated');
      });

      it('should not return events with no listeners', () => {
        const listener = jest.fn();
        
        eventBus.onTyped('plugin:loaded', listener);
        eventBus.offTyped('plugin:loaded', listener);
        
        const registered = eventBus.getRegisteredTypedEvents();
        expect(registered).not.toContain('plugin:loaded');
      });
    });

    describe('getAllRegisteredEvents', () => {
      it('should return all registered events', () => {
        const listener = jest.fn();
        
        eventBus.on('legacy:event', listener);
        eventBus.onTyped('plugin:loaded', listener);
        
        const all = eventBus.getAllRegisteredEvents();
        expect(all.legacy).toContain('legacy:event');
        expect(all.typed).toContain('plugin:loaded');
        expect(all.all).toContain('legacy:event');
        expect(all.all).toContain('plugin:loaded');
      });

      it('should provide event details', () => {
        const listener = jest.fn();
        
        eventBus.on('test:event', listener);
        // Register typed listener on the same event to test 'both' type
        eventBus.onTyped('test:event' as any, listener as any);
        
        const all = eventBus.getAllRegisteredEvents();
        const testEvent = all.details.find(e => e.name === 'test:event');
        
        expect(testEvent).toBeDefined();
        expect(testEvent?.type).toBe('both');
        expect(testEvent?.listenerCount).toBe(2);
      });

      it('should categorize events correctly', () => {
        const listener = jest.fn();
        
        eventBus.on('test:event', listener); // Legacy only
        // Use valid typed events instead of custom ones
        eventBus.onTyped('data:updated', listener as any); // Typed only
        eventBus.on('plugin:loaded', listener); // Both legacy and typed
        eventBus.onTyped('plugin:loaded', listener as any);
        
        const all = eventBus.getAllRegisteredEvents();
        
        const legacyOnly = all.details.find(e => e.name === 'test:event');
        const typedOnly = all.details.find(e => e.name === 'data:updated');
        const both = all.details.find(e => e.name === 'plugin:loaded');
        
        expect(legacyOnly?.type).toBe('legacy');
        expect(typedOnly?.type).toBe('typed');
        expect(both?.type).toBe('both');
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle emitting to non-existent events', async () => {
      await expect(eventBus.emit('non:existent', {})).resolves.not.toThrow();
    });

    it('should handle removing listeners from non-existent events', () => {
      const listener = jest.fn();
      expect(() => {
        eventBus.off('non:existent', listener);
      }).not.toThrow();
    });

    it('should handle empty event names', async () => {
      const listener = jest.fn();
      eventBus.on('', listener);
      await eventBus.emit('', {});
      
      expect(listener).toHaveBeenCalled();
    });

    it('should handle listeners that return promises', async () => {
      const listener = jest.fn().mockResolvedValue('result');
      eventBus.on('test:event', listener);
      
      await eventBus.emit('test:event', {});
      
      expect(listener).toHaveBeenCalled();
    });

    it('should handle multiple rapid emissions', async () => {
      const listener = jest.fn();
      eventBus.on('test:event', listener);
      
      await Promise.all([
        eventBus.emit('test:event', { id: 1 }),
        eventBus.emit('test:event', { id: 2 }),
        eventBus.emit('test:event', { id: 3 })
      ]);
      
      expect(listener).toHaveBeenCalledTimes(3);
    });

    it('should handle listeners that modify state', async () => {
      let counter = 0;
      const listener = jest.fn(() => {
        counter++;
      });
      
      eventBus.on('test:event', listener);
      await eventBus.emit('test:event', {});
      
      expect(counter).toBe(1);
    });
  });
});
