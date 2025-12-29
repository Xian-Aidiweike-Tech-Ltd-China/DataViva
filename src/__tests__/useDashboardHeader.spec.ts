import { computed } from 'vue';
import { useDashboardHeader } from '@/composables/useDashboardHeader';
import type { DashboardConfig, HeaderConfig } from '@/types/dashboard';

describe('useDashboardHeader section rendering', () => {
  const baseDashboard: DashboardConfig = {
    version: '0.1.0',
    metadata: {
      title: 'Demo Dashboard',
      description: 'Demo description',
      createdAt: '2024-01-01T00:00:00.000Z',
    },
    navigation: {
      type: 'tabs',
      position: 'top',
      defaultPage: 'page-1',
    },
    pages: [],
  };

  const createComposable = (header?: HeaderConfig) => {
    const dashboard = computed<DashboardConfig | null>(() => ({
      ...baseDashboard,
      header,
    }));
    return useDashboardHeader(dashboard);
  };

  test('center section renders when it has content', () => {
    const header: HeaderConfig = {
      sections: {
        left: {
          children: [],
        },
        center: {
          children: [
            {
              id: 'child-1',
              pluginId: 'demo',
              type: 'plugin',
              pluginType: 'visualization',
              position: { x: 0, y: 0, w: 1, h: 1 },
            } as any,
          ],
        },
      },
    };
    const composable = createComposable(header);

    // Center section should render when it has content
    expect(composable.shouldRenderCenterSection(header)).toBe(true);
  });

  test('center section does not render when empty', () => {
    const header: HeaderConfig = {
      sections: {
        center: {
          children: [],
        },
      },
    };
    const composable = createComposable(header);

    expect(composable.shouldRenderCenterSection(header)).toBe(false);
  });

  test('renders center section when center has children', () => {
    const header: HeaderConfig = {
      sections: {
        center: {
          children: [
            {
              id: 'child-1',
              pluginId: 'demo',
              type: 'plugin',
              pluginType: 'visualization',
              position: { x: 0, y: 0, w: 1, h: 1 },
            } as any,
          ],
        },
      },
    };
    const composable = createComposable(header);

    expect(composable.shouldRenderCenterSection(header)).toBe(true);
  });

  test('usesSections returns false when header is undefined', () => {
    const composable = createComposable(undefined);

    expect(composable.usesSections(undefined)).toBe(false);
  });

  test('usesSections returns false when sections is not defined', () => {
    const header: HeaderConfig = {
      titlePosition: {
        gridColumn: { start: 1, span: 8 },
        gridRow: { start: 1, span: 1 },
      },
    };
    const composable = createComposable(header);

    expect(composable.usesSections(header)).toBe(false);
  });

  test('usesSections returns true when sections property is defined', () => {
    const header: HeaderConfig = {
      sections: {
        center: {},
      },
    };
    const composable = createComposable(header);

    expect(composable.usesSections(header)).toBe(true);
  });

  test('usesSections returns true even when header uses grid layout with sections', () => {
    const header: HeaderConfig = {
      gridColumns: 12,
      sections: {
        center: {},
      },
    };
    const composable = createComposable(header);

    // Should use sections structure when sections is defined, even with grid layout
    expect(composable.usesSections(header)).toBe(true);
  });

  test('getCenterSection returns empty when center section is not defined', () => {
    const header: HeaderConfig = {
      titlePosition: {
        gridColumn: { start: 1, span: 8 },
      },
    };
    const composable = createComposable(header);

    const centerSection = composable.getCenterSection(header);

    expect(centerSection).toEqual({});
  });

  test('getCenterSection uses explicit section when defined', () => {
    const header: HeaderConfig = {
      sections: {
        center: {
          layout: 'flex',
          flexDirection: 'column',
        },
      },
    };
    const composable = createComposable(header);

    const centerSection = composable.getCenterSection(header);

    // Should use explicitly defined section
    expect(centerSection).toEqual({
      layout: 'flex',
      flexDirection: 'column',
    });
  });

  test('shouldRenderLeftSection returns true only when left section has content', () => {
    const header: HeaderConfig = {
      sections: {
        left: {
          children: [
            {
              id: 'left-child-1',
              pluginId: 'demo',
              type: 'plugin',
              pluginType: 'visualization',
              position: { x: 0, y: 0, w: 1, h: 1 },
            } as any,
          ],
        },
      },
    };
    const composable = createComposable(header);

    expect(composable.shouldRenderLeftSection(header)).toBe(true);
    expect(composable.shouldRenderCenterSection(header)).toBe(false);
  });
});
