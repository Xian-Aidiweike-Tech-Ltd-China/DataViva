jest.mock('@/core/plugin-system/plugin-loader', () => ({
  pluginLoader: {
    loadPlugin: jest.fn()
  }
}));

import { DataSourceManager } from '../DataSourceManager';

describe('DataSourceManager endpoint normalization', () => {
  it('wraps legacy endpoint string into endpoints map', () => {
    const manager = DataSourceManager.getInstance() as any;
    const pluginConfig = manager.convertToPluginConfig({
      id: 'legacy-source',
      type: 'http',
      endpoint: 'https://api.example.com/legacy'
    });

    expect(pluginConfig.endpoints).toEqual({
      default: 'https://api.example.com/legacy'
    });
  });

  it('preserves endpoints map when provided', () => {
    const manager = DataSourceManager.getInstance() as any;
    const pluginConfig = manager.convertToPluginConfig({
      id: 'multi-source',
      type: 'http',
      endpoints: {
        default: 'https://api.example.com/default',
        backup: 'https://api.example.com/backup'
      }
    });

    expect(pluginConfig.endpoints).toEqual({
      default: 'https://api.example.com/default',
      backup: 'https://api.example.com/backup'
    });
  });
});

