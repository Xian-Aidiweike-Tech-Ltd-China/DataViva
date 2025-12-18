import { updateChartData } from '../utils/EChartsUtils';

describe('echarts-plugin EChartsUtils.updateChartData', () => {
  test('no chart: does nothing', () => {
    // should not throw
    updateChartData(null as any, { series: [{ data: [1] }] });
  });

  test('series update: calls setOption with merge mode (false) and animation defaults', () => {
    const setOption = jest.fn();
    const getOption = jest.fn(() => ({
      series: [{ type: 'line', id: 's1' }]
    }));

    const chart = {
      setOption,
      getOption
    } as any;

    updateChartData(
      chart,
      {
        series: [{ id: 's1', data: [1, 2, 3] }]
      },
      {
        animation: { duration: 500, easing: 'linear' }
      }
    );

    expect(setOption).toHaveBeenCalledTimes(1);
    const [optionArg, notMergeArg] = setOption.mock.calls[0];
    expect(notMergeArg).toBe(false);
    expect(optionArg.series[0].type).toBe('line');
    expect(optionArg.series[0].id).toBe('s1');
    expect(optionArg.series[0].data).toEqual([1, 2, 3]);
    expect(optionArg.animationDuration).toBe(500);
    expect(optionArg.animationEasing).toBe('linear');
  });

  test('dataset update: calls setOption with merge mode (false)', () => {
    const setOption = jest.fn();
    const chart = { setOption, getOption: jest.fn(() => ({})) } as any;

    updateChartData(chart, { dataset: { source: [[1, 2]] } }, undefined);

    expect(setOption).toHaveBeenCalledTimes(1);
    const [optionArg, notMergeArg] = setOption.mock.calls[0];
    expect(notMergeArg).toBe(false);
    expect(optionArg.dataset).toEqual({ source: [[1, 2]] });
    // default duration when animation not disabled
    expect(optionArg.animationDuration).toBe(750);
  });

  test('option update: respects explicit notMerge and lazyUpdate', () => {
    const setOption = jest.fn();
    const chart = { setOption, getOption: jest.fn(() => ({})) } as any;

    updateChartData(chart, { option: { xAxis: { data: [1] } }, notMerge: true, lazyUpdate: true }, {});

    expect(setOption).toHaveBeenCalledTimes(1);
    const [opt, notMerge, lazyUpdate] = setOption.mock.calls[0];
    expect(notMerge).toBe(true);
    expect(lazyUpdate).toBe(true);
    expect(opt.xAxis.data).toEqual([1]);
  });

  test('animation disabled: sets duration 0 when updating dataset', () => {
    const setOption = jest.fn();
    const chart = { setOption, getOption: jest.fn(() => ({})) } as any;

    updateChartData(chart, { dataset: { source: [[1, 2]] } }, { animation: false });

    const [optionArg] = setOption.mock.calls[0];
    expect(optionArg.animationDuration).toBe(0);
  });
});
