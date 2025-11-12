/**
 * Example: Creating Complex 3D Scenes with Three.js in GIS Plugin
 * 
 * This example demonstrates how to create complex 3D scenes with:
 * - Multiple objects (buildings, trees, lights, etc.)
 * - Custom Three.js geometry
 * - Advanced lighting setup
 * - Fog and atmospheric effects
 * - Animated elements
 * - Particle systems
 */

import * as THREE from 'three';
import type { CesiumThreeJSIntegrator } from '../src/utils/CesiumThreeJSIntegrator';

/**
 * Create a complex 3D scene with multiple objects
 */
export function createComplexScene(
  integrator: CesiumThreeJSIntegrator,
  position: { longitude: number; latitude: number; height: number }
): string {
  // Step 1: Create a scene with custom lighting and fog
  const sceneId = integrator.createScene({
    id: 'complex-city-scene',
    position: position,
    lighting: {
      // Ambient light for overall illumination
      ambientLight: {
        color: 0xffffff,
        intensity: 0.4
      },
      // Sunlight simulation
      directionalLights: [{
        color: 0xffffff,
        intensity: 0.8,
        position: { x: 1, y: 1, z: 0.5 },
        castShadow: false
      }],
      // Street lights
      pointLights: [
        {
          color: 0xffffee,
          intensity: 1.5,
          position: { x: -10, y: 5, z: 0 },
          distance: 50,
          decay: 2
        },
        {
          color: 0xffffee,
          intensity: 1.5,
          position: { x: 10, y: 5, z: 0 },
          distance: 50,
          decay: 2
        },
        {
          color: 0xffffee,
          intensity: 1.5,
          position: { x: 0, y: 5, z: -10 },
          distance: 50,
          decay: 2
        }
      ],
      // Spotlight for building entrance
      spotLights: [{
        color: 0xffffff,
        intensity: 2.0,
        position: { x: 0, y: 8, z: 5 },
        target: { x: 0, y: 0, z: 5 },
        angle: Math.PI / 6,
        penumbra: 0.3,
        distance: 30
      }]
    },
    fog: {
      type: 'linear',
      color: 0xcccccc,
      near: 100,
      far: 1000
    }
  });

  // Step 2: Get the Three.js scene to add custom objects
  const scene = integrator.getSceneById(sceneId);
  if (!scene) {
    throw new Error('Failed to create scene');
  }

  // Step 3: Create a complex scene group with multiple objects
  const cityGroup = new THREE.Group();

  // Building 1: Main skyscraper
  const building1 = createBuilding(0, 0, 0, 20, 30, 15, 0x888888);
  cityGroup.add(building1);

  // Building 2: Smaller building
  const building2 = createBuilding(15, 0, 0, 12, 20, 10, 0x666666);
  cityGroup.add(building2);

  // Building 3: Office building
  const building3 = createBuilding(-15, 0, 0, 15, 25, 12, 0x777777);
  cityGroup.add(building3);

  // Trees around the buildings
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const radius = 25;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const tree = createTree(x, 0, z);
    cityGroup.add(tree);
  }

  // Ground plane
  const ground = createGround(50, 50, 0x3a5f3a);
  cityGroup.add(ground);

  // Roads
  const road1 = createRoad(0, 0.1, 0, 50, 4, 0x333333);
  cityGroup.add(road1);
  const road2 = createRoad(0, 0.1, 0, 4, 50, 0x333333);
  cityGroup.add(road2);

  // Street lamps
  const lamp1 = createStreetLamp(-10, 0, 0);
  cityGroup.add(lamp1);
  const lamp2 = createStreetLamp(10, 0, 0);
  cityGroup.add(lamp2);
  const lamp3 = createStreetLamp(0, 0, -10);
  cityGroup.add(lamp3);
  const lamp4 = createStreetLamp(0, 0, 10);
  cityGroup.add(lamp4);

  // Add animated elements (rotating sign)
  const sign = createAnimatedSign(0, 8, 5);
  cityGroup.add(sign);

  // Add particle system (smoke from chimney)
  const smoke = createParticleSystem(0, 25, 0);
  cityGroup.add(smoke);

  // Step 4: Add the complex scene group to the integrator
  integrator.addModel('complex-city', {
    model: cityGroup,
    position: position,
    scale: 1.0,
    sceneId: sceneId
  });

  return sceneId;
}

