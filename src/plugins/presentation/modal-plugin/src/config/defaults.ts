/**
 * Default Modal Plugin configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme (theme.commonStyles.modal)
 * 3. Default values (lowest priority, this file)
 */

import type { ModalConfig } from '../index';
import { createDefaultsGetter } from '@/utils/config-defaults';

/**
 * Default Modal Plugin configuration
 * 
 * This provides base configuration values for all Modal plugin properties.
 * These defaults are merged with theme styles and dashboard JSON configuration.
 */
export const DEFAULT_MODAL_CONFIG: Required<Pick<ModalConfig,
  'open' | 'showHeader' | 'showCloseButton' | 'mode' | 'backdrop' | 'closeOnEsc' | 'closable' | 'zIndex'>> & Partial<ModalConfig> = {
  open: false,
  showHeader: true,
  showCloseButton: true,
  mode: 'fixed',
  backdrop: { 
    show: true, 
    color: 'rgba(0,0,0,0.5)', 
    closeOnClick: true 
  },
  closeOnEsc: true,
  closable: true,
  zIndex: 2000
};

/**
 * Additional modal internal default values
 */
export const modalInternalDefaults = {
  /** Default backdrop color when not specified */
  backdropColor: 'rgba(0,0,0,0.5)',
  
  /** Default z-index for modal overlay */
  zIndex: 2000,
  
  /** Default closeOnClick for backdrop */
  backdropCloseOnClick: true,
} as const;

const _getDefaultModalConfig = createDefaultsGetter(DEFAULT_MODAL_CONFIG as any);

export function getDefaultModalConfig(overrides?: Partial<ModalConfig>): ModalConfig {
  return _getDefaultModalConfig(overrides) as ModalConfig;
}

// Backward-compatible alias
export const modalDefaults: Required<Pick<ModalConfig,
  'open' | 'showHeader' | 'showCloseButton' | 'mode' | 'backdrop' | 'closeOnEsc' | 'closable' | 'zIndex'>> & Partial<ModalConfig> = DEFAULT_MODAL_CONFIG;
