/**
 * Unit tests for LifecycleManager
 */

import { LifecycleManager } from '../LifecycleManager';

describe('LifecycleManager', () => {
  let manager: LifecycleManager;

  beforeEach(() => {
    manager = new LifecycleManager();
  });

  describe('markInitialized', () => {
    it('should mark as initialized', () => {
      manager.markInitialized();
      
      expect(manager.getInitialized()).toBe(true);
    });
  });

  describe('markRendered', () => {
    it('should mark as rendered', () => {
      manager.markRendered();
      
      expect(manager.getRendered()).toBe(true);
    });
  });

  describe('markLoading', () => {
    it('should mark as loading', () => {
      manager.markLoading();
      
      expect(manager.getLoading()).toBe(true);
    });
  });

  describe('markNotLoading', () => {
    it('should mark as not loading', () => {
      manager.markLoading();
      manager.markNotLoading();
      
      expect(manager.getLoading()).toBe(false);
    });
  });

  describe('reset', () => {
    it('should reset all states', () => {
      manager.markInitialized();
      manager.markRendered();
      manager.markLoading();
      
      manager.reset();
      
      expect(manager.getInitialized()).toBe(false);
      expect(manager.getRendered()).toBe(false);
      expect(manager.getLoading()).toBe(false);
    });
  });
});

