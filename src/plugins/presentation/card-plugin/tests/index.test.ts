import { describe, test, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { mount } from '@vue/test-utils';

import CardPlugin from '../src/index';
import Card from '../src/components/Card.vue';
import { PLUGIN_METADATA } from '../src/metadata';

describe('CardPlugin', () => {
  let plugin: CardPlugin;
  let container: HTMLDivElement;

  beforeEach(() => {
    jest.restoreAllMocks();
    plugin = new CardPlugin();
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (container.parentNode) {
      container.parentNode.removeChild(container);
    }
  });

  test('should have correct metadata', () => {
    expect(plugin.id).toBe(PLUGIN_METADATA.id);
    expect(plugin.name).toBe(PLUGIN_METADATA.name);
    expect(plugin.category).toBe(PLUGIN_METADATA.category);
    expect(plugin.metadata).toEqual(PLUGIN_METADATA);
  });

  test('update() before render() should be a no-op', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await plugin.initialize(undefined, { title: 'T' });
    await expect(plugin.update({ value: 1 })).resolves.toBeUndefined();

    expect(warnSpy).toHaveBeenCalled();
  });

  test('render() mounts and update() updates reactive data without losing styles', async () => {
    await plugin.initialize(undefined, { title: 'Initial', cardStyle: { padding: '10px' } });

    await plugin.render(container, { value: 100 }, { title: 'Initial', cardStyle: { padding: '10px' } });

    // Verify DOM was mounted
    expect(container.querySelector('.card-plugin')).not.toBeNull();

    // Update only data (no config): should preserve styles
    await plugin.update({ value: 200 });

    // Ensure cardStyle wasn't cleared in reactive state
    const reactiveState = (plugin as any).reactiveState;
    expect(reactiveState).toBeTruthy();
    expect(reactiveState.config.cardStyle).toBeTruthy();
    expect(reactiveState.config.cardStyle.padding).toBe('10px');

    // Ensure value is updated in DOM
    const valueEl = container.querySelector('.card-value');
    expect(valueEl?.textContent).toContain('200');
  });

  test('destroy() unmounts and clears container', async () => {
    await plugin.initialize(undefined, { title: 'X' });
    await plugin.render(container, { value: 1 }, { title: 'X' });

    expect(container.querySelector('.card-plugin')).not.toBeNull();

    await plugin.destroy();

    expect(container.querySelector('.card-plugin')).toBeNull();
    expect(container.innerHTML).toBe('');
  });
});

describe('Card.vue', () => {
  test('renders title/subtitle/icon/value/description from config and data', async () => {
    const wrapper = mount(Card, {
      props: {
        config: {
          title: 'My Title',
          subtitle: 'My Subtitle',
          icon: '★',
          description: 'Desc',
          value: '123',
        },
        // IMPORTANT: Card.vue treats any object with a `value` key as a Vue ref.
        // Passing a function avoids that branch and matches how the plugin provides data.
        data: () => ({ value: 999 })
      }
    });

    expect(wrapper.find('.card-title').text()).toBe('My Title');
    expect(wrapper.find('.card-subtitle').text()).toBe('My Subtitle');
    expect(wrapper.find('.card-icon').text()).toBe('★');
    expect(wrapper.find('.card-description').text()).toBe('Desc');

    // Config.value is only used as a fallback; valid data value should be displayed.
    expect(wrapper.find('.card-value').text()).toContain('999');
  });

  test('applies valueFormat formatting', async () => {
    const wrapper = mount(Card, {
      props: {
        config: {
          title: 'T',
          valueFormat: { type: 'currency', currencyFormat: { currency: 'USD', locale: 'en-US' } },
        },
        // IMPORTANT: avoid `{ value: ... }` being treated as a Vue ref
        data: () => ({ value: 1234.56 })
      }
    });

    // Currency formatting should include $ and grouping
    expect(wrapper.find('.card-value').text()).toContain('$');
    expect(wrapper.find('.card-value').text()).toContain('1,234');
  });

  test('emits card-click when clickable=true and root is clicked', async () => {
    const wrapper = mount(Card, {
      props: {
        config: {
          title: 'T',
          clickable: true,
          onClick: 'do-something'
        },
        data: { value: 1 }
      }
    });

    await wrapper.find('.card-plugin').trigger('click');

    const events = wrapper.emitted('card-click');
    expect(events).toBeTruthy();
    expect(events?.[0]?.[0]).toEqual(
      expect.objectContaining({
        action: 'do-something',
        data: expect.any(Object)
      })
    );
  });

  test('tooltip auto-enables for target=value when enabled is undefined', async () => {
    const wrapper = mount(Card, {
      attachTo: document.body,
      props: {
        config: {
          title: 'T',
          tooltip: {
            target: 'value',
            trigger: 'hover',
            content: 'Tooltip Text'
          }
        },
        data: { value: 'LONG_LONG_LONG_LONG_LONG' }
      }
    });

    const valueEl = wrapper.find('.card-value').element as HTMLElement;

    // Force truncation condition
    Object.defineProperty(valueEl, 'clientWidth', { value: 10, configurable: true });
    Object.defineProperty(valueEl, 'scrollWidth', { value: 100, configurable: true });

    await wrapper.find('.card-value').trigger('mouseenter');

    // showDelay default is 0 but tooltip visibility is set via setTimeout(0) + nextTick
    await new Promise(resolve => setTimeout(resolve, 0));
    await wrapper.vm.$nextTick();

    const tooltip = wrapper.find('.card-tooltip');
    expect(tooltip.exists()).toBe(true);

    // When truncated, tooltip should become visible
    expect(tooltip.classes()).toContain('visible');

    wrapper.unmount();
  });
});
