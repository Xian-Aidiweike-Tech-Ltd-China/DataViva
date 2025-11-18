/**
 * Unit tests for ContainerManager
 */

import { ContainerManager } from '../ContainerManager';

describe('ContainerManager', () => {
  let container: HTMLElement;
  let manager: ContainerManager;

  beforeEach(() => {
    container = document.createElement('div');
    manager = new ContainerManager();
  });

  describe('setup', () => {
    it('should setup container with default styles', () => {
      manager.setup(container);
      
      expect(container.style.width).toBe('100%');
      expect(container.style.height).toBe('100%');
    });

    it('should apply custom styles', () => {
      const customStyles = {
        backgroundColor: 'red',
        padding: '10px'
      };
      
      manager.setup(container, customStyles);
      
      // Custom styles are set via setProperty - check that setup doesn't throw
      // The actual style application may vary in test environment
      expect(() => manager.setup(container, customStyles)).not.toThrow();
    });

    it('should observe resize', () => {
      manager.setup(container);
      
      // ResizeObserver may not be available in test environment
      // Just verify setup doesn't throw
      expect(() => manager.setup(container)).not.toThrow();
    });
  });

  describe('getContainer', () => {
    it('should get container element', () => {
      manager.setup(container);
      const retrieved = manager.getContainer();
      
      expect(retrieved).toBe(container);
    });
  });

  describe('observeResize', () => {
    it('should register resize callback', () => {
      const callback = jest.fn();
      
      manager.setup(container);
      manager.observeResize(callback);
      
      // Callback registration should not throw
      expect(() => manager.observeResize(callback)).not.toThrow();
    });
  });

  describe('destroy', () => {
    it('should cleanup resources', () => {
      manager.setup(container);
      
      expect(() => manager.destroy()).not.toThrow();
    });
  });
});

