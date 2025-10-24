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
    

    // Handle entity selection
    const handler = new Cesium.ScreenSpaceEventHandler(canvas);
    handler.setInputAction((movement: any) => {
      const pickedObject = viewer.scene.pick(movement.position);
      if (Cesium.defined(pickedObject) && pickedObject.id) {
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
          onMapClick({ lng, lat, position: cartesian });
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }
}
