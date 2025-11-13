// Utility functions for button group plugin

export function mergeButtonStyles(defaultStyle: any, overrideStyle: any): any {
  return {
    ...defaultStyle,
    ...overrideStyle
  };
}

export function getDefaultButtonStyle(): any {
  return {
    size: 'medium',
    type: 'default',
    variant: 'default',
    shape: 'square',
    padding: '8px 16px',
    fontSize: '14px',
    fontWeight: '500',
    borderRadius: '6px'
  };
}

