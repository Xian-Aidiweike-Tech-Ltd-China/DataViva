import type { PanelConfig } from '../index';
import { createConfigNormalizer } from '@/utils/config-normalize';

const normalize = createConfigNormalizer<PanelConfig>(
  [
    { from: 'styles.cardStyles', to: 'cardStyle', mode: 'replace' },
    { from: 'styles.headerStyles', to: 'headerStyle', mode: 'replace' },
    { from: 'styles.contentStyles', to: 'contentStyle', mode: 'replace' }
  ],
  { bidirectional: true, onlyIfMissing: true }
);

export function normalizePanelConfig(config?: Partial<PanelConfig>): Partial<PanelConfig> {
  return normalize(config);
}
