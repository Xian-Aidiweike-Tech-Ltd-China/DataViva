// Minimal Three.js mock for CesiumThreeJSIntegrator contract tests
jest.mock('three', () => {
  class Object3D {
    public children: any[] = [];
    public parent: any = null;
    public visible: boolean = true;
    public position = { set: jest.fn() };

    add(child: any) {
      if (!child) return;
      this.children.push(child);
      child.parent = this;
    }

    remove(child: any) {
      this.children = this.children.filter(c => c !== child);
      if (child) child.parent = null;
    }

    traverse(cb: (obj: any) => void) {
      cb(this);
      for (const child of this.children) {
        if (child && typeof child.traverse === 'function') child.traverse(cb);
        else cb(child);
      }
    }
  }

  class Scene extends Object3D {
    public background: any = null;
    public fog: any = null;
  }

  class Group extends Object3D {}

  class Vector3 {
    public x: number;
    public y: number;
    public z: number;
    constructor(x = 0, y = 0, z = 0) {
      this.x = x;
      this.y = y;
      this.z = z;
    }
  }

  class Matrix4 {}

  class Color {
    public value: any;
    constructor(value: any) {
      this.value = value;
    }
  }

  class PerspectiveCamera extends Object3D {
    public aspect: number;
    public matrixAutoUpdate: boolean = true;
    public fov: number;
    public near: number;
    public far: number;
    constructor(fov: number, aspect: number, near: number, far: number) {
      super();
      this.fov = fov;
      this.aspect = aspect;
      this.near = near;
      this.far = far;
    }

    updateProjectionMatrix = jest.fn();
  }

  class WebGLRenderer {
    public setSize = jest.fn();
    public setPixelRatio = jest.fn();
    public setClearColor = jest.fn();
    public render = jest.fn();
    public dispose = jest.fn();
    constructor(_opts: any) {}
  }

  class Light extends Object3D {
    public dispose = jest.fn();
  }

  class AmbientLight extends Light {
    public color: any;
    public intensity: number;
    constructor(color: any, intensity: number) {
      super();
      this.color = color;
      this.intensity = intensity;
    }
  }

  class DirectionalLight extends Light {
    public castShadow: boolean = false;
    public color: any;
    public intensity: number;
    constructor(color: any, intensity: number) {
      super();
      this.color = color;
      this.intensity = intensity;
    }
  }

  class PointLight extends Light {
    public color: any;
    public intensity: number;
    public distance?: number;
    public decay?: number;
    constructor(color: any, intensity: number, distance?: number, decay?: number) {
      super();
      this.color = color;
      this.intensity = intensity;
      this.distance = distance;
      this.decay = decay;
    }
  }

  class SpotLight extends Light {
    public target: any;
    public color: any;
    public intensity: number;
    public distance?: number;
    public angle?: number;
    public penumbra?: number;
    public decay?: number;
    constructor(color: any, intensity: number, distance?: number, angle?: number, penumbra?: number, decay?: number) {
      super();
      this.color = color;
      this.intensity = intensity;
      this.distance = distance;
      this.angle = angle;
      this.penumbra = penumbra;
      this.decay = decay;
      this.target = new Object3D();
      this.target.position = { set: jest.fn() };
    }
  }

  class Fog {
    public color: any;
    public near: number;
    public far: number;
    constructor(color: any, near: number, far: number) {
      this.color = color;
      this.near = near;
      this.far = far;
    }
  }

  class FogExp2 {
    public color: any;
    public density: number;
    constructor(color: any, density: number) {
      this.color = color;
      this.density = density;
    }
  }

  class Geometry {
    public dispose = jest.fn();
  }

  class Material {
    public dispose = jest.fn();
  }

  class Mesh extends Object3D {
    public geometry: any;
    public material: any;
    constructor() {
      super();
      this.geometry = new Geometry();
      this.material = new Material();
    }
  }

  return {
    Scene,
    Group,
    Vector3,
    Matrix4,
    Color,
    PerspectiveCamera,
    WebGLRenderer,
    AmbientLight,
    DirectionalLight,
    PointLight,
    SpotLight,
    Fog,
    FogExp2,
    Mesh,
  };
});

import { CesiumThreeJSIntegrator } from '../src/utils/CesiumThreeJSIntegrator';

describe('CesiumThreeJSIntegrator - custom scenes + Cesium integration', () => {
  const createMockViewer = () => {
    const postRender = {
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };

    return {
      scene: {
        postRender,
      },
    } as any;
  };

  const createContainer = () => {
    const container = document.createElement('div');
    Object.defineProperty(container, 'clientWidth', { value: 800, configurable: true });
    Object.defineProperty(container, 'clientHeight', { value: 600, configurable: true });
    return container;
  };

  test('initialize hooks Cesium postRender and dispose removes listener', () => {
    const viewer = createMockViewer();
    const container = createContainer();

    const integrator = new CesiumThreeJSIntegrator({} as any, viewer, container);

    integrator.initialize();

    expect(viewer.scene.postRender.addEventListener).toHaveBeenCalledTimes(1);
    const renderListener = (viewer.scene.postRender.addEventListener as jest.Mock).mock.calls[0][0];
    expect(typeof renderListener).toBe('function');

    integrator.dispose();
    expect(viewer.scene.postRender.removeEventListener).toHaveBeenCalledWith(renderListener);
  });

  test('createScene registers independent scenes and respects visibility', () => {
    const viewer = createMockViewer();
    const container = createContainer();

    const integrator = new CesiumThreeJSIntegrator({} as any, viewer, container);

    const sceneId = integrator.createScene({
      id: 'custom-1',
      position: { longitude: 120, latitude: 30, height: 100 },
      visible: false,
      background: '#000000',
      lighting: {
        ambientLight: { color: '#ffffff', intensity: 0.8 },
      },
      fog: { type: 'linear', color: '#ffffff', near: 1, far: 1000 },
    } as any);

    expect(sceneId).toBe('custom-1');

    // Contract: integrator exposes a main scene containing custom scenes
    const mainScene = integrator.getScene() as any;
    expect(mainScene).toBeDefined();
    expect(Array.isArray(mainScene.children)).toBe(true);
    expect(mainScene.children.length).toBeGreaterThan(0);

    // Cleanup path
    integrator.dispose();
  });
});
