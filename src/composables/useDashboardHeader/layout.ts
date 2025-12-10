import type { HeaderConfig } from '@/types/dashboard';

/**
 * Determine whether center section should use grid and resolved layout
 */
export function resolveCenterUsesGrid(
  centerSection: any,
  mergedSection: any,
  titlePosition: any,
  descriptionPosition: any
): { usesGrid: boolean; layout: string } {
  const layoutExplicitlySet = centerSection && centerSection.layout !== undefined;

  const titleUsesGrid = !!(
    titlePosition &&
    typeof titlePosition === 'object' &&
    (titlePosition.gridColumn || titlePosition.gridRow)
  );
  const descriptionUsesGrid = !!(
    descriptionPosition &&
    typeof descriptionPosition === 'object' &&
    (descriptionPosition.gridColumn || descriptionPosition.gridRow)
  );

  if (layoutExplicitlySet) {
    return {
      usesGrid: mergedSection.layout === 'grid',
      layout: mergedSection.layout,
    };
  }

  const shouldUseGrid = titleUsesGrid || descriptionUsesGrid;
  return {
    usesGrid: shouldUseGrid,
    layout: shouldUseGrid ? 'grid' : mergedSection.layout,
  };
}

/**
 * Validate grid position values for start/end
 */
export function validateGridPosition(
  gridColumn: any,
  gridRow: any,
  elementName: string
): boolean {
  if (gridColumn && gridColumn.start !== undefined && gridColumn.end !== undefined) {
    if (gridColumn.start > gridColumn.end) {
      console.warn(
        `[Header] Invalid gridColumn for ${elementName}: start (${gridColumn.start}) > end (${gridColumn.end}). Ignoring grid positioning.`
      );
      return false;
    }
  }

  if (gridRow && gridRow.start !== undefined && gridRow.end !== undefined) {
    if (gridRow.start > gridRow.end) {
      console.warn(
        `[Header] Invalid gridRow for ${elementName}: start (${gridRow.start}) > end (${gridRow.end}). Ignoring grid positioning.`
      );
      return false;
    }
  }

  return true;
}
