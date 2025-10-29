import { BaseVisualizationPlugin } from '../../BaseVisualizationPlugin';
import type { PluginMetadata } from '@/types/plugin';
import type { PluginType } from '@/types/dashboard';
import type { NavigationPluginConfig } from './types';

/**
 * Base Navigation Plugin
 * 
 * A highly customizable navigation plugin system for dashboard page navigation.
 * Supports multiple navigation types including buttons, tabs, and custom layouts.
 */
export default class NavigationPlugin extends BaseVisualizationPlugin {
  readonly metadata: PluginMetadata = {
    id: 'navigation',
    name: 'Navigation Plugin',
    version: '1.0.0',
    type: 'control' as PluginType,
    description: 'Highly customizable navigation plugin for dashboard page switching',
    author: 'Visualization Platform Team',
    capabilities: ['render', 'update', 'resize', 'interactive', 'customizable'],
    category: 'visualization'
  };

  private config: NavigationPluginConfig = {
    type: 'buttons',
    pages: []
  };
  protected container: HTMLElement | undefined = undefined;
  private activePageId: string = '';
  private onPageChange?: (pageId: string) => void;

  constructor() {
    super();
  }

  async initialize(config?: any): Promise<void> {
    this.config = { ...this.config, ...config };
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!(container instanceof HTMLElement)) {
      throw new Error('Container must be an HTMLElement');
    }
    
    this.container = container;
    this.config = { ...this.config, ...config };
    
    // Set up page change callback if provided
    if (config?.onPageChange) {
      this.onPageChange = config.onPageChange;
    }
    
    if (config?.activePageId) {
      this.activePageId = config.activePageId;
    }

