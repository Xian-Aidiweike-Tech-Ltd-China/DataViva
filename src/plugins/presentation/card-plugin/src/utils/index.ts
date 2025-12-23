import type { CardConfig } from '../types';
import { createConfigNormalizer } from '@/utils/config-normalize';

export const formatNumber = (value: number): string => value.toLocaleString();

const normalize = createConfigNormalizer<CardConfig>(
  [
    // Unify with echarts-plugin naming
    { from: 'fieldMapping', to: 'dataFormat', mode: 'replace' },
    { from: 'transforms', to: 'dataMapping', mode: 'replace' },

    // Prefer unified xxxStyles keys
    { from: 'styles.cardStyles', to: 'cardStyle', mode: 'replace' },
    { from: 'styles.titleStyles', to: 'titleStyle', mode: 'replace' },
    { from: 'styles.titleWrapperStyles', to: 'titleWrapperStyle', mode: 'replace' },
    { from: 'styles.subtitleStyles', to: 'subtitleStyle', mode: 'replace' },
    { from: 'styles.valueStyles', to: 'valueStyle', mode: 'replace' },
    { from: 'styles.descriptionStyles', to: 'descriptionStyle', mode: 'replace' },
    { from: 'styles.iconStyles', to: 'iconStyle', mode: 'replace' },

    // Legacy nested styles.* keys
    { from: 'styles.card', to: 'cardStyle', mode: 'replace' },
    { from: 'styles.title', to: 'titleStyle', mode: 'replace' },
    { from: 'styles.titleWrapper', to: 'titleWrapperStyle', mode: 'replace' },
    { from: 'styles.subtitle', to: 'subtitleStyle', mode: 'replace' },
    { from: 'styles.value', to: 'valueStyle', mode: 'replace' },
    { from: 'styles.description', to: 'descriptionStyle', mode: 'replace' },
    { from: 'styles.icon', to: 'iconStyle', mode: 'replace' }
  ],
  { bidirectional: true, onlyIfMissing: true }
);

export function normalizeCardConfig(config?: Partial<CardConfig>): Partial<CardConfig> {
  return normalize(config);
}

export default { formatNumber, normalizeCardConfig };