/**
 * Create a building with windows
 */
function createBuilding(
  x: number, y: number, z: number,
  width: number, height: number, depth: number,
  color: number
): THREE.Group {
  const group = new THREE.Group();

  // Main structure
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.7,
    metalness: 0.1
  });
  const building = new THREE.Mesh(geometry, material);
  building.position.set(x, y + height / 2, z);
  group.add(building);

  // Windows
  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x4444ff,
    emissive: 0x2222aa,
    emissiveIntensity: 0.5,
    transparent: true,
    opacity: 0.8
  });

  const windowSize = 2;
  const windowSpacing = 4;
  const windowsPerFloor = Math.floor(width / windowSpacing);
  const floors = Math.floor(height / windowSpacing);

  for (let floor = 1; floor < floors; floor++) {
    for (let i = 0; i < windowsPerFloor; i++) {
      // Front windows
      const window1 = new THREE.Mesh(
        new THREE.PlaneGeometry(windowSize, windowSize),
        windowMaterial
      );
      window1.position.set(
        x - width / 2 + (i + 0.5) * windowSpacing,
        y + floor * windowSpacing,
        z + depth / 2 + 0.1
      );
      group.add(window1);

      // Back windows
      const window2 = new THREE.Mesh(
        new THREE.PlaneGeometry(windowSize, windowSize),
        windowMaterial
      );
      window2.position.set(
        x - width / 2 + (i + 0.5) * windowSpacing,
        y + floor * windowSpacing,
        z - depth / 2 - 0.1
      );
      window2.rotation.y = Math.PI;
      group.add(window2);
    }
  }

  return group;
}

/**
 * Create a tree
 */
function createTree(x: number, y: number, z: number): THREE.Group {
  const group = new THREE.Group();

  // Trunk
  const trunkGeometry = new THREE.CylinderGeometry(0.5, 0.7, 3, 8);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.set(x, y + 1.5, z);
  group.add(trunk);

  // Foliage (multiple spheres for natural look)
  const foliageMaterial = new THREE.MeshStandardMaterial({
    color: 0x228b22,
    roughness: 0.8
  });

  const foliage1 = new THREE.Mesh(
    new THREE.SphereGeometry(2, 8, 8),
    foliageMaterial
  );
  foliage1.position.set(x, y + 4, z);
  group.add(foliage1);

  const foliage2 = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 8, 8),
    foliageMaterial
  );
  foliage2.position.set(x + 0.5, y + 5, z + 0.5);
  group.add(foliage2);

  const foliage3 = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 8, 8),
    foliageMaterial
  );
  foliage3.position.set(x - 0.5, y + 5, z - 0.5);
  group.add(foliage3);

  return group;
}

/**
 * Create ground plane
 */
function createGround(width: number, depth: number, color: number): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(width, depth);
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.9
  });
  const ground = new THREE.Mesh(geometry, material);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  return ground;
}

/**
 * Create a road
 */
function createRoad(x: number, y: number, z: number, width: number, depth: number, color: number): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(width, depth);
  const material = new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.8
  });
  const road = new THREE.Mesh(geometry, material);
  road.rotation.x = -Math.PI / 2;
  road.position.set(x, y, z);
  
  // Add road markings
  const markingMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00 });
  const markingCount = Math.floor(width / 10);
  for (let i = 0; i < markingCount; i++) {
    const marking = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 0.5),
      markingMaterial
    );
    marking.rotation.x = -Math.PI / 2;
    marking.position.set(x - width / 2 + (i + 0.5) * 10, y + 0.01, z);
    road.add(marking);
  }
  
  return road;
}

/**
 * Create a street lamp
 */
function createStreetLamp(x: number, y: number, z: number): THREE.Group {
  const group = new THREE.Group();

  // Pole
  const poleGeometry = new THREE.CylinderGeometry(0.1, 0.1, 5, 8);
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
  const pole = new THREE.Mesh(poleGeometry, poleMaterial);
  pole.position.set(x, y + 2.5, z);
  group.add(pole);

  // Lamp head
  const lampGeometry = new THREE.SphereGeometry(0.3, 8, 8);
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffaa,
    emissive: 0xffffaa,
    emissiveIntensity: 1.0
  });
  const lamp = new THREE.Mesh(lampGeometry, lampMaterial);
  lamp.position.set(x, y + 5, z);
  group.add(lamp);

  // Light source (point light will be added to scene separately)
  return group;
}