    this.renderNavigation();
  }

  async update(data: any, config?: any): Promise<void> {
    if (config) {
      this.config = { ...this.config, ...config };
      
      if (config.activePageId) {
        this.activePageId = config.activePageId;
      }
      
      // Re-render with new config
      if (this.container) {
        this.renderNavigation();
      }
    }
  }

  resize(): void {
    // Navigation is responsive by default
  }

  async destroy(): Promise<void> {
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  setTheme(theme: string | object): void {
    // Theme can be applied via config
  }

  /**
   * Render the navigation based on type
   */
  private renderNavigation(): void {
    if (!this.container) return;

    this.container.innerHTML = '';
    this.container.className = 'navigation-plugin';

    switch (this.config.type) {
      case 'buttons':
        this.renderButtonNavigation();
        break;
      case 'tabs':
        this.renderTabNavigation();
        break;
      case 'sidebar':
        this.renderSidebarNavigation();
        break;
      case 'breadcrumb':
        this.renderBreadcrumbNavigation();
        break;
      default:
        this.renderButtonNavigation();
    }
  }

  /**
   * Render button-based navigation
   */
  private renderButtonNavigation(): void {
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = this.getButtonContainerStyle();

    this.config.pages.forEach(page => {
      const button = document.createElement('button');
      button.textContent = page.title;
      button.className = 'navigation-button';
      button.style.cssText = this.getButtonStyle(page.id === this.activePageId);
      
      if (page.icon) {
        button.innerHTML = `<span class="nav-icon">${page.icon}</span> ${page.title}`;
      }

      button.addEventListener('click', () => {
        this.handlePageClick(page.id);
      });

      buttonContainer.appendChild(button);
    });

    this.container?.appendChild(buttonContainer);
  }

  /**
   * Render tab-based navigation
   */
  private renderTabNavigation(): void {
    const tabContainer = document.createElement('div');
    tabContainer.className = 'navigation-tabs';
    tabContainer.style.cssText = this.getTabContainerStyle();

    this.config.pages.forEach(page => {
      const tab = document.createElement('button');
      tab.textContent = page.title;
      tab.className = 'navigation-tab';
      tab.style.cssText = this.getTabStyle(page.id === this.activePageId);
      
      if (page.icon) {
        tab.innerHTML = `<span class="nav-icon">${page.icon}</span> ${page.title}`;
      }

      tab.addEventListener('click', () => {
        this.handlePageClick(page.id);
      });

      tabContainer.appendChild(tab);
    });

    this.container?.appendChild(tabContainer);
  }

  /**
   * Render sidebar navigation
   */
  private renderSidebarNavigation(): void {
    const sidebarContainer = document.createElement('div');
    sidebarContainer.className = 'navigation-sidebar';
    sidebarContainer.style.cssText = this.getSidebarContainerStyle();

    this.config.pages.forEach(page => {
      const item = document.createElement('div');
      item.className = 'sidebar-item';
      item.style.cssText = this.getSidebarItemStyle(page.id === this.activePageId);
      
      if (page.icon) {
        item.innerHTML = `
          <span class="sidebar-icon">${page.icon}</span>
          <span class="sidebar-title">${page.title}</span>
        `;
      } else {
        item.textContent = page.title;
      }

      item.addEventListener('click', () => {
        this.handlePageClick(page.id);
      });

      sidebarContainer.appendChild(item);
    });

    this.container?.appendChild(sidebarContainer);
  }

  /**
   * Render breadcrumb navigation
   */
  private renderBreadcrumbNavigation(): void {
    const breadcrumbContainer = document.createElement('nav');
    breadcrumbContainer.className = 'navigation-breadcrumb';
    breadcrumbContainer.style.cssText = this.getBreadcrumbContainerStyle();

    this.config.pages.forEach((page, index) => {
      const item = document.createElement('span');
      item.className = 'breadcrumb-item';
      item.textContent = page.title;
      
      if (index < this.config.pages.length - 1) {
        item.innerHTML += ' <span class="breadcrumb-separator">/</span> ';
      }

      item.addEventListener('click', () => {
        this.handlePageClick(page.id);
      });

      breadcrumbContainer.appendChild(item);
    });

    this.container?.appendChild(breadcrumbContainer);
  }

  /**
   * Handle page click
   */
  private handlePageClick(pageId: string): void {
    if (this.onPageChange) {
      this.onPageChange(pageId);
    }
    
    // Emit navigation event
    this.broadcastToPlugins('navigate', {
      target: pageId,
      timestamp: Date.now()
    }, { scope: 'dashboard' });

    // Update active state
    this.activePageId = pageId;
    this.renderNavigation();
  }

  /**
   * Get button container style
   */
  private getButtonContainerStyle(): string {
    const alignment = this.config.alignment || {};
    return `
      display: flex;
      flex-direction: ${this.config.direction || 'row'};
      gap: ${this.config.gap || '8px'};
      justify-content: ${alignment.horizontal || 'center'};
      align-items: ${alignment.vertical || 'center'};
      flex-wrap: ${this.config.wrap ? 'wrap' : 'nowrap'};
      ${this.config.containerStyle || ''}
    `;
  }

  /**
   * Get button style
   */
  private getButtonStyle(isActive: boolean): string {
    const style = this.config.buttonStyle || {};
    const activeStyle = style.active || {};
    const baseStyle = style.base || {};
    
    return `
      padding: ${baseStyle.padding || '8px 16px'};
      font-size: ${baseStyle.fontSize || '14px'};
      border-radius: ${baseStyle.borderRadius || '4px'};
      border: ${baseStyle.border || '1px solid #e0e0e0'};
      background-color: ${isActive ? (activeStyle.backgroundColor || '#1890ff') : (baseStyle.backgroundColor || 'transparent')};
      color: ${isActive ? (activeStyle.color || '#ffffff') : (baseStyle.color || '#333')};
      cursor: pointer;
      transition: all 0.2s;
    `;
  }

  /**
   * Get tab container style
   */
  private getTabContainerStyle(): string {
    return `
      display: flex;
      gap: 0;
      border-bottom: 2px solid #e0e0e0;
    `;
  }

  /**
   * Get tab style
   */
  private getTabStyle(isActive: boolean): string {
    const style = this.config.tabStyle || {};
    const activeStyle = style.active || {};
    const baseStyle = style.base || {};
    
    return `
      padding: ${baseStyle.padding || '8px 16px'};
      font-size: ${baseStyle.fontSize || '14px'};
      border: none;
      border-bottom: ${isActive ? `2px solid ${activeStyle.borderColor || '#1890ff'}` : '2px solid transparent'};
      background-color: transparent;
      color: ${isActive ? (activeStyle.color || '#1890ff') : (baseStyle.color || '#666')};
      cursor: pointer;
      transition: all 0.2s;
    `;
  }

  /**
   * Get sidebar container style
   */
  private getSidebarContainerStyle(): string {
    return `
      display: flex;
      flex-direction: column;
      gap: 4px;
    `;
  }

  /**
   * Get sidebar item style
   */
  private getSidebarItemStyle(isActive: boolean): string {
    const style = this.config.sidebarStyle || {};
    const activeStyle = style.active || {};
    const baseStyle = style.base || {};
    
    return `
      display: flex;
      align-items: center;
      gap: 8px;
      padding: ${baseStyle.padding || '12px 16px'};
      font-size: ${baseStyle.fontSize || '14px'};
      border-radius: ${baseStyle.borderRadius || '4px'};
      background-color: ${isActive ? (activeStyle.backgroundColor || '#e6f4ff') : 'transparent'};
      color: ${isActive ? (activeStyle.color || '#1890ff') : (baseStyle.color || '#333')};
      cursor: pointer;
      transition: all 0.2s;
    `;
  }

  /**
   * Get breadcrumb container style
   */
  private getBreadcrumbContainerStyle(): string {
    return `
      display: flex;
      gap: 4px;
      font-size: 14px;
    `;
  }
}

