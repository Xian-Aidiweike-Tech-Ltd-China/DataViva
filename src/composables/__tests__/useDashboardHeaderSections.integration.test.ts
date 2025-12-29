/**
 * Integration tests for header sections with title and description
 * Tests actual rendering logic and section combinations
 */

import { describe, it, expect } from '@jest/globals';
import { createSectionFunctions } from '../useDashboardHeader/sections';
import type { DashboardConfig, HeaderConfig } from '@/types/dashboard';
import { computed } from 'vue';

describe('Header Sections - Title and Description Integration Tests', () => {
  const getMergedConfig = (headerConfig: HeaderConfig | undefined): HeaderConfig => {
    return headerConfig || {};
  };

  describe('All Sections - Complete Coverage', () => {
    it('should render all three sections with title and description in different positions', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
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
              flexDirection: 'column',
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
              justifyContent: 'center'
            },
            right: {
              layout: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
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

    it('should render center section when center has content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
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

    it('should render left and right sections when both have content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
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
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });
  });

  describe('Default Behavior', () => {
    it('should not render center section when sections are not defined', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          title: 'Dashboard Title',
          description: 'Dashboard Description'
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(false);
    });

    it('should not render any section when sections are not defined', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          title: 'Dashboard Title'
        },
        pages: []
      }));

      const { 
        shouldRenderLeftSection, 
        shouldRenderCenterSection, 
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle missing metadata gracefully', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: '',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          sections: {
            left: { children: [] },
            center: { children: [] },
            right: { children: [] },
          }
        },
        pages: []
      }));

      const { 
        shouldRenderLeftSection, 
        shouldRenderCenterSection, 
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      // Should not render sections without metadata
      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(false);
    });

    it('should not render sections when all sections are empty', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
          createdAt: '2024-01-01T00:00:00.000Z'
        },
        navigation: {
          type: 'tabs',
          position: 'top',
          defaultPage: 'page-1',
        },
        header: {
          sections: {
            left: { children: [] },
            center: { children: [] },
            right: { children: [] },
          }
        },
        pages: []
      }));

      const { 
        shouldRenderLeftSection, 
        shouldRenderCenterSection, 
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(false);
    });

    it('should render left section when it has content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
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
              flexDirection: 'column',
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
  });

  describe('Section Combinations', () => {
    it('should render left and center when both have content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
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
            }
          }
        },
        pages: []
      }));

      const { 
        shouldRenderLeftSection, 
        shouldRenderCenterSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });

    it('should render center and right when both have content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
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
        shouldRenderCenterSection, 
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });

    it('should render left and right when both have content', () => {
      const dashboard = computed<DashboardConfig | null>(() => ({
        version: '0.1.0',
        metadata: {
          title: 'Dashboard Title',
          description: 'Dashboard Description',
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
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });
  });
});
