/**
 * Container Manager
 * 
 * Handles container setup, styling, and resize observation.
 * This abstracts away container management boilerplate.
 */

export class ContainerManager {
  private container: HTMLElement | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private resizeHandler: (() => void) | null = null;
  private resizeCallback?: (width: number, height: number) => void;

  /**
   * Setup container with default styles
   */
  setup(container: HTMLElement, customStyles?: Record<string, string>): void {
    this.container = container;
    
    // Apply default container styles
    container.style.width = '100%';
    container.style.height = '100%';
    container.style.minHeight = '0';
    container.style.minWidth = '0';
    container.style.display = 'block';
    container.style.boxSizing = 'border-box';
    container.style.position = 'relative';
    
    // Apply custom styles if provided
    if (customStyles) {
      Object.entries(customStyles).forEach(([key, value]) => {
        container.style.setProperty(key, value);
      });
    }
  }

  /**
   * Setup resize observer
   */
  observeResize(callback: (width: number, height: number) => void, debounceMs: number = 150): void {
    if (!this.container) return;
    
    this.resizeCallback = callback;
    
    // Clean up existing observer
    this.cleanupResize();
    
    // Create debounced resize handler
    let resizeTimeout: number | null = null;
    const debouncedResize = () => {
      if (resizeTimeout) {
        clearTimeout(resizeTimeout);
      }
      resizeTimeout = window.setTimeout(() => {
        if (this.container && this.resizeCallback) {
          const width = this.container.clientWidth || this.container.offsetWidth || this.container.getBoundingClientRect().width;
          const height = this.container.clientHeight || this.container.offsetHeight || this.container.getBoundingClientRect().height;
          if (width > 0 && height > 0) {
            this.resizeCallback(width, height);
          }
        }
      }, debounceMs);
    };
    
    // Setup window resize listener
    this.resizeHandler = debouncedResize;
    window.addEventListener('resize', this.resizeHandler);
    
    // Setup ResizeObserver
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            debouncedResize();
            break;
          }
        }
      });
      this.resizeObserver.observe(this.container);
    }
  }

  /**
   * Get container element
   */
  getContainer(): HTMLElement | null {
    return this.container;
  }

  /**
   * Cleanup resize observers
   */
  cleanupResize(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
  }

  /**
   * Cleanup everything
   */
  destroy(): void {
    this.cleanupResize();
    this.container = null;
    this.resizeCallback = undefined;
  }
}

