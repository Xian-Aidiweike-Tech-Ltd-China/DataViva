/**
 * View Switcher Plugin Utilities
 */

import type { ViewSwitcherButtonGroupConfig, ViewSwitcherLayoutConfig, ViewSwitcherPluginConfig } from '../types';
import { createConfigNormalizer } from '@/utils/config-normalize';

/**
 * Get button group container styles
 */
export function getButtonGroupStyles(config: ViewSwitcherButtonGroupConfig): string {
  const styles: string[] = [];
  
  if (config.orientation === 'horizontal') {
    styles.push('display: flex;');
    styles.push('flex-direction: row;');
  } else {
    styles.push('display: flex;');
    styles.push('flex-direction: column;');
  }
  
  if (config.alignment?.horizontal) {
    const alignMap: Record<string, string> = {
      'left': 'flex-start',
      'center': 'center',
      'right': 'flex-end',
      'space-between': 'space-between',
      'space-around': 'space-around',
      'space-evenly': 'space-evenly'
    };
    styles.push(`justify-content: ${alignMap[config.alignment.horizontal] || config.alignment.horizontal};`);
  }
  
  if (config.alignment?.vertical) {
    const alignMap: Record<string, string> = {
      'top': 'flex-start',
      'center': 'center',
      'bottom': 'flex-end',
      'stretch': 'stretch'
    };
    styles.push(`align-items: ${alignMap[config.alignment.vertical] || config.alignment.vertical};`);
  }
  
  if (config.gap !== undefined && config.gap !== null) {
    styles.push(`gap: ${typeof config.gap === 'number' ? config.gap + 'px' : config.gap};`);
  }
  
  if (config.wrap) {
    styles.push('flex-wrap: wrap;');
  }
  
  if (config.style) {
    if (config.style.backgroundColor) styles.push(`background-color: ${config.style.backgroundColor};`);
    if (config.style.padding) styles.push(`padding: ${config.style.padding};`);
    if (config.style.margin) styles.push(`margin: ${config.style.margin};`);
    if (config.style.borderRadius) styles.push(`border-radius: ${config.style.borderRadius};`);
    if (config.style.border) styles.push(`border: ${config.style.border};`);
    if (config.style.boxShadow) styles.push(`box-shadow: ${config.style.boxShadow};`);
  }
  
  if (config.position === 'absolute' && config.absolute) {
    styles.push('position: absolute;');
    if (config.absolute.top !== undefined) {
      styles.push(`top: ${typeof config.absolute.top === 'number' ? config.absolute.top + 'px' : config.absolute.top};`);
    }
    if (config.absolute.left !== undefined) {
      styles.push(`left: ${typeof config.absolute.left === 'number' ? config.absolute.left + 'px' : config.absolute.left};`);
    }
    if (config.absolute.right !== undefined) {
      styles.push(`right: ${typeof config.absolute.right === 'number' ? config.absolute.right + 'px' : config.absolute.right};`);
    }
    if (config.absolute.bottom !== undefined) {
      styles.push(`bottom: ${typeof config.absolute.bottom === 'number' ? config.absolute.bottom + 'px' : config.absolute.bottom};`);
    }
    if (config.absolute.zIndex !== undefined) {
      styles.push(`z-index: ${config.absolute.zIndex};`);
    }
  }
  
  return styles.join(' ');
}

export function normalizeViewSwitcherConfig(
  config?: Partial<ViewSwitcherPluginConfig>
): Partial<ViewSwitcherPluginConfig> {
  return createConfigNormalizer<ViewSwitcherPluginConfig>(
    [
      { from: 'styles.containerStyles', to: 'containerStyle', mode: 'replace' },
      { from: 'styles.buttonGroupStyles', to: 'buttonGroup.style', mode: 'replace' },
      { from: 'styles.buttonStyles', to: 'buttonGroup.buttonStyle', mode: 'replace' }
    ],
    { bidirectional: true, onlyIfMissing: true }
  )(config);
}

/**
 * Get layout container styles
 */
export function getLayoutStyles(config: ViewSwitcherLayoutConfig): string {
  const styles: string[] = [];
  
  if (config.type === 'grid') {
    styles.push('display: grid;');
    if (config.gridColumns) {
      styles.push(`grid-template-columns: repeat(${config.gridColumns}, 1fr);`);
    }
    if (config.gridRows) {
      styles.push(`grid-template-rows: repeat(${config.gridRows}, 1fr);`);
    }
    if (config.gap !== undefined && config.gap !== null) {
      styles.push(`gap: ${typeof config.gap === 'number' ? config.gap + 'px' : config.gap};`);
    }
  } else if (config.type === 'flex') {
    styles.push('display: flex;');
    if (config.direction) {
      styles.push(`flex-direction: ${config.direction};`);
    }
    if (config.justifyContent) {
      styles.push(`justify-content: ${config.justifyContent};`);
    }
    if (config.alignItems) {
      styles.push(`align-items: ${config.alignItems};`);
    }
    if (config.gap !== undefined && config.gap !== null) {
      styles.push(`gap: ${typeof config.gap === 'number' ? config.gap + 'px' : config.gap};`);
    }
  } else if (config.type === 'absolute') {
    styles.push('position: relative;');
  }
  
  styles.push('width: 100%;');
  styles.push('height: 100%;');
  
  return styles.join(' ');
}

/**
 * Get button styles based on active state
 */
export function getButtonStyles(
  buttonStyle: ViewSwitcherButtonGroupConfig['buttonStyle'],
  isActive: boolean
): string {
  const styles: string[] = [];
  
  if (!buttonStyle) return '';
  
  if (isActive) {
    if (buttonStyle.activeColor) styles.push(`background-color: ${buttonStyle.activeColor};`);
    if (buttonStyle.activeTextColor) styles.push(`color: ${buttonStyle.activeTextColor};`);
    if (buttonStyle.activeBorderColor) styles.push(`border-color: ${buttonStyle.activeBorderColor};`);
    if (buttonStyle.activeBoxShadow) styles.push(`box-shadow: ${buttonStyle.activeBoxShadow};`);
  } else {
    if (buttonStyle.color) styles.push(`background-color: ${buttonStyle.color};`);
    if (buttonStyle.textColor) styles.push(`color: ${buttonStyle.textColor};`);
    if (buttonStyle.borderColor) styles.push(`border-color: ${buttonStyle.borderColor};`);
    if (buttonStyle.boxShadow) styles.push(`box-shadow: ${buttonStyle.boxShadow};`);
  }
  
  if (buttonStyle.padding) styles.push(`padding: ${buttonStyle.padding};`);
  if (buttonStyle.fontSize) styles.push(`font-size: ${buttonStyle.fontSize};`);
  if (buttonStyle.fontWeight) styles.push(`font-weight: ${buttonStyle.fontWeight};`);
  if (buttonStyle.borderRadius) styles.push(`border-radius: ${buttonStyle.borderRadius};`);
  
  return styles.join(' ');
}

/**
 * Get animation styles
 */
export function getAnimationStyles(
  _animationType: string = 'fade',
  duration: number = 300,
  easing: string = 'ease-in-out'
): string {
  return `transition: opacity ${duration}ms ${easing}, transform ${duration}ms ${easing};`;
}

