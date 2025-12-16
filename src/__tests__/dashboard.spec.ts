import { DashboardConfig } from '@/types/dashboard';

describe('Dashboard Schema Validation', () => {
  const validDashboard: DashboardConfig = {
    version: '0.1.0',
    metadata: {
      title: 'Test Dashboard',
      description: 'Test description',
      createdAt: new Date().toISOString()
    },
    navigation: {
      type: 'tabs',
      position: 'top',
      defaultPage: 'page1'
    },
    pages: [
      {
        id: 'page1',
        title: 'Test Page',
        layout: {
          type: 'grid',
          gridColumns: 12,
          gap: 16
        },
        plugins: [
          {
            id: 'test-plugin',
            type: 'visualization',
            pluginId: 'echarts',
            position: { x: 0, y: 0, w: 6, h: 6 },
            config: {
              type: 'bar',
              data: {
                categories: ['A', 'B'],
                series: [{ data: [1, 2] }]
              }
            }
          }
        ]
      }
    ]
  };

  test('should validate a correct dashboard schema', () => {
    expect(validateDashboard(validDashboard)).toBe(true);
  });

  test('should invalidate schema with missing version', () => {
    const invalid = { ...validDashboard, version: undefined } as any;
    expect(validateDashboard(invalid)).toBe(false);
  });

  test('should invalidate schema with missing pages', () => {
    const invalid = { ...validDashboard, pages: [] };
    expect(validateDashboard(invalid)).toBe(false);
  });

  test('should validate schema with optional fields', () => {
    const withOptional = {
      ...validDashboard,
      theme: { primaryColor: '#007bff' },
      permissions: { roles: ['admin'] }
    };
    expect(validateDashboard(withOptional)).toBe(true);
  });
});

function validateDashboard(dashboard: any): boolean {
  // Basic type checking
  if (typeof dashboard !== 'object' || dashboard === null) return false;
  
  // Required fields
  if (typeof dashboard.version !== 'string') return false;
  if (typeof dashboard.metadata !== 'object') return false;
  if (typeof dashboard.metadata.title !== 'string') return false;
  if (typeof dashboard.navigation !== 'object') return false;
  if (!Array.isArray(dashboard.pages)) return false;
  
  // Navigation validation
  const nav = dashboard.navigation;
  const validNavTypes = ['tabs', 'sidebar', 'breadcrumb', 'dropdown', 'none'];
  const validNavPositions = ['top', 'left', 'right', 'bottom'];
  
  if (!validNavTypes.includes(nav.type)) return false;
  if (!validNavPositions.includes(nav.position)) return false;
  if (typeof nav.defaultPage !== 'string') return false;
  
  // Pages validation - pages array can be empty
  // No minimum length requirement
  
  for (const page of dashboard.pages) {
    if (typeof page.id !== 'string') return false;
    if (typeof page.title !== 'string') return false;
    if (typeof page.layout !== 'object') return false;
    // plugins is optional, but if present must be an array
    if (page.plugins !== undefined && !Array.isArray(page.plugins)) return false;
    
    // Basic plugin validation
    for (const plugin of (page.plugins || [])) {
      if (typeof plugin.id !== 'string') return false;
      if (typeof plugin.type !== 'string') return false;
      if (typeof plugin.pluginId !== 'string') return false;
      if (typeof plugin.position !== 'object') return false;
    }
  }
  
  return true;
}
