import * as THREE from 'three';

export interface SceneLightingConfig {
  ambientLight?: { color?: number | string; intensity?: number };
  directionalLights?: Array<{ color?: number | string; intensity?: number; position?: { x: number; y: number; z: number }; castShadow?: boolean }>;
  pointLights?: Array<{ color?: number | string; intensity?: number; position: { x: number; y: number; z: number }; distance?: number; decay?: number }>;
  spotLights?: Array<{ color?: number | string; intensity?: number; position: { x: number; y: number; z: number }; target: { x: number; y: number; z: number }; angle?: number; penumbra?: number; distance?: number; decay?: number }>;
}

export interface SceneFogConfig {
  type?: 'none' | 'linear' | 'exponential' | 'exponential-squared';
  color?: number | string;
  near?: number;
  far?: number;
  density?: number;
}

export interface ThreeJSSceneConfig {
  id: string;
  position: { longitude: number; latitude: number; height: number };
  lighting?: SceneLightingConfig;
  fog?: SceneFogConfig;
  background?: number | string | THREE.Color | THREE.Texture | null;
  visible?: boolean;
}

export interface SceneData {
  scene: THREE.Scene;
  group: THREE.Group;
  config: ThreeJSSceneConfig;
  lights: THREE.Light[];
  fog: THREE.Fog | THREE.FogExp2 | null;
  models: Set<string>;
}

function parseColor(color: number | string | THREE.Color): THREE.Color {
  if (color instanceof THREE.Color) return color;
  if (typeof color === 'string') return new THREE.Color(color);
  return new THREE.Color(color);
}

export function createManagedScene(
  mainScene: THREE.Scene,
  config: ThreeJSSceneConfig,
  existing: Map<string, SceneData>
): SceneData {
  if (existing.has(config.id)) {
    throw new Error(`Scene ${config.id} already exists`);
  }

  const scene = new THREE.Scene();

  if (config.background !== undefined) {
    if (typeof config.background === 'string' || typeof config.background === 'number') {
      scene.background = new THREE.Color(config.background);
    } else {
      scene.background = config.background;
    }
  }

  const group = new THREE.Group();
  scene.add(group);

  const lights: THREE.Light[] = [];
  if (config.lighting) {
    if (config.lighting.ambientLight) {
      const ambient = new THREE.AmbientLight(
        parseColor(config.lighting.ambientLight.color || 0xffffff),
        config.lighting.ambientLight.intensity || 1.0
      );
      scene.add(ambient);
      lights.push(ambient);
    }

    if (config.lighting.directionalLights) {
      config.lighting.directionalLights.forEach((lightConfig) => {
        const light = new THREE.DirectionalLight(
          parseColor(lightConfig.color || 0xffffff),
          lightConfig.intensity || 1.0
        );
        if (lightConfig.position) {
          light.position.set(lightConfig.position.x, lightConfig.position.y, lightConfig.position.z);
        }
        light.castShadow = lightConfig.castShadow || false;
        scene.add(light);
        lights.push(light);
      });
    }

    if (config.lighting.pointLights) {
      config.lighting.pointLights.forEach((lightConfig) => {
        const light = new THREE.PointLight(
          parseColor(lightConfig.color || 0xffffff),
          lightConfig.intensity || 1.0,
          lightConfig.distance,
          lightConfig.decay
        );
        light.position.set(lightConfig.position.x, lightConfig.position.y, lightConfig.position.z);
        scene.add(light);
        lights.push(light);
      });
    }

    if (config.lighting.spotLights) {
      config.lighting.spotLights.forEach((lightConfig) => {
        const light = new THREE.SpotLight(
          parseColor(lightConfig.color || 0xffffff),
          lightConfig.intensity || 1.0,
          lightConfig.distance,
          lightConfig.angle || Math.PI / 3,
          lightConfig.penumbra || 0,
          lightConfig.decay || 1
        );
        light.position.set(lightConfig.position.x, lightConfig.position.y, lightConfig.position.z);
        light.target.position.set(lightConfig.target.x, lightConfig.target.y, lightConfig.target.z);
        scene.add(light);
        scene.add(light.target);
        lights.push(light);
      });
    }
  } else {
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(1, 1, 1);
    scene.add(ambient);
    scene.add(directional);
    lights.push(ambient, directional);
  }

  let fog: THREE.Fog | THREE.FogExp2 | null = null;
  if (config.fog && config.fog.type !== 'none') {
    const fogColor = parseColor(config.fog.color || 0xffffff);
    if (config.fog.type === 'linear') {
      fog = new THREE.Fog(fogColor, config.fog.near || 1, config.fog.far || 1000);
    } else {
      fog = new THREE.FogExp2(fogColor, config.fog.density || 0.00025);
    }
    scene.fog = fog;
  }

  group.visible = config.visible !== false;

  const sceneData: SceneData = {
    scene,
    group,
    config: { ...config },
    lights,
    fog,
    models: new Set()
  };

  existing.set(config.id, sceneData);
  mainScene.add(scene);

  return sceneData;
}

export function updateManagedScene(sceneData: SceneData, updates: Partial<ThreeJSSceneConfig>): void {
  if (updates.visible !== undefined) {
    sceneData.group.visible = updates.visible;
  }

  if (updates.background !== undefined) {
    if (typeof updates.background === 'string' || typeof updates.background === 'number') {
      sceneData.scene.background = new THREE.Color(updates.background);
    } else {
      sceneData.scene.background = updates.background;
    }
  }

  if (updates.fog) {
    if (updates.fog.type === 'none') {
      sceneData.scene.fog = null;
      sceneData.fog = null;
    } else {
      const fogColor = parseColor(updates.fog.color || 0xffffff);
      sceneData.fog = updates.fog.type === 'linear'
        ? new THREE.Fog(fogColor, updates.fog.near || 1, updates.fog.far || 1000)
        : new THREE.FogExp2(fogColor, updates.fog.density || 0.00025);
      sceneData.scene.fog = sceneData.fog;
    }
  }

  sceneData.config = { ...sceneData.config, ...updates };
}

export function disposeManagedScene(mainScene: THREE.Scene, sceneData: SceneData): void {
  sceneData.lights.forEach((light) => {
    sceneData.scene.remove(light);
    if (light instanceof THREE.SpotLight) {
      sceneData.scene.remove(light.target);
    }
    light.dispose();
  });

  sceneData.scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach((mat) => mat.dispose());
        } else {
          object.material.dispose();
        }
      }
    }
  });

  mainScene.remove(sceneData.scene);
}