/**
 * Create an animated sign (rotating)
 */
function createAnimatedSign(x: number, y: number, z: number): THREE.Group {
  const group = new THREE.Group();

  // Sign board
  const signGeometry = new THREE.BoxGeometry(3, 1, 0.2);
  const signMaterial = new THREE.MeshStandardMaterial({
    color: 0xff0000,
    emissive: 0x440000,
    emissiveIntensity: 0.3
  });
  const sign = new THREE.Mesh(signGeometry, signMaterial);
  sign.position.set(x, y, z);
  group.add(sign);

  // Text (simplified as colored planes)
  const textMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff });
  const text1 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.3),
    textMaterial
  );
  text1.position.set(x - 0.5, y, z + 0.11);
  group.add(text1);

  const text2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.3),
    textMaterial
  );
  text2.position.set(x + 0.5, y, z + 0.11);
  group.add(text2);

  // Add rotation animation (this would be handled in render loop)
  // For now, we'll just mark it as needing animation
  (group as any).needsAnimation = true;
  (group as any).rotationSpeed = 0.01;

  return group;
}

/**
 * Create a particle system (smoke)
 */
function createParticleSystem(x: number, y: number, z: number): THREE.Group {
  const group = new THREE.Group();

  // Create particles using instanced geometry for performance
  const particleCount = 50;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3] = x + (Math.random() - 0.5) * 2;
    positions[i3 + 1] = y + Math.random() * 5;
    positions[i3 + 2] = z + (Math.random() - 0.5) * 2;

    const gray = 0.3 + Math.random() * 0.3;
    colors[i3] = gray;
    colors[i3 + 1] = gray;
    colors[i3 + 2] = gray;

    sizes[i] = Math.random() * 2 + 1;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.PointsMaterial({
    size: 2,
    vertexColors: true,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending
  });

  const particles = new THREE.Points(geometry, material);
  group.add(particles);

  // Mark for animation
  (group as any).needsAnimation = true;
  (group as any).particleSystem = particles;

  return group;
}

/**
 * Example: Create multiple complex scenes at different locations
 */
export function createMultipleComplexScenes(integrator: CesiumThreeJSIntegrator): void {
  // Scene 1: City center
  createComplexScene(integrator, {
    longitude: 116.4074,
    latitude: 39.9042,
    height: 0
  });

  // Scene 2: Industrial area
  const industrialSceneId = integrator.createScene({
    id: 'industrial-scene',
    position: { longitude: 116.4174, latitude: 39.9142, height: 0 },
    lighting: {
      ambientLight: { color: 0xffffff, intensity: 0.3 },
      pointLights: [
        { color: 0xffaa00, intensity: 2.0, position: { x: 0, y: 10, z: 0 }, distance: 100 }
      ]
    },
    fog: {
      type: 'exponential',
      color: 0x888888,
      density: 0.001
    }
  });

  // Add industrial buildings
  const industrialGroup = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const building = createBuilding(
      i * 20 - 40, 0, 0,
      15, 15 + Math.random() * 10, 15,
      0x555555
    );
    industrialGroup.add(building);
  }
  
  integrator.addModel('industrial-complex', {
    model: industrialGroup,
    position: { longitude: 116.4174, latitude: 39.9142, height: 0 },
    sceneId: industrialSceneId
  });
}

/**
 * Example: Access and modify scene directly
 */
export function modifySceneDirectly(integrator: CesiumThreeJSIntegrator, sceneId: string): void {
  const scene = integrator.getSceneById(sceneId);
  if (!scene) return;

  // Add custom objects directly to the scene
  const customObject = new THREE.Mesh(
    new THREE.TorusGeometry(5, 1, 16, 100),
    new THREE.MeshStandardMaterial({ color: 0xff00ff })
  );
  customObject.position.set(0, 10, 0);
  scene.add(customObject);

  // Add helpers
  const axesHelper = new THREE.AxesHelper(10);
  scene.add(axesHelper);

  const gridHelper = new THREE.GridHelper(50, 50);
  scene.add(gridHelper);
}

