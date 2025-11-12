/**
 * JSON to Three.js Scene Builder
 * 
 * This utility converts JSON scene definitions to Three.js objects
 * and adds them to the CesiumThreeJSIntegrator using the existing plugin API.
 * 
 * No plugin modifications required - works with existing API.
 */

import * as THREE from 'three';
import type { CesiumThreeJSIntegrator, ThreeJSSceneConfig } from '../src/utils/CesiumThreeJSIntegrator';

/**
 * JSON definition for a Three.js object
 */
export interface ThreeJSObjectJSON {
  type: 'box' | 'sphere' | 'cylinder' | 'cone' | 'plane' | 'torus' | 'torusKnot' | 'group';
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  scale?: { x: number; y: number; z: number } | number;
  material?: {
    type?: 'standard' | 'basic' | 'phong' | 'lambert';
    color?: string | number;
    opacity?: number;
    transparent?: boolean;
    emissive?: string | number;
    emissiveIntensity?: number;
    roughness?: number;
    metalness?: number;
  };
  geometry?: {
    // Box
    width?: number;
    height?: number;
    depth?: number;
    // Sphere
    radius?: number;
    segments?: number;
    // Cylinder
    radiusTop?: number;
    radiusBottom?: number;
    // Cone
    // Torus
    tube?: number;
    radialSegments?: number;
    tubularSegments?: number;
    // TorusKnot
    p?: number;
    q?: number;
  };
  children?: ThreeJSObjectJSON[];
}

/**
 * JSON definition for a complex Three.js scene
 */
export interface ThreeJSSceneJSON {
  id: string;
  position: {
    longitude: number;
    latitude: number;
    height: number;
  };
  lighting?: {
    ambientLight?: {
      color?: string | number;
      intensity?: number;
    };
    directionalLights?: Array<{
      color?: string | number;
      intensity?: number;
      position?: { x: number; y: number; z: number };
    }>;
    pointLights?: Array<{
      color?: string | number;
      intensity?: number;
      position: { x: number; y: number; z: number };
      distance?: number;
    }>;
    spotLights?: Array<{
      color?: string | number;
      intensity?: number;
      position: { x: number; y: number; z: number };
      target: { x: number; y: number; z: number };
      angle?: number;
    }>;
  };
  fog?: {
    type?: 'linear' | 'exponential';
    color?: string | number;
    near?: number;
    far?: number;
    density?: number;
  };
  objects: ThreeJSObjectJSON[];
}

/**
 * Build a Three.js object from JSON definition
 */
