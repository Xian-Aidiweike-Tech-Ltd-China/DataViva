import type { ModalConfig } from '../index';
import { createConfigNormalizer } from '@/utils/config-normalize';

const normalize = createConfigNormalizer<ModalConfig>(
  [
    // unified -> legacy
    { from: 'styles.containerStyles', to: 'containerStyle', mode: 'replace' },
    { from: 'styles.headerStyles', to: 'headerStyle', mode: 'replace' },
    { from: 'styles.contentStyles', to: 'contentStyle', mode: 'replace' },
    { from: 'styles.footerStyles', to: 'footerStyle', mode: 'replace' },
    { from: 'styles.backdropStyles', to: 'backdropStyle', mode: 'replace' }
  ],
  { bidirectional: true, onlyIfMissing: true }
);

export function normalizeModalConfig(config?: Partial<ModalConfig>): Partial<ModalConfig> {
  return normalize(config);
}
