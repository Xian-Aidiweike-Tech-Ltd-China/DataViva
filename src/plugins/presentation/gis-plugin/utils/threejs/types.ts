/**
 * Type definitions for Three.js JSON scene builder
 * 
 * These types match the JSON schema defined in threejs-scene-schema.json
 */

/**
 * Extended JSON definition for a Three.js object (matches schema)
 */
export interface ThreeJSObjectJSON {
  id?: string;
  type?: 'mesh' | 'group' | 'line' | 'points' | 'sprite' | 'skinnedMesh' | 'instancedMesh' | 
        'box' | 'sphere' | 'cylinder' | 'cone' | 'plane' | 'torus' | 'torusKnot' | 'ring' |
        'octahedron' | 'tetrahedron' | 'icosahedron' | 'dodecahedron' | 'tube' | 'lathe' | 'extrude';
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number; order?: string };
  scale?: { x: number; y: number; z: number } | number;
  visible?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  frustumCulled?: boolean;
  renderOrder?: number;
  userData?: any;
  geometry?: any; // Geometry definition from schema
  material?: any; // Material definition from schema
  children?: ThreeJSObjectJSON[];
  animation?: any; // Animation definition
  lod?: any; // LOD definition
  clippingPlanes?: any[]; // Clipping planes
  morphTargets?: any[]; // Morph targets
  skeleton?: any; // Skeleton for skinned mesh
}

/**
 * Extended JSON definition for a complex Three.js scene (matches schema)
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
      castShadow?: boolean;
      shadow?: any;
    }>;
    pointLights?: Array<{
      color?: string | number;
      intensity?: number;
      position: { x: number; y: number; z: number };
      distance?: number;
      decay?: number;
      castShadow?: boolean;
    }>;
    spotLights?: Array<{
      color?: string | number;
      intensity?: number;
      position: { x: number; y: number; z: number };
      target: { x: number; y: number; z: number };
      angle?: number;
      penumbra?: number;
      distance?: number;
      decay?: number;
      castShadow?: boolean;
    }>;
    hemisphereLights?: Array<{
      skyColor?: string | number;
      groundColor?: string | number;
      intensity?: number;
      position?: { x: number; y: number; z: number };
    }>;
    rectAreaLights?: Array<{
      color?: string | number;
      intensity?: number;
      width?: number;
      height?: number;
      position: { x: number; y: number; z: number };
    }>;
    lightProbes?: Array<{
      type?: 'lightProbe' | 'hemisphereLightProbe';
      sh?: number[];
      skyColor?: string | number;
      groundColor?: string | number;
      intensity?: number;
    }>;
  };
  fog?: {
    type?: 'linear' | 'exponential' | 'exponential-squared' | 'none';
    color?: string | number;
    near?: number;
    far?: number;
    density?: number;
  };
  background?: string | number | null;
  environment?: {
    environmentMap?: any;
    intensity?: number;
  };
  objects?: ThreeJSObjectJSON[];
  particleSystems?: any[];
  postProcessing?: any;
  audio?: any[];
  curves?: any[];
  lightProbes?: any[];
  clippingPlanes?: any[];
  visible?: boolean;
  renderOrder?: number;
}


