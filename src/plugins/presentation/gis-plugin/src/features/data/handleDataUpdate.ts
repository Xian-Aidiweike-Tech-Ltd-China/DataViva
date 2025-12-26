import type * as Cesium from 'cesium';

import { CoordinateTransformer } from '../../utils';

export function handleDataUpdateSafe(options: {
  data: any;
  runAsync: (data: any) => Promise<boolean>;
}): void {
  const { data, runAsync } = options;
  try {
    void runAsync(data);
  } catch (error) {
    console.error('[GisPlugin] handleDataUpdateSafe failed:', error);
  }
}

export function resolveGlobalCoordinateSystem(config: any): string {
  const csRaw = (config as any)?.coordinateSystem;
  if (typeof csRaw === 'string') return csRaw;
  if (csRaw && typeof csRaw === 'object' && typeof (csRaw as any).input === 'string') return (csRaw as any).input;
  return 'WGS84';
}

export function parseRunwayParamsFromData(data: any): {
  A?: { longitude: number; latitude: number; height?: number };
  B?: { longitude: number; latitude: number; height?: number };
  widthMeters?: number;
  slopeDeg?: number;
  heightA?: number;
  heightB?: number;
} {
  const root = data && typeof data === 'object' ? data : {};
  const runway = (root.runway || root.runwayParams || root.path || root) as any;

  const A = runway.A || runway.a || runway.start || runway.from;
  const B = runway.B || runway.b || runway.end || runway.to;

  const normalizePos = (p: any) => {
    if (!p || typeof p !== 'object') return undefined;
    const longitude = p.longitude ?? p.lon ?? p.lng;
    const latitude = p.latitude ?? p.lat;
    const height = p.height ?? p.alt ?? p.elevation;
    if (typeof longitude !== 'number' || typeof latitude !== 'number') return undefined;
    return { longitude, latitude, height: typeof height === 'number' ? height : undefined };
  };

  const widthMeters = runway.widthMeters ?? runway.width ?? runway.w;
  const slopeDeg = runway.slopeDeg ?? runway.glideSlopeDeg ?? runway.pitchDeg;
  const heightA = runway.heightA;
  const heightB = runway.heightB;

  return {
    A: normalizePos(A),
    B: normalizePos(B),
    widthMeters: typeof widthMeters === 'number' ? widthMeters : undefined,
    slopeDeg: typeof slopeDeg === 'number' ? slopeDeg : undefined,
    heightA: typeof heightA === 'number' ? heightA : undefined,
    heightB: typeof heightB === 'number' ? heightB : undefined,
  };
}

