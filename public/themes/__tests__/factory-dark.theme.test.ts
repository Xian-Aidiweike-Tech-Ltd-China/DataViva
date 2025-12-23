import { describe, expect, it } from '@jest/globals';

import factoryDarkCommonStyles from '@/config/themes/factory-dark/theme-common-styles.json';
import tableFactoryDark from '@/plugins/presentation/table-plugin/themes/factory-dark.json';
import buttonGroupFactoryDark from '@/plugins/presentation/button-group-plugin/themes/factory-dark.json';
import viewSwitcherFactoryDark from '@/plugins/presentation/view-switcher-plugin/themes/factory-dark.json';
import echartsFactoryDark from '@/plugins/presentation/echarts-plugin/themes/factory-dark.json';

describe('factory-dark theme (contributors structure)', () => {
  it('keeps only global commonStyles in theme-common-styles.json', () => {
    const commonStyles = (factoryDarkCommonStyles as any).commonStyles;

    expect(commonStyles).toBeDefined();

    // Global sections that should stay in the theme itself
    expect(commonStyles.header).toBeDefined();
    expect(commonStyles.content).toBeDefined();
    expect(commonStyles.navigation).toBeDefined();

    // Plugin-specific sections should NOT be in the base theme anymore
    expect(commonStyles.table).toBeUndefined();
    expect(commonStyles.chart).toBeUndefined();
    expect(commonStyles['button-group']).toBeUndefined();
    expect(commonStyles['view-switcher']).toBeUndefined();
  });

  it('provides plugin-specific factory-dark styles via plugin theme files', () => {
    // table
    expect((tableFactoryDark as any).headerStyle).toBeDefined();
    expect((tableFactoryDark as any).stripedBackgroundColor).toBeDefined();

    // button-group
    expect((buttonGroupFactoryDark as any).buttonStyle).toBeDefined();
    expect((buttonGroupFactoryDark as any).buttonStyle.borderImage).toBeDefined();

    // view-switcher
    expect((viewSwitcherFactoryDark as any).buttonGroup).toBeDefined();
    expect((viewSwitcherFactoryDark as any).buttonGroup.buttonStyle).toBeDefined();

    // echarts (aliased theme key: echarts -> chart)
    expect((echartsFactoryDark as any).chart).toBeDefined();
    expect((echartsFactoryDark as any).chart.grid).toBeDefined();
    expect((echartsFactoryDark as any).chart.grid.top).toBeDefined();
    expect((echartsFactoryDark as any).chart.legend?.textStyle?.color).toBeDefined();
  });
});