function buildThreeJSObject(json: ThreeJSObjectJSON): THREE.Object3D {
  let geometry: THREE.BufferGeometry;
  let material: THREE.Material;

  // Create geometry based on type
  switch (json.type) {
    case 'box':
      geometry = new THREE.BoxGeometry(
        json.geometry?.width || 1,
        json.geometry?.height || 1,
        json.geometry?.depth || 1
      );
      break;
    case 'sphere':
      geometry = new THREE.SphereGeometry(
        json.geometry?.radius || 1,
        json.geometry?.segments || 32,
        json.geometry?.segments || 32
      );
      break;
    case 'cylinder':
      geometry = new THREE.CylinderGeometry(
        json.geometry?.radiusTop || 1,
        json.geometry?.radiusBottom || 1,
        json.geometry?.height || 1,
        json.geometry?.segments || 32
      );
      break;
    case 'cone':
      geometry = new THREE.ConeGeometry(
        json.geometry?.radius || 1,
        json.geometry?.height || 1,
        json.geometry?.segments || 32
      );
      break;
    case 'plane':
      geometry = new THREE.PlaneGeometry(
        json.geometry?.width || 1,
        json.geometry?.height || 1
      );
      break;
    case 'torus':
      geometry = new THREE.TorusGeometry(
        json.geometry?.radius || 1,
        json.geometry?.tube || 0.4,
        json.geometry?.radialSegments || 16,
        json.geometry?.tubularSegments || 100
      );
      break;
    case 'torusKnot':
      geometry = new THREE.TorusKnotGeometry(
        json.geometry?.radius || 1,
        json.geometry?.tube || 0.4,
        json.geometry?.radialSegments || 16,
        json.geometry?.tubularSegments || 100,
        json.geometry?.p || 2,
        json.geometry?.q || 3
      );
      break;
    case 'group':
      const group = new THREE.Group();
      if (json.children) {
        json.children.forEach(childJson => {
          const child = buildThreeJSObject(childJson);
          group.add(child);
        });
      }
      if (json.position) {
        group.position.set(json.position.x, json.position.y, json.position.z);
      }
      if (json.rotation) {
        group.rotation.set(
          json.rotation.x || 0,
          json.rotation.y || 0,
          json.rotation.z || 0
        );
      }
      if (json.scale) {
        if (typeof json.scale === 'number') {
          group.scale.set(json.scale, json.scale, json.scale);
        } else {
          group.scale.set(json.scale.x, json.scale.y, json.scale.z);
        }
      }
      return group;
    default:
      throw new Error(`Unknown object type: ${json.type}`);
  }

  // Create material
  const matType = json.material?.type || 'standard';
  const color = json.material?.color 
    ? (typeof json.material.color === 'string' 
        ? new THREE.Color(json.material.color)
        : new THREE.Color(json.material.color))
    : new THREE.Color(0xffffff);

  switch (matType) {
    case 'basic':
      material = new THREE.MeshBasicMaterial({
        color: color,
        opacity: json.material?.opacity ?? 1,
        transparent: json.material?.transparent ?? false
      });
      break;
    case 'lambert':
      material = new THREE.MeshLambertMaterial({
        color: color,
        opacity: json.material?.opacity ?? 1,
        transparent: json.material?.transparent ?? false,
        emissive: json.material?.emissive 
          ? (typeof json.material.emissive === 'string'
              ? new THREE.Color(json.material.emissive)
              : new THREE.Color(json.material.emissive))
          : new THREE.Color(0x000000),
        emissiveIntensity: json.material?.emissiveIntensity ?? 0
      });
      break;
    case 'phong':
      material = new THREE.MeshPhongMaterial({
        color: color,
        opacity: json.material?.opacity ?? 1,
        transparent: json.material?.transparent ?? false,
        emissive: json.material?.emissive 
          ? (typeof json.material.emissive === 'string'
              ? new THREE.Color(json.material.emissive)
              : new THREE.Color(json.material.emissive))
          : new THREE.Color(0x000000),
        emissiveIntensity: json.material?.emissiveIntensity ?? 0
      });
      break;
    case 'standard':
    default:
      material = new THREE.MeshStandardMaterial({
        color: color,
        opacity: json.material?.opacity ?? 1,
        transparent: json.material?.transparent ?? false,
        emissive: json.material?.emissive 
          ? (typeof json.material.emissive === 'string'
              ? new THREE.Color(json.material.emissive)
              : new THREE.Color(json.material.emissive))
          : new THREE.Color(0x000000),
        emissiveIntensity: json.material?.emissiveIntensity ?? 0,
        roughness: json.material?.roughness ?? 0.5,
        metalness: json.material?.metalness ?? 0.5
      });
      break;
  }

  // Create mesh
  const mesh = new THREE.Mesh(geometry, material);

  // Apply transformations
  if (json.position) {
    mesh.position.set(json.position.x, json.position.y, json.position.z);
  }
  if (json.rotation) {
    mesh.rotation.set(
      json.rotation.x || 0,
      json.rotation.y || 0,
      json.rotation.z || 0
    );
  }
  if (json.scale) {
    if (typeof json.scale === 'number') {
      mesh.scale.set(json.scale, json.scale, json.scale);
    } else {
      mesh.scale.set(json.scale.x, json.scale.y, json.scale.z);
    }
  }

  return mesh;
}

/**
 * Build a complex Three.js scene from JSON and add it to the integrator
 * 
 * @param integrator - The CesiumThreeJSIntegrator instance
 * @param sceneJSON - JSON definition of the scene
 */
export function buildSceneFromJSON(
  integrator: CesiumThreeJSIntegrator,
  sceneJSON: ThreeJSSceneJSON
): string {
  // Create the scene with lighting and fog
  const sceneConfig: ThreeJSSceneConfig = {
    id: sceneJSON.id,
    position: sceneJSON.position,
    lighting: sceneJSON.lighting,
    fog: sceneJSON.fog
  };

  const sceneId = integrator.createScene(sceneConfig);

  // Build all objects and group them
  const rootGroup = new THREE.Group();
  
  sceneJSON.objects.forEach(objJSON => {
    const obj = buildThreeJSObject(objJSON);
    rootGroup.add(obj);
  });

  // Add the scene group to the integrator
  integrator.addModel(sceneJSON.id, {
    model: rootGroup,
    position: sceneJSON.position,
    scale: 1.0,
    sceneId: sceneId
  });

  return sceneId;
}

/**
 * Build multiple scenes from JSON array
 */
export function buildScenesFromJSON(
  integrator: CesiumThreeJSIntegrator,
  scenesJSON: ThreeJSSceneJSON[]
): string[] {
  return scenesJSON.map(sceneJSON => buildSceneFromJSON(integrator, sceneJSON));
}

