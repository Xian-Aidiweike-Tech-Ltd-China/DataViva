/**
 * Material building for Three.js scene builder
 * 
 * Supports all Three.js material types including custom shaders
 */

import * as THREE from 'three';
import { loadTexture, parseColor } from './textures';

/**
 * Build material from JSON definition
 */
export async function buildMaterial(materialDef: any): Promise<THREE.Material> {
  if (!materialDef) {
    return new THREE.MeshStandardMaterial();
  }

  const type = materialDef.type || 'standard';
  const color = parseColor(materialDef.color);

  // Common material properties
  const commonProps: any = {
    color: color,
    opacity: materialDef.opacity !== undefined ? materialDef.opacity : 1,
    transparent: materialDef.transparent || false,
    side: materialDef.side ? THREE[materialDef.side as keyof typeof THREE] as THREE.Side : THREE.FrontSide,
    wireframe: materialDef.wireframe || false,
    flatShading: materialDef.flatShading || false
  };

  // Load textures
  if (materialDef.map) {
    commonProps.map = await loadTexture(materialDef.map);
  }
  if (materialDef.normalMap) {
    commonProps.normalMap = await loadTexture(materialDef.normalMap);
  }
  if (materialDef.bumpMap) {
    commonProps.bumpMap = await loadTexture(materialDef.bumpMap);
  }
  if (materialDef.roughnessMap) {
    commonProps.roughnessMap = await loadTexture(materialDef.roughnessMap);
  }
  if (materialDef.metalnessMap) {
    commonProps.metalnessMap = await loadTexture(materialDef.metalnessMap);
  }
  if (materialDef.aoMap) {
    commonProps.aoMap = await loadTexture(materialDef.aoMap);
  }
  if (materialDef.emissiveMap) {
    commonProps.emissiveMap = await loadTexture(materialDef.emissiveMap);
  }
  if (materialDef.alphaMap) {
    commonProps.alphaMap = await loadTexture(materialDef.alphaMap);
  }
  if (materialDef.envMap) {
    commonProps.envMap = await loadTexture(materialDef.envMap);
  }
  if (materialDef.lightMap) {
    commonProps.lightMap = await loadTexture(materialDef.lightMap);
  }
  if (materialDef.displacementMap) {
    commonProps.displacementMap = await loadTexture(materialDef.displacementMap);
    commonProps.displacementScale = materialDef.displacementScale || 1;
    commonProps.displacementBias = materialDef.displacementBias || 0;
  }

  // Advanced properties
  if (materialDef.vertexColors) {
    commonProps.vertexColors = true;
  }
  if (materialDef.vertexTangents) {
    commonProps.vertexTangents = true;
  }
  if (materialDef.skinning) {
    commonProps.skinning = true;
  }
  if (materialDef.morphTargets) {
    commonProps.morphTargets = true;
  }
  if (materialDef.morphNormals) {
    commonProps.morphNormals = true;
  }

  // Build material based on type
  switch (type) {
    case 'basic':
      return new THREE.MeshBasicMaterial(commonProps);

    case 'lambert':
      return new THREE.MeshLambertMaterial({
        ...commonProps,
        emissive: parseColor(materialDef.emissive),
        emissiveIntensity: materialDef.emissiveIntensity || 0
      });

    case 'phong':
      return new THREE.MeshPhongMaterial({
        ...commonProps,
        emissive: parseColor(materialDef.emissive),
        emissiveIntensity: materialDef.emissiveIntensity || 0,
        specular: parseColor(materialDef.specular),
        shininess: materialDef.shininess || 30
      });

    case 'standard':
      return new THREE.MeshStandardMaterial({
        ...commonProps,
        emissive: parseColor(materialDef.emissive),
        emissiveIntensity: materialDef.emissiveIntensity || 0,
        roughness: materialDef.roughness !== undefined ? materialDef.roughness : 0.5,
        metalness: materialDef.metalness !== undefined ? materialDef.metalness : 0.5
      });

    case 'physical':
      return new THREE.MeshPhysicalMaterial({
        ...commonProps,
        emissive: parseColor(materialDef.emissive),
        emissiveIntensity: materialDef.emissiveIntensity || 0,
        roughness: materialDef.roughness !== undefined ? materialDef.roughness : 0.5,
        metalness: materialDef.metalness !== undefined ? materialDef.metalness : 0.5,
        clearcoat: materialDef.clearcoat || 0,
        clearcoatRoughness: materialDef.clearcoatRoughness || 0,
        transmission: materialDef.transmission || 0,
        thickness: materialDef.thickness || 0
      });

    case 'toon':
      return new THREE.MeshToonMaterial({
        ...commonProps,
        emissive: parseColor(materialDef.emissive),
        emissiveIntensity: materialDef.emissiveIntensity || 0
      });

    case 'normal':
      return new THREE.MeshNormalMaterial(commonProps);

    case 'points':
      return new THREE.PointsMaterial({
        color: color,
        size: materialDef.size || 1,
        sizeAttenuation: materialDef.sizeAttenuation !== false,
        map: commonProps.map,
        transparent: commonProps.transparent,
        opacity: commonProps.opacity
      });

    case 'line':
    case 'lineBasic':
      return new THREE.LineBasicMaterial({
        color: color,
        linewidth: materialDef.linewidth || 1,
        transparent: commonProps.transparent,
        opacity: commonProps.opacity
      });

    case 'lineDashed':
      return new THREE.LineDashedMaterial({
        color: color,
        linewidth: materialDef.linewidth || 1,
        dashSize: materialDef.dashSize || 3,
        gapSize: materialDef.gapSize || 1,
        transparent: commonProps.transparent,
        opacity: commonProps.opacity
      });

    case 'sprite':
      return new THREE.SpriteMaterial({
        color: color,
        map: commonProps.map,
        transparent: commonProps.transparent,
        opacity: commonProps.opacity
      });

    case 'shader':
    case 'rawShader':
      // Custom shader material
      if (!materialDef.shader) {
        console.warn('[json-to-threejs-scene] Shader material requires shader definition');
        return new THREE.MeshStandardMaterial(commonProps);
      }

      const shaderUniforms: { [key: string]: THREE.IUniform } = {};
      if (materialDef.shader.uniforms) {
        const unwrapValue = (input: any): any => {
          if (!input) return input;
          // Vue ref
          if (typeof input === 'object' && (input as any).__v_isRef) {
            return (input as any).value;
          }
          // Generic wrapper: { type, value }
          if (typeof input === 'object' && 'type' in input && 'value' in input) {
            return (input as any).value;
          }
          return input;
        };

        const isVector3Object = (input: any): input is { x: number; y: number; z: number } => {
          return (
            !!input &&
            typeof input === 'object' &&
            typeof (input as any).x === 'number' &&
            typeof (input as any).y === 'number' &&
            typeof (input as any).z === 'number'
          );
        };

        for (const [key, value] of Object.entries(materialDef.shader.uniforms)) {
          const v = unwrapValue(value);

          if (typeof v === 'number') {
            // Could be float uniform OR color integer (0xRRGGBB). THREE.Color supports both.
            shaderUniforms[key] = { value: v };
            continue;
          }

          if (typeof v === 'string') {
            // Support hex / css rgb() / rgba()
            if (v.startsWith('#') || v.startsWith('rgb')) {
              shaderUniforms[key] = { value: new THREE.Color(v) };
              continue;
            }
            shaderUniforms[key] = { value: v };
            continue;
          }

          if (Array.isArray(v) && v.length === 3 && v.every(n => typeof n === 'number')) {
            shaderUniforms[key] = { value: new THREE.Vector3(v[0], v[1], v[2]) };
            continue;
          }

          // Schema Vector3 form: {x,y,z}
          if (isVector3Object(v)) {
            shaderUniforms[key] = { value: new THREE.Vector3(v.x, v.y, v.z) };
            continue;
          }

          // Texture wrapper (keep existing behavior)
          if (v && typeof v === 'object' && (v as any).type === 'texture') {
            shaderUniforms[key] = { value: await loadTexture(v) };
            continue;
          }

          shaderUniforms[key] = { value: v };
        }
      }

      const shaderDefines: { [key: string]: string | number | boolean } = {};
      if (materialDef.shader.defines) {
        Object.assign(shaderDefines, materialDef.shader.defines);
      }

      if (type === 'rawShader') {
        return new THREE.RawShaderMaterial({
          uniforms: shaderUniforms,
          vertexShader: materialDef.shader.vertexShader || '',
          fragmentShader: materialDef.shader.fragmentShader || '',
          defines: shaderDefines,
          ...commonProps
        });
      } else {
        return new THREE.ShaderMaterial({
          uniforms: shaderUniforms,
          vertexShader: materialDef.shader.vertexShader || '',
          fragmentShader: materialDef.shader.fragmentShader || '',
          defines: shaderDefines,
          ...commonProps
        });
      }

    default:
      console.warn(`[json-to-threejs-scene] Unknown material type: ${type}, using standard material`);
      return new THREE.MeshStandardMaterial(commonProps);
  }
}


