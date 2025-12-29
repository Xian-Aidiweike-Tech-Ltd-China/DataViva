/**
 * Unit tests for useDashboardBackground composable
 * 
 * Tests cover:
 * - Global background configuration merging with priority (dashboard > theme > defaults)
 * - Global background style generation
 * - Page-specific background style generation
 * - Decorative panel style and content generation
 * - SVG background support
 * - Plugin-based backgrounds
 * - Event handling
 */

import { ref, computed } from 'vue';
import { useDashboardBackground } from '../useDashboardBackground';
import type { DashboardConfig, PageConfig } from '@/types/dashboard';
import { globalBackgroundDefaults } from '@/config/defaults/global-background-defaults';
import { pageBackgroundDefaults } from '@/config/defaults/page-background-defaults';

// Mock useDashboardStyles
jest.mock('../useDashboardStyles', () => ({
  useDashboardStyles: jest.fn(() => ({}))
}));

describe('useDashboardBackground', () => {
  let dashboard: ReturnType<typeof ref<DashboardConfig | null>>;
  let backgroundComposable: ReturnType<typeof useDashboardBackground>;

  beforeEach(() => {
    dashboard = ref<DashboardConfig | null>({
      version: '2.0.0',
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
      pages: []
    });
    backgroundComposable = useDashboardBackground(computed<DashboardConfig | null>(() => dashboard.value ?? null));
  });

  describe('getGlobalBackgroundStyle', () => {
    it('should return default style when no global background is configured', () => {
      const style = backgroundComposable.getGlobalBackgroundStyle();
      // When no globalBackground is set, merged config still contains defaults
      // So it returns default container style, not empty
      expect(style.position).toBe(globalBackgroundDefaults.containerStyle?.position);
      expect(style.width).toBe(globalBackgroundDefaults.containerStyle?.width);
      expect(style.height).toBe(globalBackgroundDefaults.containerStyle?.height);
    });

    it('should return default container style when only defaults are available', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid'
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.position).toBe(globalBackgroundDefaults.containerStyle?.position);
      expect(style.top).toBe(globalBackgroundDefaults.containerStyle?.top);
      expect(style.left).toBe(globalBackgroundDefaults.containerStyle?.left);
      expect(style.width).toBe(globalBackgroundDefaults.containerStyle?.width);
      expect(style.height).toBe(globalBackgroundDefaults.containerStyle?.height);
      expect(style.zIndex).toBe(globalBackgroundDefaults.containerStyle?.zIndex);
    });

    it('should apply custom container style from dashboard config', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {
            backgroundColor: '#1a1a2e',
            opacity: 0.9,
            zIndex: 2
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundColor).toBe('#1a1a2e');
      expect(style.opacity).toBe(0.9);
      expect(style.zIndex).toBe(2);
    });

    it('should support gradient background via backgroundImage', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {
            backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundImage).toBe('linear-gradient(135deg, #667eea 0%, #764ba2 100%)');
      expect(style.backgroundSize).toBe('cover');
      expect(style.backgroundPosition).toBe('center');
    });

    it('should support SVG background via data URI', () => {
      const svgDataUri = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzY2N2VlYSIvPjwvc3ZnPg==';
      
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {
            backgroundImage: svgDataUri,
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      // Implementation wraps data URIs in url() for proper CSS format
      expect(style.backgroundImage).toBe(`url("${svgDataUri}")`);
      expect(style.backgroundSize).toBe('cover');
      expect(style.backgroundRepeat).toBe('no-repeat');
    });

    it('should merge theme global background with dashboard config', () => {
      dashboard.value = {
        ...dashboard.value!,
        theme: {
          name: 'test-theme',
          commonStyles: {
            globalBackground: {
              type: 'solid',
              containerStyle: {
                backgroundColor: '#theme-color',
                opacity: 0.8
              }
            }
          }
        },
        globalBackground: {
          type: 'solid',
          containerStyle: {
            backgroundColor: '#dashboard-color',
            zIndex: 3
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      // Dashboard config should override theme
      expect(style.backgroundColor).toBe('#dashboard-color');
      expect(style.zIndex).toBe(3);
      // Theme opacity should be overridden by dashboard (if dashboard doesn't specify, theme would apply)
    });

    it('should handle numeric right and bottom values', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {
            right: 10,
            bottom: 20
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.right).toBe('10px');
      expect(style.bottom).toBe('20px');
    });

    it('should handle string right and bottom values', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {
            right: '10%',
            bottom: '20%'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.right).toBe('10%');
      expect(style.bottom).toBe('20%');
    });

    it('should apply custom styles from merged config', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          styles: {
            filter: 'blur(10px)',
            backdropFilter: 'blur(10px)'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.filter).toBe('blur(10px)');
      expect(style.backdropFilter).toBe('blur(10px)');
    });

    it('should support plugin-based background configuration', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'map',
          pluginId: 'gis',
          version: '1.0.0',
          config: {
            title: 'Global Map Background',
            showHeader: false
          },
          containerStyle: {
            zIndex: 1
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      // Should still generate container style for plugin-based backgrounds
      expect(style.zIndex).toBe(1);
      expect(style.position).toBe('absolute');
    });
  });

  describe('getPageBackgroundStyle', () => {
    it('should return default style when no page background is configured', () => {
      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      // When no page background is set, merged config still contains defaults
      expect(style.position).toBe(pageBackgroundDefaults.containerStyle?.position);
      expect(style.width).toBe(pageBackgroundDefaults.containerStyle?.width);
      expect(style.height).toBe(pageBackgroundDefaults.containerStyle?.height);
    });

    it('should handle string background (simple color)', () => {
      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        background: '#ff0000',
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      
      expect(style.backgroundColor).toBe('#ff0000');
      expect(style.position).toBe(pageBackgroundDefaults.containerStyle?.position);
      expect(style.width).toBe(pageBackgroundDefaults.containerStyle?.width);
      expect(style.height).toBe(pageBackgroundDefaults.containerStyle?.height);
    });

    it('should handle BackgroundConfig object', () => {
      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        background: {
          type: 'solid',
          containerStyle: {
            backgroundColor: '#00ff00',
            opacity: 0.7
          }
        },
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      
      expect(style.backgroundColor).toBe('#00ff00');
      expect(style.opacity).toBe(0.7);
    });

    it('should merge theme page background with page config', () => {
      dashboard.value = {
        ...dashboard.value!,
        theme: {
          name: 'test-theme',
          commonStyles: {
            pageBackground: {
              type: 'solid',
              containerStyle: {
                backgroundColor: '#theme-page-color',
                opacity: 0.8
              }
            }
          }
        }
      };

      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        background: {
          type: 'solid',
          containerStyle: {
            backgroundColor: '#page-color',
            zIndex: 2
          }
        },
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      
      // Page config should override theme
      expect(style.backgroundColor).toBe('#page-color');
      expect(style.zIndex).toBe(2);
    });

    it('should support SVG background in page background', () => {
      const svgDataUri = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwZmYwMCIvPjwvc3ZnPg==';
      
      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        background: {
          type: 'image',
          containerStyle: {
            backgroundImage: svgDataUri,
            backgroundSize: 'contain'
          }
        },
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      
      // Implementation wraps data URIs in url() for proper CSS format
      expect(style.backgroundImage).toBe(`url("${svgDataUri}")`);
      expect(style.backgroundSize).toBe('contain');
    });

    it('should support SVG data URI as string background (same as global background)', () => {
      const svgDataUri = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzAwZmYwMCIvPjwvc3ZnPg==';
      
      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        background: svgDataUri, // String format, not BackgroundConfig object
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      
      // Should be treated as backgroundImage, not backgroundColor
      expect(style.backgroundImage).toBe(`url("${svgDataUri}")`);
      expect(style.backgroundColor).toBeUndefined();
      // For SVG backgrounds, default to 100% 100% if no size is specified (same as global background)
      expect(style.backgroundSize).toBe('100% 100%');
    });
  });

  describe('getDecorativePanelStyle', () => {
    it('should generate style for absolute positioned panel', () => {
      const panel = {
        id: 'panel-1',
        position: {
          type: 'absolute' as const,
          top: '10px',
          left: '20px',
          width: '100px',
          height: '50px'
        },
        styles: {
          backgroundColor: '#ffffff',
          opacity: 0.5
        }
      };

      const style = backgroundComposable.getDecorativePanelStyle(panel, true);
      
      expect(style.position).toBe('absolute');
      expect(style.top).toBe('10px');
      expect(style.left).toBe('20px');
      expect(style.width).toBe('100px');
      expect(style.height).toBe('50px');
      expect(style.backgroundColor).toBe('#ffffff');
      expect(style.opacity).toBe(0.5);
      expect(style.pointerEvents).toBe('none');
    });

    it('should generate style for grid positioned panel', () => {
      // Layout is accessed from dashboard.value, but it's not a direct property of DashboardConfig
      // The code uses (dashboard.value as any)?.layout?.grid, so we use type assertion here
      (dashboard.value as any).layout = {
        type: 'grid',
        grid: {
          columns: 12,
          rows: 24
        }
      };

      const panel = {
        id: 'panel-1',
        position: {
          type: 'grid' as const,
          gridColumn: {
            start: 2,
            end: 5
          },
          gridRow: {
            start: 3,
            end: 6
          }
        },
        styles: {
          backgroundColor: '#ff0000'
        }
      };

      const style = backgroundComposable.getDecorativePanelStyle(panel, false);
      
      expect(style.position).toBe('absolute');
      expect(style.pointerEvents).toBe('none');
      expect(style.backgroundColor).toBe('#ff0000');
      // Grid calculations: column 2-5 (span 3) = 1/12 to 4/12 = 8.33% to 33.33%
      expect(style.left).toBeDefined();
      expect(style.width).toBeDefined();
    });

    it('should apply default z-index for global panels', () => {
      const panel = {
        id: 'panel-1',
        position: {
          type: 'absolute' as const,
          top: '0',
          left: '0'
        }
      };

      const style = backgroundComposable.getDecorativePanelStyle(panel, true);
      
      expect(style.zIndex).toBe(1.5);
    });

    it('should apply default z-index for page panels', () => {
      const panel = {
        id: 'panel-1',
        position: {
          type: 'absolute' as const,
          top: '0',
          left: '0'
        }
      };

      const style = backgroundComposable.getDecorativePanelStyle(panel, false);
      
      expect(style.zIndex).toBe(2.5);
    });

    it('should support gradient background in panel styles', () => {
      const panel = {
        id: 'panel-1',
        position: {
          type: 'absolute' as const,
          top: '0',
          left: '0'
        },
        styles: {
          backgroundGradient: {
            type: 'linear',
            angle: 45,
            colors: ['#ff0000', '#00ff00', '#0000ff']
          }
        }
      };

      const style = backgroundComposable.getDecorativePanelStyle(panel, true);
      
      expect(style.backgroundImage).toBe('linear-gradient(45deg, #ff0000, #00ff00, #0000ff)');
    });

    it('should support radial gradient background in panel styles', () => {
      const panel = {
        id: 'panel-1',
        position: {
          type: 'absolute' as const,
          top: '0',
          left: '0'
        },
        styles: {
          backgroundGradient: {
            type: 'radial',
            position: 'center',
            colors: ['#ff0000', '#0000ff']
          }
        }
      };

      const style = backgroundComposable.getDecorativePanelStyle(panel, true);
      
      expect(style.backgroundImage).toBe('radial-gradient(center, #ff0000, #0000ff)');
    });

    it('should support backdrop filter in panel styles', () => {
      const panel = {
        id: 'panel-1',
        position: {
          type: 'absolute' as const,
          top: '0',
          left: '0'
        },
        styles: {
          backdropFilter: 'blur(10px)',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
        }
      };

      const style = backgroundComposable.getDecorativePanelStyle(panel, true);
      
      expect(style.backdropFilter).toBe('blur(10px)');
      expect(style.boxShadow).toBe('0 4px 6px rgba(0, 0, 0, 0.1)');
    });
  });

  describe('getDecorativePanelContent', () => {
    it('should return text content for text type', () => {
      const panel = {
        id: 'panel-1',
        content: {
          type: 'text',
          value: 'Test Text Content'
        }
      };

      const content = backgroundComposable.getDecorativePanelContent(panel);
      
      expect(content).toBe('Test Text Content');
    });

    it('should return icon content for icon type', () => {
      const panel = {
        id: 'panel-1',
        content: {
          type: 'icon',
          value: '<svg>...</svg>'
        }
      };

      const content = backgroundComposable.getDecorativePanelContent(panel);
      
      expect(content).toBe('<svg>...</svg>');
    });

    it('should return image HTML for image type', () => {
      const panel = {
        id: 'panel-1',
        content: {
          type: 'image',
          value: '/path/to/image.jpg'
        }
      };

      const content = backgroundComposable.getDecorativePanelContent(panel);
      
      expect(content).toContain('<img');
      expect(content).toContain('src="/path/to/image.jpg"');
      expect(content).toContain('alt="Decorative"');
    });

    it('should support SVG images in image type', () => {
      const svgDataUri = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzY2N2VlYSIvPjwvc3ZnPg==';
      
      const panel = {
        id: 'panel-1',
        content: {
          type: 'image',
          value: svgDataUri
        }
      };

      const content = backgroundComposable.getDecorativePanelContent(panel);
      
      expect(content).toContain(`src="${svgDataUri}"`);
    });

    it('should return HTML content for html type', () => {
      const panel = {
        id: 'panel-1',
        content: {
          type: 'html',
          html: '<div class="custom">Custom HTML</div>'
        }
      };

      const content = backgroundComposable.getDecorativePanelContent(panel);
      
      expect(content).toBe('<div class="custom">Custom HTML</div>');
    });

    it('should return empty string when no content is provided', () => {
      const panel = {
        id: 'panel-1'
      };

      const content = backgroundComposable.getDecorativePanelContent(panel);
      
      expect(content).toBe('');
    });

    it('should return empty string for unknown content type', () => {
      const panel = {
        id: 'panel-1',
        content: {
          type: 'unknown',
          value: 'some value'
        }
      };

      const content = backgroundComposable.getDecorativePanelContent(panel);
      
      expect(content).toBe('');
    });
  });

  describe('Event Handlers', () => {
    it('should have handleGlobalBackgroundEvent function', () => {
      expect(typeof backgroundComposable.handleGlobalBackgroundEvent).toBe('function');
      
      // Should not throw when called
      expect(() => {
        backgroundComposable.handleGlobalBackgroundEvent({ type: 'test', data: {} });
      }).not.toThrow();
    });

    it('should have handlePageBackgroundEvent function', () => {
      expect(typeof backgroundComposable.handlePageBackgroundEvent).toBe('function');
      
      // Should not throw when called
      expect(() => {
        backgroundComposable.handlePageBackgroundEvent({ type: 'test', data: {} });
      }).not.toThrow();
    });
  });

  describe('Priority and Merging', () => {
    it('should prioritize dashboard config over theme and defaults', () => {
      dashboard.value = {
        ...dashboard.value!,
        theme: {
          name: 'test-theme',
          commonStyles: {
            globalBackground: {
              type: 'solid',
              containerStyle: {
                backgroundColor: '#theme-color',
                opacity: 0.5,
                zIndex: 10
              }
            }
          }
        },
        globalBackground: {
          type: 'solid',
          containerStyle: {
            backgroundColor: '#dashboard-color',
            opacity: 0.9,
            zIndex: 20
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      // Dashboard config should win
      expect(style.backgroundColor).toBe('#dashboard-color');
      expect(style.opacity).toBe(0.9);
      expect(style.zIndex).toBe(20);
    });

    it('should use theme when dashboard config is not provided', () => {
      dashboard.value = {
        ...dashboard.value!,
        theme: {
          name: 'test-theme',
          commonStyles: {
            globalBackground: {
              type: 'solid',
              containerStyle: {
                backgroundColor: '#theme-color',
                opacity: 0.7
              }
            }
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundColor).toBe('#theme-color');
      expect(style.opacity).toBe(0.7);
    });

    it('should use defaults when neither dashboard nor theme is provided', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid'
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.position).toBe(globalBackgroundDefaults.containerStyle?.position);
      expect(style.zIndex).toBe(globalBackgroundDefaults.containerStyle?.zIndex);
    });
  });

  describe('Edge Cases', () => {
    it('should handle null dashboard gracefully', () => {
      dashboard.value = null;
      
      const style = backgroundComposable.getGlobalBackgroundStyle();
      // When dashboard is null, merged config still contains defaults
      expect(style.position).toBe(globalBackgroundDefaults.containerStyle?.position);
      expect(style.width).toBe(globalBackgroundDefaults.containerStyle?.width);
    });

    it('should handle undefined page gracefully', () => {
      const style = backgroundComposable.getPageBackgroundStyle(undefined);
      // When page is undefined, merged config still contains defaults
      expect(style.position).toBe(pageBackgroundDefaults.containerStyle?.position);
      expect(style.width).toBe(pageBackgroundDefaults.containerStyle?.width);
    });

    it('should handle empty containerStyle object', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {}
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      // Should use defaults for missing properties
      expect(style.position).toBe(globalBackgroundDefaults.containerStyle?.position);
      expect(style.width).toBe(globalBackgroundDefaults.containerStyle?.width);
    });

    it('should handle backgroundAttachment property', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {
            backgroundImage: 'url(/image.jpg)',
            backgroundAttachment: 'fixed'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundAttachment).toBe('fixed');
    });

    it('should handle overflow property', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          containerStyle: {
            overflow: 'hidden'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.overflow).toBe('hidden');
    });

    it('should support root-level color property for solid type', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          color: 'blue'
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundColor).toBe('blue');
    });

    it('should support config.color property for solid type', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          config: {
            color: 'red'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundColor).toBe('red');
    });

    it('should prioritize containerStyle.backgroundColor over root color', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          color: 'blue',
          containerStyle: {
            backgroundColor: 'green'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundColor).toBe('green');
    });

    it('should prioritize root color over config.color', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'solid',
          color: 'blue',
          config: {
            color: 'red'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      expect(style.backgroundColor).toBe('blue');
    });

    it('should support root-level color in page background', () => {
      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        background: {
          type: 'solid',
          color: 'purple'
        },
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      
      expect(style.backgroundColor).toBe('purple');
    });

    it('should support config.color in page background', () => {
      const page: PageConfig = {
        id: 'test-page',
        title: 'Test Page',
        background: {
          type: 'solid',
          config: {
            color: 'orange'
          }
        },
        children: []
      };

      const style = backgroundComposable.getPageBackgroundStyle(page);
      
      expect(style.backgroundColor).toBe('orange');
    });

    it('should not apply color for non-solid types', () => {
      dashboard.value = {
        ...dashboard.value!,
        globalBackground: {
          type: 'image',
          color: 'blue',
          config: {
            color: 'red'
          }
        }
      };

      const style = backgroundComposable.getGlobalBackgroundStyle();
      
      // Should not have backgroundColor from color/config.color for non-solid types
      // Default backgroundColor is 'transparent', but color/config.color should not override it
      expect(style.backgroundColor).toBe('transparent');
      // Verify that color/config.color were not used (they would be 'blue' or 'red' if applied)
      expect(style.backgroundColor).not.toBe('blue');
      expect(style.backgroundColor).not.toBe('red');
    });
  });
});



