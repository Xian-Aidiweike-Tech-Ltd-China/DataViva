/**
 * Unit tests for Event Bus
 */

import { eventBus } from '../index';

describe('Event Bus', () => {
  beforeEach(() => {
    // Clear all listeners before each test
    jest.clearAllMocks();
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
  });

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
  });

  describe('once', () => {
    it('should call listener only once', async () => {
      const listener = jest.fn();
      
      eventBus.once('test:event', listener);
      await eventBus.emit('test:event', {});
      await eventBus.emit('test:event', {});
      
      expect(listener).toHaveBeenCalledTimes(1);
    });
  });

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
  });
});

