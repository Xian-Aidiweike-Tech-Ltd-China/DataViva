import { mergeCompleteConfig, mergeEChartsOptions, getFinalEChartsOptions } from '../config/configMerger';

// NOTE: These tests focus on pure config merging logic.
// They don't require ECharts runtime or DOM.

describe('echarts-plugin configMerger', () => {
  test('mergeEChartsOptions: dashboard overrides theme overrides defaults', () => {
    const themeStyles = {
      tooltip: { trigger: 'item' },
      grid: { left: '20%' },
      // should be filtered out
      dataSource: 'ignored'
    };

    const dashboardOptions = {
      tooltip: { trigger: 'axis' },
      grid: { right: '30%' }
    };

    const merged = mergeEChartsOptions(dashboardOptions as any, themeStyles);

    expect((merged as any).tooltip.trigger).toBe('axis');
    expect((merged as any).grid.left).toBe('20%');
    expect((merged as any).grid.right).toBe('30%');
    expect((merged as any).dataSource).toBeUndefined();
  });

  test('mergeEChartsOptions: filters string title (likely panel title)', () => {
    const merged = mergeEChartsOptions({ title: 'should-be-filtered' } as any, undefined);
    // Defaults include a title object; string title should NOT override it.
    expect((merged as any).title).toBeDefined();
    expect((merged as any).title.text).toBe('');
    expect((merged as any).title.show).toBe(false);
  });

  test('mergeCompleteConfig: extracts options from config.options', () => {
    const { pluginConfig, echartsOptions } = mergeCompleteConfig({
      options: { tooltip: { trigger: 'item' } },
      renderer: 'svg'
    });

    expect(pluginConfig.renderer).toBe('svg');
    expect((echartsOptions as any).tooltip.trigger).toBe('item');
    expect((pluginConfig.options as any).tooltip.trigger).toBe('item');
  });

  test('getFinalEChartsOptions: supports simplified format (root-level options)', () => {
    const options = getFinalEChartsOptions({
      grid: { left: '10%' },
      // filtered by nonEChartsKeys
      dataSource: 'ignored'
    });

    expect((options as any).grid.left).toBe('10%');
    expect((options as any).dataSource).toBeUndefined();
  });
});
