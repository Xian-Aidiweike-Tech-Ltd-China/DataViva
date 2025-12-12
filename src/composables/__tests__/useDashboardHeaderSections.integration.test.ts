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
          showTitle: true,
          showDescription: true,
          titleSection: 'left',
          descriptionSection: 'right',
          sections: {
            left: {
              layout: 'flex',
              flexDirection: 'column'
            },
            center: {
              layout: 'flex',
              justifyContent: 'center'
            },
            right: {
              layout: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end'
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
      // Center section renders because it has section configuration (layout: 'flex', justifyContent: 'center')
      // even though title/description are in left/right sections
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });

    it('should render center section when title and description are both in center', () => {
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
          showTitle: true,
          showDescription: true,
          titleSection: 'center',
          descriptionSection: 'center'
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });

    it('should render left and right sections when title and description are split', () => {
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
          showTitle: true,
          showDescription: true,
          titleSection: 'left',
          descriptionSection: 'right',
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
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });
  });

  describe('Default Behavior', () => {
    it('should default to center section when titleSection and descriptionSection are not specified', () => {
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
          showTitle: true,
          showDescription: true
          // titleSection and descriptionSection default to 'center'
        },
        pages: []
      }));

      const { shouldRenderCenterSection } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });

    it('should only render center when only title is shown and defaults to center', () => {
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
          showTitle: true,
          showDescription: false
        },
        pages: []
      }));

      const { 
        shouldRenderLeftSection, 
        shouldRenderCenterSection, 
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(false);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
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
          showTitle: true,
          showDescription: true,
          titleSection: 'left',
          descriptionSection: 'right'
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

    it('should handle showTitle and showDescription being false', () => {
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
          showTitle: false,
          showDescription: false,
          titleSection: 'left',
          descriptionSection: 'right'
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

    it('should handle titleSection and descriptionSection with same value', () => {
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
          showTitle: true,
          showDescription: true,
          titleSection: 'left',
          descriptionSection: 'left',
          sections: {
            left: {
              layout: 'flex',
              flexDirection: 'column'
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
    it('should support title in left, description in center', () => {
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

      const { 
        shouldRenderLeftSection, 
        shouldRenderCenterSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
    });

    it('should support title in center, description in right', () => {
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

      const { 
        shouldRenderCenterSection, 
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderCenterSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });

    it('should support title in right, description in left', () => {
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
          showTitle: true,
          showDescription: true,
          titleSection: 'right',
          descriptionSection: 'left',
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
        shouldRenderRightSection 
      } = createSectionFunctions(dashboard, getMergedConfig);

      expect(shouldRenderLeftSection(dashboard.value?.header)).toBe(true);
      expect(shouldRenderRightSection(dashboard.value?.header)).toBe(true);
    });
  });
});
