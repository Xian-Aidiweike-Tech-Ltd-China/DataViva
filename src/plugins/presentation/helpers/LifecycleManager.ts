/**
 * Lifecycle Manager
 * 
 * Handles plugin lifecycle state tracking.
 * This abstracts away lifecycle state management boilerplate.
 */

export class LifecycleManager {
  private isInitialized: boolean = false;
  private isRendered: boolean = false;
  private isLoading: boolean = false;

  /**
   * Mark plugin as initialized
   */
  markInitialized(): void {
    this.isInitialized = true;
  }

  /**
   * Mark plugin as rendered
   */
  markRendered(): void {
    this.isRendered = true;
    this.isLoading = false;
  }

  /**
   * Mark plugin as loading
   */
  markLoading(): void {
    this.isLoading = true;
  }

  /**
   * Mark plugin as not loading
   */
  markNotLoading(): void {
    this.isLoading = false;
  }

  /**
   * Reset lifecycle state
   */
  reset(): void {
    this.isInitialized = false;
    this.isRendered = false;
    this.isLoading = false;
  }

  /**
   * Check if initialized
   */
  getInitialized(): boolean {
    return this.isInitialized;
  }

  /**
   * Check if rendered
   */
  getRendered(): boolean {
    return this.isRendered;
  }

  /**
   * Check if loading
   */
  getLoading(): boolean {
    return this.isLoading;
  }
}

