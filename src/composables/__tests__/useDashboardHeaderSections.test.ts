/**
 * Tests for header sections with title and description support
 */

import { describe, it, expect } from '@jest/globals';
import { createSectionFunctions } from '../useDashboardHeader/sections';
import type { DashboardConfig, HeaderConfig } from '@/types/dashboard';
import { computed } from 'vue';

describe('Header Sections - Title and Description Support', () => {
  const getMergedConfig = (headerConfig: HeaderConfig | undefined): HeaderConfig => {
    return headerConfig || {};
  };

  describe('Left Section - Title and Description', () => {
    it('should render left section when titleSection is "left"', () => {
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
          showTitle: true,
          titleSection: 'left',
          sections: {
            left: {
              layout: 'flex'
            }
          }
        },
        pages: []
      }));

      const { shouldRenderLeftSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
    });

    it('should render left section when descriptionSection is "left"', () => {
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
          showDescription: true,
          descriptionSection: 'left',
          sections: {
            left: {
              layout: 'flex'
            }
          }
        },
        pages: []
      }));

      const { shouldRenderLeftSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
    });

    it('should not render left section title if titleSection is not "left"', () => {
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
          showTitle: true,
          titleSection: 'center', // Not left
          sections: {
            left: {}
          }
        },
        pages: []
      }));

      const { shouldRenderLeftSection } = createSectionFunctions(dashboard, getMergedConfig);

      // Should not render if no other content
      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(false);
    });
  });

  describe('Right Section - Title and Description', () => {
    it('should render right section when titleSection is "right"', () => {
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
          showTitle: true,
          titleSection: 'right',
          sections: {
            right: {
              layout: 'flex'
            }
          }
        },
        pages: []
      }));

      const { shouldRenderRightSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });

    it('should render right section when descriptionSection is "right"', () => {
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
          showDescription: true,
          descriptionSection: 'right',
          sections: {
            right: {
              layout: 'flex'
            }
          }
        },
        pages: []
      }));

      const { shouldRenderRightSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });

    it('should not render right section title if titleSection is not "right"', () => {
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
          showTitle: true,
          titleSection: 'center', // Not right
          sections: {
            right: {}
          }
        },
        pages: []
      }));

      const { shouldRenderRightSection } = createSectionFunctions(dashboard, getMergedConfig);

      // Should not render if no other content
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(false);
    });
  });

  describe('Center Section - Default behavior', () => {
    it('should render center section with title by default', () => {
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
          showTitle: true
          // titleSection defaults to 'center'
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });

    it('should render center section when header.title overrides empty metadata.title', () => {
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
          showTitle: true,
          title: 'Header Override Title'
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });

    it('should render center section when titleSection is explicitly "center"', () => {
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
          showTitle: true,
          titleSection: 'center'
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });
  });

  describe('Multiple Sections - Title and Description', () => {
    it('should allow title in left section while center has description', () => {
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
          showTitle: true,
          showDescription: true,
          titleSection: 'left',
          descriptionSection: 'center',
          sections: {
            left: {
              layout: 'flex'
            }
          }
        },
        pages: []
      }));

      const { shouldRenderLeftSection, shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });

    it('should allow description in right section while center has title', () => {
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
          showTitle: true,
          showDescription: true,
          titleSection: 'center',
          descriptionSection: 'right',
          sections: {
            right: {
              layout: 'flex'
            }
          }
        },
        pages: []
      }));

      const { shouldRenderRightSection, shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });
  });
});
