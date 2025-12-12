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
    it('should render left section when logoSection is "left"', () => {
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
          showLogo: true,
          logoSection: 'left',
          logo: {
            src: '/logo.png'
          },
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

    it('should render left section when logoSection is not specified (defaults to left)', () => {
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
          showLogo: true,
          logo: {
            src: '/logo.png'
          },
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
  });

  describe('Center Section - Logo', () => {
    it('should render center section when logoSection is "center"', () => {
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
          showLogo: true,
          logoSection: 'center',
          logo: {
            src: '/logo.png'
          }
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });
  });

  describe('Right Section - Logo', () => {
    it('should render right section when logoSection is "right"', () => {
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
          showLogo: true,
          logoSection: 'right',
          logo: {
            src: '/logo.png'
          },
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
  });

  describe('Logo with Title and Description', () => {
    it('should allow logo in left, title in center, description in right', () => {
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
          showLogo: true,
          showTitle: true,
          showDescription: true,
          logoSection: 'left',
          titleSection: 'center',
          descriptionSection: 'right',
          logo: {
            src: '/logo.png'
          },
          sections: {
            left: {
              layout: 'flex'
            },
            right: {
              layout: 'flex'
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
