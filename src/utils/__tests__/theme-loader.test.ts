jest.mock('@/config/themes/plugin-contributions', () => ({
  loadPluginThemeContributions: jest.fn().mockResolvedValue({})
}));

jest.mock('@/utils/plugin-theme-loader', () => ({
  discoverPluginThemeContributions: jest.fn().mockResolvedValue([]),
  mergePluginThemeContributions: (baseTheme: any) => baseTheme
}));

import { loadThemeWithInheritance, resolveThemeConfigInput } from '@/utils/theme-loader';
import { loadPluginThemeContributions } from '@/config/themes/plugin-contributions';

const mockedPluginThemeContributions = loadPluginThemeContributions as jest.MockedFunction<typeof loadPluginThemeContributions>;

jest.mock('@/config/themes', () => {
  const mockTheme = {
    name: 'Factory Dark',
    tokens: {
      colors: {
        primary: '#1f2937',
        secondary: '#3b82f6'
      }
    },
    commonStyles: {},
    backgrounds: {}
  };

  return {
    getBuiltInTheme: (id: string) => (id === 'factory-dark' ? mockTheme : null),
    isBuiltInTheme: (id: string) => id === 'factory-dark',
    getBuiltInThemeUrls: () => [
      '/themes/factory-dark/theme-tokens.json',
      '/themes/factory-dark/theme-common-styles.json',
      '/themes/factory-dark/theme-backgrounds.json'
    ]
  };
});

describe('theme-loader', () => {
  afterEach(() => {
    if ((global as any).fetch) {
      jest.resetAllMocks();
      delete (global as any).fetch;
    }
    mockedPluginThemeContributions.mockResolvedValue({});
  });

  it('merges built-in theme tokens when extending via inline config', async () => {
    const theme = await loadThemeWithInheritance({
      name: 'Custom Factory Dark',
      extends: 'factory-dark',
      tokens: {
        colors: {
          accent: '#ffffff'
        }
      }
    });

    expect(theme.name).toBe('Custom Factory Dark');
    expect(theme.tokens?.colors?.accent).toBe('#ffffff');
    expect(theme.tokens?.colors?.primary).toBeDefined();
  });

  it('resolves built-in theme directly by ID', async () => {
    const theme = await resolveThemeConfigInput('factory-dark');

    expect(theme).toBeDefined();
    expect(theme?.tokens?.colors).toBeDefined();
  });

  it('merges plugin theme contributions for built-in themes', async () => {
    mockedPluginThemeContributions.mockResolvedValueOnce({
      chart: {
        grid: {
          left: '8%'
        }
      }
    });

    const theme = await resolveThemeConfigInput('factory-dark');

    expect(theme?.commonStyles?.chart?.grid?.left).toBe('8%');
  });

  it('loads remote theme file and applies inheritance', async () => {
    const mockTheme = {
      name: 'Remote Theme',
      extends: 'factory-dark',
      tokens: {
        colors: {
          accent: '#123456'
        }
      }
    };

    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockTheme
    });

    const theme = await resolveThemeConfigInput('https://cdn.example.com/remote-theme.json');

    expect((global as any).fetch).toHaveBeenCalledWith('https://cdn.example.com/remote-theme.json');
    expect(theme?.tokens?.colors?.accent).toBe('#123456');
    expect(theme?.tokens?.colors?.primary).toBeDefined();
  });
});

