import * as Cesium from 'cesium';

/**
 * Event utility functions for Cesium
 */
export class CesiumEventUtils {
  /**
   * Set up event handlers for Cesium viewer
   */
  static setupEventHandlers(
    viewer: Cesium.Viewer,
    onEntitySelected: (entityId: string) => void,
    onMapClick: (data: { lng: number; lat: number; position: Cesium.Cartesian3 }) => void
  ): void {
    if (!viewer) return;

    const canvas = viewer.scene.canvas;
    
    // Add mouse event debugging
    console.log('[CesiumMap] Setting up mouse event debugging on canvas:', canvas);
    
    canvas.addEventListener('mousedown', (e) => {
      console.log('[CesiumMap] Mouse down detected:', e.type, e.button, e.clientX, e.clientY);
    });
    
    canvas.addEventListener('mousemove', (e) => {
      // Only log occasionally to avoid spam
      if (Math.random() < 0.01) {
        console.log('[CesiumMap] Mouse move detected:', e.type, e.clientX, e.clientY);
      }
    });
    
    canvas.addEventListener('wheel', (e) => {
      console.log('[CesiumMap] Mouse wheel detected:', e.type, e.deltaY);
    });
    
    canvas.addEventListener('mouseup', (e) => {
      console.log('[CesiumMap] Mouse up detected:', e.type, e.button);
    });

    // Handle entity selection
    const handler = new Cesium.ScreenSpaceEventHandler(canvas);
    handler.setInputAction((movement: any) => {
      console.log('[CesiumMap] Screen space event (click):', movement);
      const pickedObject = viewer.scene.pick(movement.position);
      if (Cesium.defined(pickedObject) && pickedObject.id) {
        console.log('[CesiumMap] Entity selected:', pickedObject.id);
        onEntitySelected(pickedObject.id);
      } else {
        const cartesian = viewer.camera.pickEllipsoid(
          movement.position,
          viewer.scene.globe.ellipsoid
        );
        if (cartesian) {
          const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
          const lng = Cesium.Math.toDegrees(cartographic.longitude);
          const lat = Cesium.Math.toDegrees(cartographic.latitude);
          console.log('[CesiumMap] Map clicked at:', { lng, lat });
          onMapClick({ lng, lat, position: cartesian });
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    
    console.log('[CesiumMap] Event handlers set up successfully');
  }
}
