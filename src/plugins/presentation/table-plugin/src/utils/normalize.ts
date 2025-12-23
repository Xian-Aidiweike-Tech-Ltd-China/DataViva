import type { TablePluginConfig } from '../types';
import { createConfigNormalizer } from '@/utils/config-normalize';

const normalize = createConfigNormalizer<TablePluginConfig>(
  [
    // Unified xxxStyles inside config.styles -> top-level legacy style fields
    { from: 'styles.containerStyles', to: 'containerStyles', mode: 'replace' },
    { from: 'styles.cardStyles', to: 'cardStyle', mode: 'replace' },
    { from: 'styles.headerStyles', to: 'headerStyle', mode: 'replace' },
    { from: 'styles.rowStyles', to: 'rowStyle', mode: 'replace' },
    { from: 'styles.cellStyles', to: 'cellStyle', mode: 'replace' },
    { from: 'styles.contentStyles', to: 'contentStyle', mode: 'replace' },
    { from: 'styles.hoverRowStyles', to: 'hoverRowStyle', mode: 'replace' },

    // Unified simple style fields under config.styles -> top-level legacy fields
    { from: 'styles.stripedBackgroundColor', to: 'stripedBackgroundColor', mode: 'replace' },
    { from: 'styles.hoverBackgroundColor', to: 'hoverBackgroundColor', mode: 'replace' },

    // Unified scrollbar styles
    { from: 'styles.scrollbarStyles.trackColor', to: 'scrollbarTrackColor', mode: 'replace' },
    { from: 'styles.scrollbarStyles.thumbColor', to: 'scrollbarThumbColor', mode: 'replace' },
    { from: 'styles.scrollbarStyles.thumbHoverColor', to: 'scrollbarThumbHoverColor', mode: 'replace' }
  ],
  { bidirectional: true, onlyIfMissing: true }
);

export function normalizeTableConfig(config?: Partial<TablePluginConfig>): Partial<TablePluginConfig> {
  const normalized = normalize(config);

  // Preserve existing behavior: merge cardStyle into containerStyles (containerStyles wins)
  const cfg: any = { ...(normalized as any) };
  const cardStyle = (cfg.cardStyle && typeof cfg.cardStyle === 'object') ? cfg.cardStyle : {};
  const containerStyles = (cfg.containerStyles && typeof cfg.containerStyles === 'object') ? cfg.containerStyles : {};

  if (Object.keys(cardStyle).length > 0 || Object.keys(containerStyles).length > 0) {
    cfg.containerStyles = { ...cardStyle, ...containerStyles };
  }

  return cfg;
}
