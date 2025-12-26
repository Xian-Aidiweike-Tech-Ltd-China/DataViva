import { CoordinateTransformer } from '../../utils';

export function handleCameraSetView(options: {
  cameraManager: any;
  config: any;
  payload: any;
}): void {
  const { cameraManager, config, payload } = options;

  if (!cameraManager) {
    console.warn('[GisPlugin] Camera manager not available');
    return;
  }

  const { position, orientation } = payload;

  if (position) {
    let longitude = position.longitude || position.lng;
    let latitude = position.latitude || position.lat;
    const height = position.height || position.altitude || 1000;

    const coordinateSystem = typeof config.coordinateSystem === 'string'
      ? config.coordinateSystem
      : (config.coordinateSystem?.input || 'WGS84');

    if (coordinateSystem && coordinateSystem !== 'WGS84') {
      const transformed = CoordinateTransformer.transform(
        { longitude, latitude },
        coordinateSystem as any,
        'WGS84'
      );
      longitude = transformed.longitude;
      latitude = transformed.latitude;
      console.log(`[GisPlugin] Transforming camera setView position from ${coordinateSystem} to WGS84:`, {
        original: { longitude: position.longitude || position.lng, latitude: position.latitude || position.lat },
        transformed: { longitude, latitude }
      });
    }

    cameraManager.setPosition({
      longitude,
      latitude,
      height,
      heading: orientation?.heading,
      pitch: orientation?.pitch,
      roll: orientation?.roll
    });
  }
}
