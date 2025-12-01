import * as Cesium from 'cesium';

/**
 * Camera utility helpers specialized for Cesium viewers.
 * The implementation mirrors the presentation plugin version so visualization
 * plugins can position the camera without directly depending on other plugins.
 */
export class CesiumCameraUtils {
  static setCameraPosition(
    viewer: Cesium.Viewer,
    position: { lng: number; lat: number; height: number },
    orientation: { heading: number; pitch: number; range: number; roll?: number }
  ): void {
    const { lng, lat, height } = position;
    const { heading, pitch, range, roll = 0 } = orientation;

    const targetPoint = Cesium.Cartesian3.fromDegrees(lng, lat, height);
    const headingRad = Cesium.Math.toRadians(heading);
    const pitchRad = Cesium.Math.toRadians(pitch);
    const rollRad = Cesium.Math.toRadians(roll);

    const directionX = -Math.cos(pitchRad) * Math.sin(headingRad);
    const directionY = -Math.cos(pitchRad) * Math.cos(headingRad);
    const directionZ = Math.sin(pitchRad);

    const ellipsoid = viewer.scene.globe.ellipsoid;
    const surfaceNormal = ellipsoid.geodeticSurfaceNormal(targetPoint, new Cesium.Cartesian3());

    const east = Cesium.Cartesian3.cross(Cesium.Cartesian3.UNIT_Z, surfaceNormal, new Cesium.Cartesian3());
    Cesium.Cartesian3.normalize(east, east);

    const north = Cesium.Cartesian3.cross(surfaceNormal, east, new Cesium.Cartesian3());
    Cesium.Cartesian3.normalize(north, north);

    const direction = new Cesium.Cartesian3();
    Cesium.Cartesian3.add(
      Cesium.Cartesian3.multiplyByScalar(east, directionX * range, new Cesium.Cartesian3()),
      Cesium.Cartesian3.multiplyByScalar(north, directionY * range, new Cesium.Cartesian3()),
      direction
    );
    Cesium.Cartesian3.add(
      direction,
      Cesium.Cartesian3.multiplyByScalar(surfaceNormal, directionZ * range, new Cesium.Cartesian3()),
      direction
    );

    const cameraDestination = Cesium.Cartesian3.add(targetPoint, direction, new Cesium.Cartesian3());

    viewer.camera.setView({
      destination: cameraDestination,
      orientation: {
        heading: headingRad,
        pitch: pitchRad,
        roll: rollRad
      }
    });
  }
}

