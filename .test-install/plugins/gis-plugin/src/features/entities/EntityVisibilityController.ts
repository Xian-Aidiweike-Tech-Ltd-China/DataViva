/**
 * Entity Visibility Controller
 * 
 * Handles entity visibility control via events from external plugins
 * (e.g., button-group plugin)
 */

import type * as Cesium from 'cesium';

export class EntityVisibilityController {
  private viewer: Cesium.Viewer;
  private eventUnsubscribers: (() => void)[] = [];

  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer;
  }

  /**
   * Setup event listeners for entity visibility control
   * Allows external plugins (e.g., button-group) to control entity visibility
   */
  setupListeners(
    subscribeToBroadcasts: (
      topic: string,
      callback: (payload: any) => void,
      options?: { scope?: 'page' | 'dashboard' | 'global' }
    ) => () => void
  ): void {
    // Subscribe to single entity toggle event
    const unsubscribeToggle = subscribeToBroadcasts('gis:entity:toggle', (payload) => {
      this.handleEntityToggle(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeToggle);

    // Subscribe to single entity show event
    const unsubscribeShow = subscribeToBroadcasts('gis:entity:show', (payload) => {
      this.handleEntityShow(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeShow);

    // Subscribe to single entity hide event
    const unsubscribeHide = subscribeToBroadcasts('gis:entity:hide', (payload) => {
      this.handleEntityHide(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeHide);

    // Subscribe to feature type toggle event (controls multiple entities by type)
    const unsubscribeFeatureToggle = subscribeToBroadcasts('gis:feature:toggle', (payload) => {
      this.handleFeatureToggle(payload);
    }, { scope: 'dashboard' });
    this.eventUnsubscribers.push(unsubscribeFeatureToggle);

    console.log('[EntityVisibilityController] Entity visibility event listeners registered');
  }

  /**
   * Handle entity toggle event
   * Supports both single entity (entityId) and multiple entities (entityIds array)
   */
  private handleEntityToggle(payload: any): void {
    if (!this.viewer) {
      console.warn('[EntityVisibilityController] Cannot toggle entity: viewer not initialized');
      return;
    }

    try {
      // Handle single entity
      if (payload.entityId) {
        const entity = this.viewer.entities.getById(payload.entityId);
        if (entity) {
          const newVisibility = payload.visible !== undefined ? payload.visible : !entity.show;
          entity.show = newVisibility;
          console.log(`[EntityVisibilityController] Toggled entity ${payload.entityId} visibility to ${newVisibility}`);
        } else {
          console.warn(`[EntityVisibilityController] Entity ${payload.entityId} not found`);
        }
      }
      
      // Handle multiple entities
      if (payload.entityIds && Array.isArray(payload.entityIds)) {
        payload.entityIds.forEach((id: string) => {
          const entity = this.viewer.entities.getById(id);
          if (entity) {
            const newVisibility = payload.visible !== undefined ? payload.visible : !entity.show;
            entity.show = newVisibility;
            console.log(`[EntityVisibilityController] Toggled entity ${id} visibility to ${newVisibility}`);
          } else {
            console.warn(`[EntityVisibilityController] Entity ${id} not found`);
          }
        });
      }
    } catch (error) {
      console.error('[EntityVisibilityController] Error toggling entity visibility:', error);
    }
  }

  /**
   * Handle entity show event
   */
  private handleEntityShow(payload: any): void {
    if (!this.viewer) {
      console.warn('[EntityVisibilityController] Cannot show entity: viewer not initialized');
      return;
    }

    try {
      if (payload.entityId) {
        const entity = this.viewer.entities.getById(payload.entityId);
        if (entity) {
          entity.show = true;
          console.log(`[EntityVisibilityController] Showed entity ${payload.entityId}`);
        }
      }
      
      if (payload.entityIds && Array.isArray(payload.entityIds)) {
        payload.entityIds.forEach((id: string) => {
          const entity = this.viewer.entities.getById(id);
          if (entity) {
            entity.show = true;
            console.log(`[EntityVisibilityController] Showed entity ${id}`);
          }
        });
      }
    } catch (error) {
      console.error('[EntityVisibilityController] Error showing entity:', error);
    }
  }

  /**
   * Handle entity hide event
   */
  private handleEntityHide(payload: any): void {
    if (!this.viewer) {
      console.warn('[EntityVisibilityController] Cannot hide entity: viewer not initialized');
      return;
    }

    try {
      if (payload.entityId) {
        const entity = this.viewer.entities.getById(payload.entityId);
        if (entity) {
          entity.show = false;
          console.log(`[EntityVisibilityController] Hid entity ${payload.entityId}`);
        }
      }
      
      if (payload.entityIds && Array.isArray(payload.entityIds)) {
        payload.entityIds.forEach((id: string) => {
          const entity = this.viewer.entities.getById(id);
          if (entity) {
            entity.show = false;
            console.log(`[EntityVisibilityController] Hid entity ${id}`);
          }
        });
      }
    } catch (error) {
      console.error('[EntityVisibilityController] Error hiding entity:', error);
    }
  }

  /**
   * Handle feature type toggle event
   * Controls visibility of all entities of a specific type
   */
  private handleFeatureToggle(payload: any): void {
    if (!this.viewer || !payload.featureType) {
      console.warn('[EntityVisibilityController] Cannot toggle feature: viewer not initialized or featureType missing');
      return;
    }

    try {
      const newVisibility = payload.visible !== undefined ? payload.visible : true;
      let count = 0;

      this.viewer.entities.values.forEach((entity: any) => {
        // Check entity type from properties
        const entityType = entity.properties?.entityType?.getValue();
        const featureType = entity.properties?.featureType?.getValue();
        const type = entity.properties?.type?.getValue();
        
        // Also check the entity's type property directly if available
        const matchesType = 
          entityType === payload.featureType ||
          featureType === payload.featureType ||
          type === payload.featureType ||
          entity.id?.includes(payload.featureType); // Fallback: check if ID contains the type

        if (matchesType) {
          entity.show = newVisibility;
          count++;
        }
      });

      console.log(`[EntityVisibilityController] Toggled ${count} entities of type '${payload.featureType}' to ${newVisibility}`);
    } catch (error) {
      console.error('[EntityVisibilityController] Error toggling feature visibility:', error);
    }
  }

  /**
   * Cleanup event listeners
   */
  destroy(): void {
    this.eventUnsubscribers.forEach(unsubscribe => {
      try {
        unsubscribe();
      } catch (error) {
        console.warn('[EntityVisibilityController] Error unsubscribing from event:', error);
      }
    });
    this.eventUnsubscribers = [];
  }
}

