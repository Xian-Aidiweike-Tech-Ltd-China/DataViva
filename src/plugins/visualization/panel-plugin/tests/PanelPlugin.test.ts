import { describe, it, expect, beforeEach } from '@jest/globals';
import { mount } from '@vue/test-utils';
import PanelPlugin from '../src/index';

describe('PanelPlugin', () => {
  let plugin: PanelPlugin;
  let mockContext: any;

  beforeEach(() => {
    plugin = new PanelPlugin();
    mockContext = {
      logger: {
        info: jest.fn(),
        warn: jest.fn(),
        error: jest.fn()
      },
      eventBus: {
        emit: jest.fn()
      }
    };
  });

  it('should have correct metadata', () => {
    expect(plugin.id).toBe('panel');
    expect(plugin.name).toBe('Panel');
    expect(plugin.version).toBe('1.0.0');
    expect(plugin.type).toBe('visualization');
  });

  it('should return default config', () => {
    const config = plugin.defaultConfig();
    expect(config).toEqual({
      title: 'My Panel',
      showHeader: true,
      background: {
        type: 'solid',
        color: '#ffffff',
        opacity: 1
      },
      layout: {
        type: 'flex',
        direction: 'column',
        gap: 16,
        justifyContent: 'start',
        alignItems: 'stretch'
      },
      children: []
    });
  });

  it('should execute with provided data', async () => {
    await plugin.initialize(mockContext);
    await expect(plugin.execute({ content: 'Test Content' })).resolves.toBeUndefined();
  });

  it('should execute with default content when no data provided', async () => {
    await plugin.initialize(mockContext);
    await expect(plugin.execute()).resolves.toBeUndefined();
  });

  it('should initialize and terminate', async () => {
    await plugin.initialize(mockContext);
    expect(mockContext.logger.info).toHaveBeenCalledWith('PanelPlugin initialized');

    await plugin.terminate();
    expect(mockContext.logger.info).toHaveBeenCalledWith('Panel plugin terminated');
  });

  it('should render component with default props', () => {
    const Component = plugin.component();
    const wrapper = mount(Component, {
      props: {
        config: plugin.defaultConfig() as any,
        data: { content: 'Test Content' }
      }
    });

    expect(wrapper.find('.panel').exists()).toBe(true);
    expect(wrapper.find('.panel-header').text()).toBe('My Panel');
    expect(wrapper.find('.panel-content').text()).toBe('Panel Content');
  });

  it('should not render header when showHeader is false', () => {
    const Component = plugin.component();
    const wrapper = mount(Component, {
      props: {
        config: { ...plugin.defaultConfig(), showHeader: false } as any,
        data: { content: 'Test Content' }
      }
    });

    expect(wrapper.find('.panel-header').exists()).toBe(false);
  });
});
