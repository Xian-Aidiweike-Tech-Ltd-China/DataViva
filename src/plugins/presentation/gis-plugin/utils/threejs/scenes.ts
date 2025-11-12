/**
 * Scene building for Three.js scene builder
 * 
 * Main entry point for building complete Three.js scenes from JSON
 */

import * as THREE from 'three';
import type { CesiumThreeJSIntegrator, ThreeJSSceneConfig } from '../../src/utils/CesiumThreeJSIntegrator';
import type { ThreeJSSceneJSON } from './types';
import { buildThreeJSObject } from './objects';

/**
 * Build a complex Three.js scene from JSON and add it to the integrator
 * 
 * @param integrator - The CesiumThreeJSIntegrator instance
 * @param sceneJSON - JSON definition of the scene
 */
export async function buildSceneFromJSON(
  integrator: CesiumThreeJSIntegrator,
  sceneJSON: ThreeJSSceneJSON
): Promise<string> {
  // Create the scene with lighting and fog
  const sceneConfig: ThreeJSSceneConfig = {
    id: sceneJSON.id,
    position: sceneJSON.position,
    lighting: sceneJSON.lighting,
    fog: sceneJSON.fog,
    background: sceneJSON.background,
    visible: sceneJSON.visible
  };

  const sceneId = integrator.createScene(sceneConfig);

  // Build all objects and group them
  const rootGroup = new THREE.Group();
  
  if (sceneJSON.objects && Array.isArray(sceneJSON.objects)) {
    for (const objJSON of sceneJSON.objects) {
      try {
        const obj = await buildThreeJSObject(objJSON);
        rootGroup.add(obj);
      } catch (error) {
        console.error('[json-to-threejs-scene] Failed to build object:', error, objJSON);
      }
    }
  }

  // Add the scene group to the integrator
  integrator.addModel(sceneJSON.id, {
    model: rootGroup,
    position: sceneJSON.position,
    scale: 1.0,
    sceneId: sceneId
  });

  // Note: Post-processing, particle systems, audio, etc. would need to be
  // handled separately as they require additional setup in the renderer/scene
  // This is a foundation that can be extended

  return sceneId;
}

/**
 * Build multiple scenes from JSON array
 */
export async function buildScenesFromJSON(
  integrator: CesiumThreeJSIntegrator,
  scenesJSON: ThreeJSSceneJSON[]
): Promise<string[]> {
  const sceneIds: string[] = [];
  for (const sceneJSON of scenesJSON) {
    try {
      const sceneId = await buildSceneFromJSON(integrator, sceneJSON);
      sceneIds.push(sceneId);
    } catch (error) {
      console.error('[json-to-threejs-scene] Failed to build scene:', error, sceneJSON);
    }
  }
  return sceneIds;
}


