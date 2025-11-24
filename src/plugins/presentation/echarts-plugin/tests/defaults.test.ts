import { DEFAULT_ECHARTS_OPTIONS } from '../src/config/defaults';

/**
 * Normalize an option that may be expressed as value or array to its first entry.
 */
function asSingle<T>(value: T | T[] | undefined): T | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

describe('ECharts default style overrides', () => {
  it('sets the requested grid spacing', () => {
    const grid = asSingle(DEFAULT_ECHARTS_OPTIONS.grid);
    expect(grid?.left).toBe('15%');
    expect(grid?.right).toBe('10%');
  });

  it('uses the updated axis label color and hides split lines', () => {
    const xAxis = asSingle(DEFAULT_ECHARTS_OPTIONS.xAxis);
    const yAxis = asSingle(DEFAULT_ECHARTS_OPTIONS.yAxis);
    expect(xAxis?.axisLabel?.color).toBe('#e2e8f0');
    expect(yAxis?.axisLabel?.color).toBe('#e2e8f0');
    expect(yAxis?.splitLine?.show).toBe(false);
  });

  it('applies the dark tooltip background', () => {
    const tooltip = asSingle(DEFAULT_ECHARTS_OPTIONS.tooltip);
    expect(tooltip?.backgroundColor).toBe('rgba(26,32,44,0.95)');
  });
});

