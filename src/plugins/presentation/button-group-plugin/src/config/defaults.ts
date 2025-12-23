import { createDefaultsGetter } from '@/utils/config-defaults';
import type { ButtonGroupConfig } from '../types';

export const DEFAULT_BUTTON_GROUP_CONFIG: ButtonGroupConfig = {
  buttons: [],
  layout: {
    type: 'horizontal' as const,
    direction: 'row' as const,
    wrap: false,
    gap: '8px'
  },
  alignment: {
    horizontal: 'left' as const,
    vertical: 'top' as const
  },
  containerStyle: {
    padding: '0',
    margin: '0',
    backgroundColor: 'transparent'
  },
  enableActiveState: false,
  activeButtonId: ''
};

const _getDefaultButtonGroupConfig = createDefaultsGetter(DEFAULT_BUTTON_GROUP_CONFIG);

export function getDefaultButtonGroupConfig(overrides?: Partial<ButtonGroupConfig>): ButtonGroupConfig {
  return _getDefaultButtonGroupConfig(overrides);
}
