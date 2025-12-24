import { describe, test, expect } from '@jest/globals';
import { mount } from '@vue/test-utils';

import DvNavButtonGroup from '../DvNavButtonGroup.vue';

describe('DvNavButtonGroup', () => {
  test('renders a div with base class', () => {
    const wrapper = mount(DvNavButtonGroup);

    expect(wrapper.element.tagName.toLowerCase()).toBe('div');
    expect(wrapper.classes()).toContain('dv-nav-button-group');
  });

  test('passes through attrs (class/style/data-*) to root element', () => {
    const wrapper = mount(DvNavButtonGroup, {
      attrs: {
        class: 'extra-class',
        style: 'padding: 10px; margin: 2px;',
        'data-testid': 'nav-group',
      },
    });

    expect(wrapper.classes()).toContain('dv-nav-button-group');
    expect(wrapper.classes()).toContain('extra-class');
    expect(wrapper.attributes('data-testid')).toBe('nav-group');
    expect(wrapper.attributes('style')).toContain('padding: 10px');
  });

  test('renders default slot content', () => {
    const wrapper = mount(DvNavButtonGroup, {
      slots: {
        default: '<span class="slot-content">Hello</span>',
      },
    });

    expect(wrapper.find('.slot-content').exists()).toBe(true);
    expect(wrapper.find('.slot-content').text()).toBe('Hello');
  });
});
