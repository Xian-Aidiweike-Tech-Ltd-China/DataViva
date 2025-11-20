import ViewSwitcherPlugin from '../src';

describe('ViewSwitcherPlugin button style merging', () => {
  it('merges default button style with config overrides and applies backdrop filter', () => {
    const plugin = new ViewSwitcherPlugin();
    const buttonGroupConfig = {
      buttonStyle: {
        background: 'linear-gradient(145deg, rgba(26,32,44,0.65), rgba(24,30,40,0.65))',
        backdropFilter: 'blur(20px) saturate(200%)',
        textColor: '#fefefe'
      },
      orientation: 'horizontal'
    } as any;

    const styleString = (plugin as any).getButtonStyleString(
      { id: 'view-1', label: 'View 1', plugins: [] },
      buttonGroupConfig,
      false,
      false
    );

    expect(styleString).toContain('background: linear-gradient');
    expect(styleString).toContain('backdrop-filter: blur(20px) saturate(200%)');
    expect(styleString).toContain('color: #fefefe');
    expect(styleString).toContain('border-radius: 4px');
  });
});

