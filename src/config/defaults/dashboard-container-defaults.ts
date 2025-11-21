import type { DashboardContainerConfig } from '@/types/dashboard';

/**
 * Default dashboard container configuration values
 * 
 * These defaults are used as the base layer when no theme or dashboard-specific
 * configuration is provided. Priority order:
 * 1. Dashboard JSON schema (highest priority)
 * 2. Built-in theme
 * 3. Default values (lowest priority, this file)
 */
export const dashboardContainerDefaults: DashboardContainerConfig = {
  innerShadow: undefined,
  background: 'transparent',
  padding: '0',
  margin: '0',
  border: undefined,
  borderRadius: undefined,
  boxShadow: 'none',
  overflow: 'hidden',
  overflowX: undefined,
  overflowY: undefined,
  width: undefined,
  height: '100%',
  minWidth: undefined,
  minHeight: undefined,
  maxWidth: undefined,
  maxHeight: undefined,
  position: 'relative',
  zIndex: undefined,
  styles: undefined,
};

