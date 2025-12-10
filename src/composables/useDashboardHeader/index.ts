import type { ComputedRef } from 'vue';
import type { DashboardConfig, HeaderConfig } from '@/types/dashboard';
import { createGetMergedConfig } from './config';
import { createStyleFunctions } from './styles';
import { createPositioningFunctions } from './positioning';
import { createSectionFunctions } from './sections';

/**
 * Composable for dashboard header management
 * 
 * Handles header styling, positioning, and child element layout
 * Priority: Dashboard JSON schema > Built-in theme > Default values
 * 
 * @param dashboard - Computed reference to the dashboard configuration
 * @returns Header-related style functions
 */
export function useDashboardHeader(dashboard: ComputedRef<DashboardConfig | null>) {
  // Create configuration function
  const getMergedConfig = createGetMergedConfig(dashboard);

  // Create section functions first (needed for style functions)
  const {
    getHeaderSectionStyle,
    hasSectionContent,
    getCenterSection,
    getRightSection,
    shouldRenderCenterSection,
    shouldRenderLeftSection,
    shouldRenderRightSection,
    usesSections,
  } = createSectionFunctions(dashboard, getMergedConfig);

  // Create style functions (pass usesSections for layout selection)
  const {
    getHeaderStyle,
    getTitleStyle,
    getDescriptionStyle,
    getLogoStyle,
  } = createStyleFunctions(dashboard, getMergedConfig, usesSections);

  // Create positioning functions (pass usesSections and getCenterSection for styling)
  const {
    getHeaderTitleGridStyle,
    getHeaderLogoGridStyle,
    getHeaderDescriptionGridStyle,
    getHeaderChildStyle,
  } = createPositioningFunctions(dashboard, getMergedConfig, usesSections, getCenterSection);

  return {
    getHeaderStyle,
    getTitleStyle,
    getDescriptionStyle,
    getHeaderTitleGridStyle,
    getLogoStyle,
    getHeaderLogoGridStyle,
    getHeaderDescriptionGridStyle,
    getHeaderChildStyle,
    getHeaderSectionStyle,
    usesSections,
    shouldRenderLeftSection,
    shouldRenderCenterSection,
    shouldRenderRightSection,
    getCenterSection,
    getRightSection,
    getMergedConfig, // Export for testing/debugging
  };
}