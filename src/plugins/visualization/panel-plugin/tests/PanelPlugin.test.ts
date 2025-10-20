import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { PanelPlugin } from '../src/index';

describe('PanelPlugin', () => {
  let plugin: any;

  beforeEach(() => {
    plugin = new PanelPlugin();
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
      title: 'Panel',
      showHeader: true,
      showBorder: true,
      padding: '16px',
      backgroundColor: 'var(--color-bg-secondary)'
    });
  });

  it('should execute with provided data', async () => {
    const result = await plugin.execute({ content: 'Test Content' });
    expect(result).toEqual({
      success: true,
      data: {
        content: 'Test Content'
      }
    });
  });

  it('should execute with default content when no data provided', async () => {
    const result = await plugin.execute();
    expect(result.data.content).toBe('No content provided');
  });

  it('should initialize and terminate', async () => {
    const consoleSpy = vi.spyOn(console, 'log');
    
    await plugin.initialize();
    expect(consoleSpy).toHaveBeenCalledWith('Panel plugin initialized');
    
    await plugin.terminate();
    expect(consoleSpy).toHaveBeenCalledWith('Panel plugin terminated');
    
    consoleSpy.mockRestore();
  });

  it('should render component with default props', () => {
    const Component = plugin.component();
    const wrapper = mount(Component, {
      props: {
        config: plugin.defaultConfig(),
        data: { content: 'Test Content' }
      }
    });

    expect(wrapper.find('.panel-container').exists()).toBe(true);
    expect(wrapper.find('.panel-header').text()).toBe('Panel');
    expect(wrapper.find('.panel-content').text()).toBe('Test Content');
  });

  it('should not render header when showHeader is false', () => {
    const Component = plugin.component();
    const wrapper = mount(Component, {
      props: {
        config: { ...plugin.defaultConfig(), showHeader: false },
        data: { content: 'Test Content' }
      }
    });

    expect(wrapper.find('.panel-header').exists()).toBe(false);
  });
});
