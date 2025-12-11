import type { HeaderConfig } from '@/types/dashboard';
import { headerDefaults } from '@/config/defaults/header-defaults';

/**
 * Convert pixel value to CSS string (adds px for numbers)
 * Supports calc() and other CSS functions - they are preserved as-is
 * 
 * @param value - CSS length value (number or string)
 * @returns Normalized CSS value as string
 * 
 * @example
 * toPx(100) // "100px"
 * toPx("100px") // "100px"
 * toPx("calc(100% - 20px)") // "calc(100% - 20px)" (preserved)
 * toPx("var(--header-width)") // "var(--header-width)" (preserved)
 */
export function toPx(value: string | number | undefined): string | undefined {
  if (value === undefined || value === null) return undefined;
  
  if (typeof value === 'number') {
    return `${value}px`;
  }
  
  if (typeof value === 'string') {
    const trimmed = value.trim();
    // If it's a CSS function (calc, var, etc.) or already has units, use as-is
    if (trimmed.startsWith('calc(') || 
        trimmed.startsWith('var(') || 
        trimmed.startsWith('min(') ||
        trimmed.startsWith('max(') ||
        trimmed.startsWith('clamp(') ||
        /^-?\d*\.?\d+(px|em|rem|%|vh|vw|vmin|vmax|ch|ex|cm|mm|in|pt|pc)$/i.test(trimmed)) {
      return trimmed;
    }
    // If it's a plain number string, add px
    if (/^-?\d*\.?\d+$/.test(trimmed)) {
      return `${trimmed}px`;
    }
    // Otherwise, use as-is (could be 'auto', 'inherit', etc.)
    return trimmed;
  }
  
  return String(value);
}

/**
 * Deep merge utility with target priority
 */
export function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const result = { ...target };

  for (const key in source) {
    if (source[key] !== undefined && source[key] !== null) {
      if (
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        typeof target[key] === 'object' &&
        !Array.isArray(target[key])
      ) {
        result[key] = deepMerge(target[key] || {}, source[key] || {}) as T[Extract<keyof T, string>];
      } else {
        result[key] = source[key] as T[Extract<keyof T, string>];
      }
    }
  }

  return result;
}

/**
 * Apply padding to style object (separate properties override merged)
 */
export function applyPadding(style: any, config: {
  padding?: string | number;
  paddingLeft?: string | number;
  paddingRight?: string | number;
  paddingTop?: string | number;
  paddingBottom?: string | number;
}): void {
  if (config.paddingLeft !== undefined || config.paddingRight !== undefined ||
      config.paddingTop !== undefined || config.paddingBottom !== undefined) {
    if (config.paddingTop !== undefined) style.paddingTop = toPx(config.paddingTop);
    if (config.paddingRight !== undefined) style.paddingRight = toPx(config.paddingRight);
    if (config.paddingBottom !== undefined) style.paddingBottom = toPx(config.paddingBottom);
    if (config.paddingLeft !== undefined) style.paddingLeft = toPx(config.paddingLeft);
  } else if (config.padding !== undefined) {
    style.padding = toPx(config.padding);
  }
}

/**
 * Apply margin to style object (separate properties override merged)
 */
export function applyMargin(style: any, config: {
  margin?: string | number;
  marginLeft?: string | number;
  marginRight?: string | number;
  marginTop?: string | number;
  marginBottom?: string | number;
}): void {
  if (config.marginLeft !== undefined || config.marginRight !== undefined ||
      config.marginTop !== undefined || config.marginBottom !== undefined) {
    if (config.marginTop !== undefined) style.marginTop = toPx(config.marginTop);
    if (config.marginRight !== undefined) style.marginRight = toPx(config.marginRight);
    if (config.marginBottom !== undefined) style.marginBottom = toPx(config.marginBottom);
    if (config.marginLeft !== undefined) style.marginLeft = toPx(config.marginLeft);
  } else if (config.margin !== undefined) {
    style.margin = toPx(config.margin);
  }
}

/**
 * Get merged header configuration (defaults -> theme -> dashboard)
 */
export function getMergedHeaderConfig(
  dashboardConfig: HeaderConfig | undefined,
  themeHeaderStyles: any
): HeaderConfig {
  let merged: HeaderConfig = { ...headerDefaults };

  if (themeHeaderStyles) {
    merged = deepMerge(merged, themeHeaderStyles as Partial<HeaderConfig>);
  }

  if (dashboardConfig) {
    merged = deepMerge(merged, dashboardConfig);
    if (dashboardConfig.width !== undefined) merged.width = dashboardConfig.width;
    if (dashboardConfig.height !== undefined) merged.height = dashboardConfig.height;
    if (dashboardConfig.zIndex !== undefined) merged.zIndex = dashboardConfig.zIndex;
  }

  return merged;
}
