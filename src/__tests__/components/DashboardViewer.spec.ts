import { mount } from '@vue/test-utils';
import { createTestingPinia } from '@pinia/testing';
import DashboardViewer from '@/components/DashboardViewer.vue';
import { useDashboardStore } from '@/stores/dashboard';

describe('DashboardViewer', () => {
  const createWrapper = (initialState = {}) => {
    return mount(DashboardViewer, {
      global: {
        plugins: [createTestingPinia({
          createSpy: jest.fn,
          initialState: {
            dashboard: initialState
          }
        })]
      }
    });
  };

  test('renders empty state when no dashboard is loaded', () => {
    const wrapper = createWrapper();
    expect(wrapper.find('.empty-state').exists()).toBe(true);
    expect(wrapper.text()).toContain('No dashboard loaded');
  });

  test('loads and displays dashboard title', async () => {
    const wrapper = createWrapper({
      currentDashboard: {
        version: '1.0.0',
        metadata: { 
          title: 'Test Dashboard',
          description: 'Test Description',
          createdAt: new Date().toISOString()
        },
        navigation: { 
          type: 'tabs', 
          position: 'top', 
          defaultPage: 'page1' 
        },
        pages: []
      }
    });

    expect(wrapper.find('.dashboard-header h2').text()).toBe('Test Dashboard');
  });

  test('displays navigation tabs for multiple pages', async () => {
    const wrapper = createWrapper({
      currentDashboard: {
        version: '1.0.0',
        metadata: { 
          title: 'Multi-page Test',
          description: '',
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
            title: 'First Page', 
            layout: { 
              type: 'grid',
              gridColumns: 12,
              gap: 16
            }, 
            plugins: [] 
          },
          { 
            id: 'page2', 
            title: 'Second Page', 
            layout: { 
              type: 'grid',
              gridColumns: 12,
              gap: 16
            }, 
            plugins: [] 
          }
        ]
      }
    });

    const tabs = wrapper.findAll('.tab-button');
    expect(tabs).toHaveLength(2);
    expect(tabs[0].text()).toBe('First Page');
    expect(tabs[1].text()).toBe('Second Page');
  });
});
