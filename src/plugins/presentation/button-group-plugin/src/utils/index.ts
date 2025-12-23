// Utility functions for button group plugin

import type { ButtonGroupConfig } from '../types';
import { createConfigNormalizer } from '@/utils/config-normalize';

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

export function normalizeButtonGroupConfig(config?: Partial<ButtonGroupConfig>): Partial<ButtonGroupConfig> {
  return createConfigNormalizer<ButtonGroupConfig>(
    [
      { from: 'styles.containerStyles', to: 'containerStyle', mode: 'replace' },
      { from: 'styles.buttonStyles', to: 'buttonStyle', mode: 'replace' }
    ],
    { bidirectional: true, onlyIfMissing: true }
  )(config);
}

