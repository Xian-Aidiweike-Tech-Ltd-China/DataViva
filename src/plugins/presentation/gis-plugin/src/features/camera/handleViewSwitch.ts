import { CoordinateTransformer } from '../../utils';

export function handleViewSwitch(options: {
  cameraManager: any;
  config: any;
  payload: any;
}): void {
  const { cameraManager, config, payload } = options;

  if (!cameraManager) {
    console.warn('[GisPlugin] Camera manager not available');
    return;
  }

  const { target, options: viewOptions } = payload;

  if (target) {
    let longitude = target.longitude || target.lng;
    let latitude = target.latitude || target.lat;
    const height = target.height || target.altitude || 0;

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
      console.log(`[GisPlugin] Transforming view switch target from ${coordinateSystem} to WGS84:`, {
        original: { longitude: target.longitude || target.lng, latitude: target.latitude || target.lat },
        transformed: { longitude, latitude }
      });
    }

    cameraManager.flyToLookAt({
      longitude,
      latitude,
      height
    }, {
      heading: viewOptions?.heading,
      pitch: viewOptions?.pitch,
      range: viewOptions?.range,
      roll: viewOptions?.roll,
      duration: viewOptions?.duration
    });
  }
}
