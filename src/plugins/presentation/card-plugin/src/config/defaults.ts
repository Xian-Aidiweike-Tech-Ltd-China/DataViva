import type { CardConfig } from '../types';
import { createDefaultsGetter } from '@/utils/config-defaults';

export const DEFAULT_CARD_CONFIG: CardConfig = {
  title: 'Card Title',
  value: '0',
  cardStyle: { padding: '20px' }
};

const _getDefaultCardConfig = createDefaultsGetter(DEFAULT_CARD_CONFIG);

export function getDefaultCardConfig(overrides?: Partial<CardConfig>): CardConfig {
  return _getDefaultCardConfig(overrides);
}

// Backward-compatible alias
export const cardDefaults: Partial<CardConfig> = DEFAULT_CARD_CONFIG;

export const getDefaultIconStyle = () => ({
  fontSize: '32px'
});

export const getDefaultTitleStyle = () => ({
  fontSize: '18px',
  fontWeight: '600',
  color: 'var(--dv-text-primary, #111827)'
});

export const getDefaultSubtitleStyle = () => ({
  fontSize: '14px',
  fontWeight: '500',
  color: '#666'
});

export const getDefaultValueStyle = () => ({
  fontSize: '42px',
  fontWeight: '700',
  color: '#1a73e8'
});

export const getDefaultDescriptionStyle = () => ({
  fontSize: '12px',
  color: '#888'
});

export const DEFAULT_CARD_BACKGROUND_SIZE = '100% 100%';
export const DEFAULT_CARD_BACKGROUND_POSITION = 'center';
export const DEFAULT_CARD_BACKGROUND_REPEAT = 'no-repeat';
