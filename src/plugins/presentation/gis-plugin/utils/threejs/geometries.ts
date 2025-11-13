/**
 * Geometry building for Three.js scene builder
 * 
 * Supports all Three.js geometry types defined in the schema
 */

import * as THREE from 'three';

/**
 * Build geometry from JSON definition
 */
export function buildGeometry(geometryDef: any): THREE.BufferGeometry {
  if (!geometryDef) {
    return new THREE.BoxGeometry(1, 1, 1);
  }

  const type = geometryDef.type;

  switch (type) {
    case 'box':
      return new THREE.BoxGeometry(
        geometryDef.width || 1,
        geometryDef.height || 1,
        geometryDef.depth || 1,
        geometryDef.widthSegments || 1,
        geometryDef.heightSegments || 1,
        geometryDef.depthSegments || 1
      );

    case 'sphere':
      return new THREE.SphereGeometry(
        geometryDef.radius || 1,
        geometryDef.widthSegments || 32,
        geometryDef.heightSegments || 32,
        geometryDef.phiStart || 0,
        geometryDef.phiLength || Math.PI * 2,
        geometryDef.thetaStart || 0,
        geometryDef.thetaLength || Math.PI
      );

    case 'cylinder':
      return new THREE.CylinderGeometry(
        geometryDef.radiusTop || 1,
        geometryDef.radiusBottom || 1,
        geometryDef.height || 1,
        geometryDef.radialSegments || 32,
        geometryDef.heightSegments || 1,
        geometryDef.openEnded || false,
        geometryDef.thetaStart || 0,
        geometryDef.thetaLength || Math.PI * 2
      );

    case 'cone':
      return new THREE.ConeGeometry(
        geometryDef.radius || 1,
        geometryDef.height || 1,
        geometryDef.radialSegments || 32,
        geometryDef.heightSegments || 1,
        geometryDef.openEnded || false,
        geometryDef.thetaStart || 0,
        geometryDef.thetaLength || Math.PI * 2
      );

    case 'plane':
      return new THREE.PlaneGeometry(
        geometryDef.width || 1,
        geometryDef.height || 1,
        geometryDef.widthSegments || 1,
        geometryDef.heightSegments || 1
      );

    case 'torus':
      return new THREE.TorusGeometry(
        geometryDef.radius || 1,
        geometryDef.tube || 0.4,
        geometryDef.radialSegments || 16,
        geometryDef.tubularSegments || 100,
        geometryDef.arc || Math.PI * 2
      );

    case 'torusKnot':
      return new THREE.TorusKnotGeometry(
        geometryDef.radius || 1,
        geometryDef.tube || 0.4,
        geometryDef.tubularSegments || 100,
        geometryDef.radialSegments || 16,
        geometryDef.p || 2,
        geometryDef.q || 3
      );

    case 'ring':
      return new THREE.RingGeometry(
        geometryDef.innerRadius || 0.5,
        geometryDef.outerRadius || 1,
        geometryDef.thetaSegments || 32,
        geometryDef.phiSegments || 1,
        geometryDef.thetaStart || 0,
        geometryDef.thetaLength || Math.PI * 2
      );

    case 'octahedron':
      return new THREE.OctahedronGeometry(
        geometryDef.radius || 1,
        geometryDef.detail || 0
      );

    case 'tetrahedron':
      return new THREE.TetrahedronGeometry(
        geometryDef.radius || 1,
        geometryDef.detail || 0
      );

    case 'icosahedron':
      return new THREE.IcosahedronGeometry(
        geometryDef.radius || 1,
        geometryDef.detail || 0
      );

    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(
        geometryDef.radius || 1,
        geometryDef.detail || 0
      );

    case 'tube':
      // Tube requires a curve - simplified implementation
      const points = geometryDef.path?.map((p: any) => new THREE.Vector3(p.x, p.y, p.z)) || [];
      if (points.length < 2) {
        console.warn('[json-to-threejs-scene] Tube geometry requires at least 2 path points');
        return new THREE.BoxGeometry(1, 1, 1);
      }
      const curve = new THREE.CatmullRomCurve3(points, geometryDef.closed || false);
      return new THREE.TubeGeometry(
        curve,
        geometryDef.tubularSegments || 64,
        geometryDef.radius || 1,
        geometryDef.radialSegments || 8,
        geometryDef.closed || false
      );

    case 'lathe':
      const lathePoints = geometryDef.points?.map((p: any) => new THREE.Vector2(p.x, p.y)) || [];
      if (lathePoints.length < 2) {
        console.warn('[json-to-threejs-scene] Lathe geometry requires at least 2 points');
        return new THREE.BoxGeometry(1, 1, 1);
      }
      return new THREE.LatheGeometry(
        lathePoints,
        geometryDef.segments || 12,
        geometryDef.phiStart || 0,
        geometryDef.phiLength || Math.PI * 2
      );

    case 'extrude':
      const shapePoints = geometryDef.shape?.map((p: any) => new THREE.Vector2(p.x, p.y)) || [];
      if (shapePoints.length < 3) {
        console.warn('[json-to-threejs-scene] Extrude geometry requires at least 3 shape points');
        return new THREE.BoxGeometry(1, 1, 1);
      }
      const shape = new THREE.Shape(shapePoints);
      const extrudeSettings = {
        depth: geometryDef.options?.depth || 1,
        bevelEnabled: geometryDef.options?.bevelEnabled !== false,
        bevelThickness: geometryDef.options?.bevelThickness || 0.2,
        bevelSize: geometryDef.options?.bevelSize || 0.2,
        bevelSegments: geometryDef.options?.bevelSegments || 3,
        curveSegments: geometryDef.options?.curveSegments || 12
      };
      return new THREE.ExtrudeGeometry(shape, extrudeSettings);

    case 'buffer':
      // BufferGeometry from attributes
      const bufferGeo = new THREE.BufferGeometry();
      if (geometryDef.attributes) {
        if (geometryDef.attributes.position) {
          const pos = geometryDef.attributes.position;
          bufferGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos.array, pos.itemSize || 3));
        }
        if (geometryDef.attributes.normal) {
          const norm = geometryDef.attributes.normal;
          bufferGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norm.array, norm.itemSize || 3));
        }
        if (geometryDef.attributes.uv) {
          const uv = geometryDef.attributes.uv;
          bufferGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv.array, uv.itemSize || 2));
        }
        if (geometryDef.attributes.color) {
          const col = geometryDef.attributes.color;
          bufferGeo.setAttribute('color', new THREE.Float32BufferAttribute(col.array, col.itemSize || 3));
        }
      }
      if (geometryDef.index) {
        bufferGeo.setIndex(geometryDef.index);
      }
      return bufferGeo;

    case 'curve': {
      // Curve-based geometry
      const curvePoints = geometryDef.curve?.points?.map((p: any) => new THREE.Vector3(p.x, p.y, p.z)) || [];
      if (curvePoints.length < 2) {
        console.warn('[json-to-threejs-scene] Curve geometry requires at least 2 points');
        return new THREE.BoxGeometry(1, 1, 1);
      }
      let curve: THREE.Curve<THREE.Vector3>;
      const curveType = geometryDef.curve?.type || 'catmullRom';
      if (curveType === 'bezier' && curvePoints.length === 4) {
        curve = new THREE.CubicBezierCurve3(curvePoints[0], curvePoints[1], curvePoints[2], curvePoints[3]);
      } else if (curveType === 'catmullRom') {
        curve = new THREE.CatmullRomCurve3(curvePoints, geometryDef.curve?.closed || false, curveType);
      } else if (curveType === 'spline') {
        // @ts-ignore - SplineCurve is 2D, need to convert to 3D
        curve = new THREE.SplineCurve(curvePoints.map((p: any) => new THREE.Vector2(p.x, p.z))) as any;
        // Convert 2D spline to 3D tube
        const spline3D = new THREE.CatmullRomCurve3(curvePoints);
        return new THREE.TubeGeometry(
          spline3D,
          geometryDef.tubularSegments || 64,
          geometryDef.radius || 1,
          geometryDef.radialSegments || 8,
          geometryDef.closed || false
        );
      } else {
        curve = new THREE.CatmullRomCurve3(curvePoints);
      }
      return new THREE.TubeGeometry(
        curve,
        geometryDef.tubularSegments || 64,
        geometryDef.radius || 1,
        geometryDef.radialSegments || 8,
        geometryDef.closed || false
      );
    }

    case 'custom':
      // Custom geometry from URL - would need loader
      console.warn('[json-to-threejs-scene] Custom geometry loading not implemented yet');
      return new THREE.BoxGeometry(1, 1, 1);

    default:
      console.warn(`[json-to-threejs-scene] Unknown geometry type: ${type}, using default box`);
      return new THREE.BoxGeometry(1, 1, 1);
  }
}


