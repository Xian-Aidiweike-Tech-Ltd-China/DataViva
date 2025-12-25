import * as THREE from 'three';

export interface ModelLoadResult {
  success: boolean;
  model?: any;
  error?: string;
  format: string;
  boundingBox?: THREE.Box3;
  center?: THREE.Vector3;
  animations?: THREE.AnimationClip[]; // Extracted animations from GLTF/FBX/etc.
}

export interface ModelLoadOptions {
  scale?: number;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  material?: THREE.Material;
  castShadow?: boolean;
  receiveShadow?: boolean;
}
