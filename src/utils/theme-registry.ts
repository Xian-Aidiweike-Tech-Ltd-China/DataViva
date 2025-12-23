import type { ThemeConfig } from '@/types/dashboard';

export type ThemeContributor = (themeId: string) => Partial<ThemeConfig>;

export interface RegisteredThemeContributor {
  pluginId: string;
  contributor: ThemeContributor;
}

class ThemeRegistry {
  private contributors: Map<string, ThemeContributor> = new Map();

  registerThemeContributor(pluginId: string, contributor: ThemeContributor): void {
    if (!pluginId) {
      throw new Error('[ThemeRegistry] pluginId is required');
    }
    if (typeof contributor !== 'function') {
      throw new Error('[ThemeRegistry] contributor must be a function');
    }
    this.contributors.set(pluginId, contributor);
  }

  unregisterThemeContributor(pluginId: string): void {
    this.contributors.delete(pluginId);
  }

  getRegisteredContributions(): RegisteredThemeContributor[] {
    return Array.from(this.contributors.entries()).map(([pluginId, contributor]) => ({
      pluginId,
      contributor
    }));
  }
}

const themeRegistry = new ThemeRegistry();

export { themeRegistry };
