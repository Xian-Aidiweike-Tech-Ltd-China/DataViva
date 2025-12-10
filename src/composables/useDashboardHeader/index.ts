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

  // Create style functions
  const {
    getHeaderStyle,
    getTitleStyle,
    getDescriptionStyle,
    getLogoStyle,
  } = createStyleFunctions(dashboard, getMergedConfig);

  // Create positioning functions
  const {
    getHeaderTitleGridStyle,
    getHeaderLogoGridStyle,
    getHeaderDescriptionGridStyle,
    getHeaderChildStyle,
  } = createPositioningFunctions(dashboard, getMergedConfig);

  // Create section functions
  const {
    getHeaderSectionStyle,
    hasSectionContent,
    getCenterSection,
    shouldRenderCenterSection,
    shouldRenderLeftSection,
    shouldRenderRightSection,
    usesSections,
  } = createSectionFunctions(dashboard, getMergedConfig);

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
    getMergedConfig, // Export for testing/debugging
  };
}