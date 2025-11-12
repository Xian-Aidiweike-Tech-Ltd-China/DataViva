# Guide: Creating Complex 3D Scenes with Three.js in GIS Plugin

## Overview

The GIS plugin fully supports creating complex 3D scenes using Three.js. You can build intricate 3D environments with multiple objects, custom geometry, advanced lighting, particle systems, and animations - all positioned accurately on the Cesium earth surface.

## Capabilities

✅ **Multiple Independent Scenes** - Create separate 3D scenes at different geographic locations  
✅ **Custom Geometry** - Build any Three.js geometry (boxes, spheres, cylinders, custom meshes, etc.)  
✅ **Complex Compositions** - Group multiple objects together using THREE.Group  
✅ **Advanced Lighting** - Ambient, directional, point, and spot lights per scene  
✅ **Fog & Atmosphere** - Linear, exponential fog effects  
✅ **Particle Systems** - Smoke, dust, rain, snow, etc.  
✅ **Animations** - Rotating objects, moving elements, animated materials  
✅ **Direct Scene Access** - Full access to Three.js scene for advanced features  
✅ **Proper Geospatial Positioning** - All objects correctly positioned using ENU transformation  

## Quick Start

### Basic Example

```typescript
import { CesiumThreeJSIntegrator } from './utils/CesiumThreeJSIntegrator';
import * as THREE from 'three';

// Get the integrator instance (already initialized in the plugin)
const integrator = threeJSIntegrator; // From CesiumMap component

// Create a scene
const sceneId = integrator.createScene({
  id: 'my-complex-scene',
  position: { longitude: 116.4074, latitude: 39.9042, height: 0 },
  lighting: {
    ambientLight: { color: 0xffffff, intensity: 0.6 },
    directionalLights: [{
      color: 0xffffff,
      intensity: 0.8,
      position: { x: 1, y: 1, z: 1 }
    }]
  }
});

// Create a complex group of objects
const cityGroup = new THREE.Group();

// Add buildings
const building1 = new THREE.Mesh(
  new THREE.BoxGeometry(20, 30, 15),
  new THREE.MeshStandardMaterial({ color: 0x888888 })
);
building1.position.set(0, 15, 0);
cityGroup.add(building1);

// Add trees
for (let i = 0; i < 10; i++) {
  const tree = new THREE.Mesh(
    new THREE.ConeGeometry(2, 5, 8),
    new THREE.MeshStandardMaterial({ color: 0x228b22 })
  );
  tree.position.set(
    Math.cos(i / 10 * Math.PI * 2) * 25,
    2.5,
    Math.sin(i / 10 * Math.PI * 2) * 25
  );
  cityGroup.add(tree);
}

// Add the complex scene to the integrator
integrator.addModel('my-city', {
  model: cityGroup,
  position: { longitude: 116.4074, latitude: 39.9042, height: 0 },
  sceneId: sceneId
});
```

## Advanced Techniques

### 1. Creating Complex Buildings

```typescript
function createComplexBuilding(): THREE.Group {
  const building = new THREE.Group();
  
  // Main structure
  const main = new THREE.Mesh(
    new THREE.BoxGeometry(20, 40, 20),
    new THREE.MeshStandardMaterial({ color: 0x888888 })
  );
  building.add(main);
  
  // Windows
  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x4444ff,
    emissive: 0x2222aa,
    emissiveIntensity: 0.5
  });
  
  for (let floor = 1; floor < 10; floor++) {
    for (let i = 0; i < 4; i++) {
      const window = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        windowMaterial
      );
      window.position.set(
        -8 + i * 5,
        floor * 4,
        10.1
      );
      building.add(window);
    }
  }
  
  return building;
}
```

### 2. Particle Systems

```typescript
function createSmoke(x: number, y: number, z: number): THREE.Points {
  const particleCount = 100;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3] = x + (Math.random() - 0.5) * 5;
    positions[i3 + 1] = y + Math.random() * 10;
    positions[i3 + 2] = z + (Math.random() - 0.5) * 5;
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  
  const material = new THREE.PointsMaterial({
    size: 2,
    color: 0x888888,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending
  });
  
  return new THREE.Points(geometry, material);
}
```

### 3. Animated Objects

```typescript
// Create rotating sign
const sign = new THREE.Mesh(
  new THREE.BoxGeometry(3, 1, 0.2),
  new THREE.MeshStandardMaterial({ color: 0xff0000 })
);

// In your animation loop (or use Three.js AnimationMixer)
function animate() {
  sign.rotation.y += 0.01;
  requestAnimationFrame(animate);
}
animate();
```

### 4. Terrain and Ground

```typescript
function createTerrain(width: number, depth: number): THREE.Mesh {
  // Create ground plane
  const geometry = new THREE.PlaneGeometry(width, depth, 50, 50);
  
  // Displace vertices for terrain
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    const y = Math.sin(x * 0.1) * Math.cos(z * 0.1) * 2;
    positions.setY(i, y);
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  
  const material = new THREE.MeshStandardMaterial({
    color: 0x3a5f3a,
    roughness: 0.9
  });
  
  const terrain = new THREE.Mesh(geometry, material);
  terrain.rotation.x = -Math.PI / 2;
  return terrain;
}
```

### 5. Advanced Lighting Setup

