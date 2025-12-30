import type * as Cesium from 'cesium';

import { CoordinateTransformer, CesiumCameraUtils } from '../../utils';

export function handleCameraLookAt(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
  config: any;
  payload: any;
}): void {
  const { viewer, cesium, config, payload } = options;

  if (!viewer || !cesium) {
    console.warn('[GisPlugin] Viewer or Cesium not available');
    return;
  }

  const useInitialView: boolean = !!(payload && typeof payload === 'object' && (payload as any).useInitialView);

  // Fast path: return to configured initialView (match the same lookAt behavior used at startup)
  if (useInitialView) {
    const initialView = config?.initialView;
    if (!initialView || typeof initialView !== 'object') return;

    const longitude = (initialView as any).longitude;
    const latitude = (initialView as any).latitude;
    const height = (initialView as any).height;
    if (typeof longitude !== 'number' || typeof latitude !== 'number' || typeof height !== 'number') return;

    CesiumCameraUtils.setCameraInitialViewLookAt(
      viewer,
      { lng: longitude, lat: latitude, height },
      {
        heading: typeof (initialView as any).heading === 'number' ? (initialView as any).heading : 0,
        pitch: typeof (initialView as any).pitch === 'number' ? (initialView as any).pitch : -45,
        roll: typeof (initialView as any).roll === 'number' ? (initialView as any).roll : 0,
        range: typeof (initialView as any).range === 'number' ? (initialView as any).range : 0,
      },
      height
    );

    return;
  }

  const { target, orientation, preserveHeight } = payload;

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
      console.log(`[GisPlugin] Transforming camera lookAt target from ${coordinateSystem} to WGS84:`, {
        original: { longitude: target.longitude || target.lng, latitude: target.latitude || target.lat },
        transformed: { longitude, latitude }
      });
    }

    const targetPoint = {
      lng: longitude,
      lat: latitude,
      height: height
    };

    const cameraOrientation = {
      heading: orientation?.heading || 0,
      pitch: orientation?.pitch || -45,
      range: orientation?.range || 0,
      roll: orientation?.roll || 0
    };

    const heightToPreserve = preserveHeight !== undefined
      ? preserveHeight
      : (config.initialView?.height !== undefined ? config.initialView.height : undefined);

    CesiumCameraUtils.setCameraToLookAtTarget(
      viewer,
      targetPoint,
      cameraOrientation,
      heightToPreserve
    );
  }
}
