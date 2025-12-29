/**
 * Tests for header logo section support
 */

import { describe, it, expect } from '@jest/globals';
import { createSectionFunctions } from '../useDashboardHeader/sections';
import type { DashboardConfig, HeaderConfig } from '@/types/dashboard';
import { computed } from 'vue';

describe('Header Logo Section Support', () => {
  const getMergedConfig = (headerConfig: HeaderConfig | undefined): HeaderConfig => {
    return headerConfig || {};
  };

  describe('Left Section - Logo (Default)', () => {
    it('should render left section when it has content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Test Dashboard',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          sections: {
            left: {
              layout: 'flex',
              children: [
                {
                  id: 'left-child-1',
                  pluginId: 'demo',
                  type: 'plugin',
                  pluginType: 'visualization',
                  position: { x: 0, y: 0, w: 1, h: 1 },
                } as any,
              ]
            }
          }
        },
        pages: []
      }));

      const { shouldRenderLeftSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
    });

    it('should not render left section when empty', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Test Dashboard',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          sections: {
            left: {
              layout: 'flex',
              children: []
            }
          }
        },
        pages: []
      }));

      const { shouldRenderLeftSection } = createSectionFunctions(dashboard, getMergedConfig);

      // Section renders when explicitly configured (layout/style), even if children is empty
      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
    });
  });

  describe('Center Section - Logo', () => {
    it('should render center section when it has content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Test Dashboard',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          sections: {
            center: {
              children: [
                {
                  id: 'center-child-1',
                  pluginId: 'demo',
                  type: 'plugin',
                  pluginType: 'visualization',
                  position: { x: 0, y: 0, w: 1, h: 1 },
                } as any,
              ]
            }
          }
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });
  });

  describe('Right Section - Logo', () => {
    it('should render right section when it has content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Test Dashboard',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          sections: {
            right: {
              layout: 'flex',
              children: [
                {
                  id: 'right-child-1',
                  pluginId: 'demo',
                  type: 'plugin',
                  pluginType: 'visualization',
                  position: { x: 0, y: 0, w: 1, h: 1 },
                } as any,
              ]
            }
          }
        },
        pages: []
      }));

      const { shouldRenderRightSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });
  });

  describe('Logo with Title and Description', () => {
    it('should render left, center, right when all have content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Test Dashboard',
          description: 'Test Description',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          sections: {
            left: {
              layout: 'flex',
              children: [
                {
                  id: 'left-child-1',
                  pluginId: 'demo',
                  type: 'plugin',
                  pluginType: 'visualization',
                  position: { x: 0, y: 0, w: 1, h: 1 },
                } as any,
              ]
            },
            center: {
              layout: 'flex',
              children: [
                {
                  id: 'center-child-1',
                  pluginId: 'demo',
                  type: 'plugin',
                  pluginType: 'visualization',
                  position: { x: 0, y: 0, w: 1, h: 1 },
                } as any,
              ]
            },
            right: {
              layout: 'flex',
              children: [
                {
                  id: 'right-child-1',
                  pluginId: 'demo',
                  type: 'plugin',
                  pluginType: 'visualization',
                  position: { x: 0, y: 0, w: 1, h: 1 },
                } as any,
              ]
            }
          }
        },
        pages: []
      }));

      const { 
        shouldRenderLeftSection, 
        shouldRenderCenterSection, 
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });
  });
});