export async function handleDataUpdateAsync(options: {
  viewer: Cesium.Viewer | null;
  cesium: typeof Cesium | null;
  config: any;
  data: any;
  addEntities: (entities: any[]) => Promise<void>;
}): Promise<boolean> {
  const { viewer, cesium, config, data, addEntities } = options;

  if (!viewer || !cesium) return false;

  // Backward compatible behavior: accept entity array pushes
  if (data && Array.isArray(data)) {
    await addEntities(data);
    return true;
  }
  if (data && data.entities && Array.isArray(data.entities)) {
    await addEntities(data.entities);
    return true;
  }

  const allowDirectDataDrivenPolygon = (config as any)?.allowDirectDataDrivenPolygon === true;
  if (!allowDirectDataDrivenPolygon) {
    return false;
  }

  const CesiumLib = cesium;
  const { A, B, widthMeters, slopeDeg, heightA, heightB } = parseRunwayParamsFromData(data);
  if (!A || !B || typeof widthMeters !== 'number') {
    console.warn('[GisPlugin] Runway polygon update skipped: missing A/B/widthMeters', {
      hasA: Boolean(A),
      hasB: Boolean(B),
      widthMeters,
      data,
    });
    return false;
  }

  const globalCS = resolveGlobalCoordinateSystem(config);
  const transformToWgs84 = (pos: { longitude: number; latitude: number; height?: number }) => {
    if (globalCS && globalCS !== 'WGS84') {
      const transformed = CoordinateTransformer.transform(
        { longitude: pos.longitude, latitude: pos.latitude },
        globalCS as any,
        'WGS84'
      );
      return { longitude: transformed.longitude, latitude: transformed.latitude, height: pos.height };
    }
    return pos;
  };

  const Aw = transformToWgs84(A);
  const Bw = transformToWgs84(B);

  const cartA = CesiumLib.Cartesian3.fromDegrees(Aw.longitude, Aw.latitude, 0);
  const cartB = CesiumLib.Cartesian3.fromDegrees(Bw.longitude, Bw.latitude, 0);
  const geodesic = new CesiumLib.EllipsoidGeodesic(
    CesiumLib.Cartographic.fromDegrees(Aw.longitude, Aw.latitude),
    CesiumLib.Cartographic.fromDegrees(Bw.longitude, Bw.latitude)
  );
  const distanceMeters = geodesic.surfaceDistance;

  const aH = typeof heightA === 'number' ? heightA : (typeof Aw.height === 'number' ? Aw.height : 0);
  let bH: number;
  if (typeof heightB === 'number') {
    bH = heightB;
  } else if (typeof Bw.height === 'number') {
    bH = Bw.height;
  } else if (typeof slopeDeg === 'number') {
    bH = aH + Math.tan((slopeDeg * Math.PI) / 180) * distanceMeters;
  } else {
    bH = aH;
  }

  const halfW = widthMeters / 2;
  const enu = CesiumLib.Transforms.eastNorthUpToFixedFrame(cartA);
  const invEnu = CesiumLib.Matrix4.inverse(enu, new CesiumLib.Matrix4());
  const vABFixed = CesiumLib.Cartesian3.subtract(cartB, cartA, new CesiumLib.Cartesian3());
  const vABEnu = CesiumLib.Matrix4.multiplyByPointAsVector(invEnu, vABFixed, new CesiumLib.Cartesian3());

  const east = vABEnu.x;
  const north = vABEnu.y;
  const heading = Math.atan2(east, north);
  const leftEast = Math.cos(heading);
  const leftNorth = -Math.sin(heading);

  const makeCorner = (alongMeters: number, sideMeters: number, heightMeters: number) => {
    const offsetEnu = new CesiumLib.Cartesian3(
      Math.sin(heading) * alongMeters + leftEast * sideMeters,
      Math.cos(heading) * alongMeters + leftNorth * sideMeters,
      0
    );
    const cornerFixed = CesiumLib.Matrix4.multiplyByPoint(enu, offsetEnu, new CesiumLib.Cartesian3());
    const carto = CesiumLib.Cartographic.fromCartesian(cornerFixed);
    return CesiumLib.Cartesian3.fromRadians(carto.longitude, carto.latitude, heightMeters);
  };

  // Corners order: A-left, A-right, B-right, B-left
  const corners = [
    makeCorner(0, halfW, aH),
    makeCorner(0, -halfW, aH),
    makeCorner(distanceMeters, -halfW, bH),
    makeCorner(distanceMeters, halfW, bH),
  ];

  const polygonId = 'runway-poly-dynamic';
  let entity = viewer.entities.getById(polygonId);
  if (!entity) {
    entity = viewer.entities.add({ id: polygonId } as any);
  }

  (entity as any).polygon = {
    hierarchy: new CesiumLib.PolygonHierarchy(corners),
    material: CesiumLib.Color.RED.withAlpha(0.7),
    outline: true,
    outlineColor: CesiumLib.Color.WHITE,
    perPositionHeight: true,
    heightReference: CesiumLib.HeightReference.NONE,
    disableDepthTestDistance: Number.POSITIVE_INFINITY,
  } as any;

  console.log('[GisPlugin] ✅ Updated sloped runway polygon from data:', {
    coordinateSystem: globalCS,
    A,
    B,
    Aw,
    Bw,
    widthMeters,
    slopeDeg,
    heightA: aH,
    heightB: bH,
    distanceMeters,
    polygonId,
  });

  return true;
}
