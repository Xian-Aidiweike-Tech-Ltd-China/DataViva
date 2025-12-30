import { CoordinateTransformer } from '../../utils';

export function handleCameraFlyToDestination(options: {
  viewer: any;
  cesium: any;
  config: any;
  destination: any;
  orientation: any;
  duration: number | undefined;
  fireComplete: () => void;
}): void {
  const { viewer, cesium, config, destination, orientation, duration, fireComplete } = options;

  if (!viewer || !viewer.camera || !cesium) return;

  // Transform coordinates if coordinate system is configured
  let longitude = destination.longitude || destination.lng;
  let latitude = destination.latitude || destination.lat;
  const height = destination.height || destination.altitude || 1000;

  // Get coordinate system from config
  const coordinateSystem = typeof config.coordinateSystem === 'string'
    ? config.coordinateSystem
    : (config.coordinateSystem?.input || 'WGS84');

  // Transform coordinates if needed (from configured system to WGS84 for Cesium)
  if (coordinateSystem && coordinateSystem !== 'WGS84') {
    const transformed = CoordinateTransformer.transform(
      { longitude, latitude },
      coordinateSystem as any,
      'WGS84'
    );
    longitude = transformed.longitude;
    latitude = transformed.latitude;
    console.log(`[GisPlugin] Transforming camera flyTo destination from ${coordinateSystem} to WGS84:`, {
      original: { longitude: destination.longitude || destination.lng, latitude: destination.latitude || destination.lat },
      transformed: { longitude, latitude }
    });
  }

  const Cesium = cesium;
  const flyToOptions: any = {
    destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, height),
    duration: duration || 2.0,
    complete: () => {
      fireComplete();
    }
  };

  if (orientation && typeof orientation === 'object') {
    const heading = orientation.heading;
    const pitch = orientation.pitch;
    const roll = orientation.roll;
    if (heading !== undefined || pitch !== undefined || roll !== undefined) {
      flyToOptions.orientation = {
        heading: typeof heading === 'number' ? Cesium.Math.toRadians(heading) : undefined,
        pitch: typeof pitch === 'number' ? Cesium.Math.toRadians(pitch) : undefined,
        roll: typeof roll === 'number' ? Cesium.Math.toRadians(roll) : undefined
      };
    }
  }

  try {
    viewer.camera.flyTo(flyToOptions);
  } catch (error) {
    console.error('[GisPlugin] Error flying camera (viewer.camera.flyTo):', error);
  }
}
