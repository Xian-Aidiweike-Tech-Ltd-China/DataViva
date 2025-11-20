import ButtonGroupPlugin from '../src';

describe('ButtonGroupPlugin - button styles', () => {
  it('serializes gradient background strings provided via dashboard JSON', () => {
    const plugin = new ButtonGroupPlugin();
    (plugin as any).config = {
      layout: { direction: 'row' }
    };

    const styleString = (plugin as any).getButtonStyleString({
      id: 'btn-gradient',
      label: 'Gradient Button',
      action: 'event',
      eventName: 'noop',
      buttonStyle: {
        backgroundColor: 'linear-gradient(145deg, rgba(26, 32, 44, 0.65) 0%, rgba(30, 41, 59, 0.6) 30%)',
        textColor: '#fff',
        borderImage: 'linear-gradient(90deg, rgba(59, 130, 246, 0.5), transparent) 1'
      }
    }, false);

    expect(styleString).toContain('background: linear-gradient');
    expect(styleString).toContain('border-image: linear-gradient');
  });

  it('merges global defaults with button styles and keeps backdrop filters', () => {
    const plugin = new ButtonGroupPlugin();
    (plugin as any).config = {
      layout: { direction: 'row' },
      buttonStyle: {
        textColor: '#111111',
        backdropFilter: 'blur(12px)'
      }
    };

    const styleString = (plugin as any).getButtonStyleString({
      id: 'btn-merge',
      label: 'Merge Button',
      action: 'event',
      eventName: 'noop',
      buttonStyle: {
        backgroundColor: 'rgba(0, 0, 0, 0.2)'
      }
    }, false);

    expect(styleString).toContain('color: #111111');
    expect(styleString).toContain('background-color: rgba(0, 0, 0, 0.2)');
    expect(styleString).toContain('border-radius: 4px');
    expect(styleString).toContain('backdrop-filter: blur(12px)');
  });
});