```typescript
const sceneId = integrator.createScene({
  id: 'night-scene',
  position: { longitude: 116.4074, latitude: 39.9042, height: 0 },
  lighting: {
    // Dim ambient for night
    ambientLight: { color: 0x222244, intensity: 0.2 },
    
    // Moonlight
    directionalLights: [{
      color: 0xaaaaff,
      intensity: 0.3,
      position: { x: -1, y: 1, z: 0.5 }
    }],
    
    // Street lights
    pointLights: [
      { color: 0xffffee, intensity: 2.0, position: { x: -10, y: 5, z: 0 }, distance: 50 },
      { color: 0xffffee, intensity: 2.0, position: { x: 10, y: 5, z: 0 }, distance: 50 },
      { color: 0xffffee, intensity: 2.0, position: { x: 0, y: 5, z: -10 }, distance: 50 }
    ],
    
    // Building spotlights
    spotLights: [
      {
        color: 0xffffff,
        intensity: 3.0,
        position: { x: 0, y: 20, z: 0 },
        target: { x: 0, y: 0, z: 0 },
        angle: Math.PI / 4,
        penumbra: 0.2
      }
    ]
  },
  fog: {
    type: 'exponential',
    color: 0x000033,
    density: 0.0003
  }
});
```

### 6. Direct Scene Manipulation

```typescript
// Get direct access to Three.js scene
const scene = integrator.getSceneById('my-scene');

// Add any Three.js object directly
const customObject = new THREE.Mesh(
  new THREE.TorusKnotGeometry(5, 1, 100, 16),
  new THREE.MeshStandardMaterial({ color: 0xff00ff })
);
scene.add(customObject);

// Add helpers
scene.add(new THREE.AxesHelper(10));
scene.add(new THREE.GridHelper(50, 50));

// Add post-processing effects (if using Three.js post-processing)
// scene.add(postProcessingPass);
```

## Best Practices

### 1. Group Related Objects

Always group related objects together for better organization and performance:

```typescript
const cityGroup = new THREE.Group();
cityGroup.add(building1);
cityGroup.add(building2);
cityGroup.add(trees);
cityGroup.add(lights);

integrator.addModel('city', {
  model: cityGroup,
  position: { longitude: X, latitude: Y, height: 0 },
  sceneId: sceneId
});
```

### 2. Use Instanced Geometry for Repeated Objects

For many similar objects (trees, lamps, etc.), use instanced geometry:

```typescript
const treeGeometry = new THREE.ConeGeometry(2, 5, 8);
const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x228b22 });
const treeMesh = new THREE.InstancedMesh(treeGeometry, treeMaterial, 100);

for (let i = 0; i < 100; i++) {
  const matrix = new THREE.Matrix4();
  matrix.setPosition(
    Math.random() * 100 - 50,
    0,
    Math.random() * 100 - 50
  );
  treeMesh.setMatrixAt(i, matrix);
}
```

### 3. Optimize Materials

Reuse materials when possible:

```typescript
const buildingMaterial = new THREE.MeshStandardMaterial({ color: 0x888888 });
const building1 = new THREE.Mesh(geometry1, buildingMaterial);
const building2 = new THREE.Mesh(geometry2, buildingMaterial);
```

### 4. Manage Scene Complexity

- Use LOD (Level of Detail) for distant objects
- Cull objects outside camera view
- Use simpler geometry for far objects
- Limit particle counts

### 5. Coordinate System

Remember that all objects are positioned relative to the scene's geographic position. Local coordinates (0, 0, 0) correspond to the scene's longitude/latitude/height.

## Complete Example

See `examples/complex-threejs-scene-example.ts` for a complete working example with:
- Multiple buildings with windows
- Trees and vegetation
- Roads and ground
- Street lamps
- Animated elements
- Particle systems

## Integration with Plugin

The complex scenes work seamlessly with the existing GIS plugin:

```typescript
// In your plugin configuration
{
  "modelLoader": {
    "useHybrid": true,
    "useRealTimeRendering": true
  },
  "entities": [
    {
      "id": "complex-scene",
      "type": "model",
      "position": {
        "longitude": 116.4074,
        "latitude": 39.9042,
        "height": 0
      },
      // Your complex Three.js scene will be added programmatically
    }
  ]
}
```

## Performance Considerations

- **Scene Count**: Limit the number of independent scenes (recommended: < 10)
- **Object Count**: Use instancing for repeated objects
- **Geometry Complexity**: Keep polygon counts reasonable
- **Light Count**: Limit lights per scene (recommended: < 10 total)
- **Particle Count**: Keep particles under 1000 per system

## Troubleshooting

### Objects not visible
- Check that the scene is visible: `integrator.updateScene(sceneId, { visible: true })`
- Verify lighting is sufficient
- Check object positions are within camera view

### Performance issues
- Reduce object count
- Use simpler geometry
- Limit particle systems
- Reduce light count

### Positioning issues
- Remember coordinates are relative to scene position
- Use ENU transformation for accurate placement
- Check height values (0 = ground level)

## References

- [Three.js Documentation](https://threejs.org/docs/)
- [Cesium Blog: Integrating Cesium with Three.js](https://cesium.com/blog/2017/10/23/integrating-cesium-with-threejs/)
- See `THREEJS_INTEGRATION.md` for technical details

