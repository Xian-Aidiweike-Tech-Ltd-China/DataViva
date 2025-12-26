import { CoordinateTransformer } from '../../utils';

export function handleCameraFlyToDestination(options: {
  cameraManager: any;
  config: any;
  destination: any;
  orientation: any;
  duration: number | undefined;
  fireComplete: () => void;
}): void {
  const { cameraManager, config, destination, orientation, duration, fireComplete } = options;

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

  cameraManager.flyTo({
    destination: {
      longitude,
      latitude,
      height
    },
    orientation: orientation ? {
      heading: orientation.heading,
      pitch: orientation.pitch,
      roll: orientation.roll
    } : undefined,
    duration: duration || 2.0,
    complete: () => {
      fireComplete();
    }
  });
}
