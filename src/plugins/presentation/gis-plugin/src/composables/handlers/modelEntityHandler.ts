import type * as Cesium from 'cesium';

export async function handleModelEntity(params: {
  Cesium: typeof Cesium;
  entityConfig: any;
  entityOptions: any;
  modelLoader: any;
  dataSource: any;
  threeJSIntegrator: any;
  transformCoordinate: (pos: any) => any;
  propsConfigOptions: any;
  sampledScaleProperty: any;
}): Promise<void> {
  const {
    Cesium,
    entityConfig,
    entityOptions,
    modelLoader,
    dataSource,
    threeJSIntegrator,
    transformCoordinate,
    propsConfigOptions,
    sampledScaleProperty
  } = params;

  if (!entityConfig.modelUrl) {
    console.warn('[CesiumMap] Model entity missing modelUrl:', entityConfig);
    return;
  }

  if (!modelLoader) {
    console.warn('[CesiumMap] Model loader not available');
    entityOptions.point = {
      pixelSize: 15,
      color: Cesium.Color.ORANGE,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2
    };
    return;
  }

  const extension = entityConfig.modelUrl.split('.').pop()?.toLowerCase();
  const cesiumFormats = ['gltf', 'glb'];

  if (extension && cesiumFormats.includes(extension)) {
    console.log('[CesiumMap] Loading model from URL:', entityConfig.modelUrl);

    const modelDefaults = (propsConfigOptions as any)?.model;
    const minimumPixelSize =
      typeof entityConfig.minimumPixelSize === 'number'
        ? entityConfig.minimumPixelSize
        : typeof modelDefaults?.minimumPixelSize === 'number'
          ? modelDefaults.minimumPixelSize
          : 64;
    const maximumScale =
      typeof entityConfig.maximumScale === 'number'
        ? entityConfig.maximumScale
        : typeof modelDefaults?.maximumScale === 'number'
          ? modelDefaults.maximumScale
          : 20000;

    entityOptions.model = {
      uri: entityConfig.modelUrl,
      scale: sampledScaleProperty || (typeof entityConfig.scale === 'number' ? entityConfig.scale : 1.0),
      minimumPixelSize,
      maximumScale
    };

    if (typeof entityConfig.heightReference === 'string' && entityConfig.heightReference) {
      const hrKey = entityConfig.heightReference as keyof typeof Cesium.HeightReference;
      if ((Cesium.HeightReference as any)[hrKey] !== undefined) {
        (entityOptions.model as any).heightReference = (Cesium.HeightReference as any)[hrKey];
      }
    }

    // Apply static rotation for Cesium-native models
    // Cesium expects orientation (quaternion). Map JSON rotation {x,y,z} (degrees) -> HPR (radians).
    // Convention used here: heading=z, pitch=y, roll=x.
    if (
      !entityOptions.orientation &&
      entityConfig.rotation &&
      typeof entityConfig.rotation === 'object' &&
      entityConfig.rotation.type !== 'sampled'
    ) {
      const rollDeg = Number(entityConfig.rotation.x ?? 0);
      const pitchDeg = Number(entityConfig.rotation.y ?? 0);
      const headingDeg = Number(entityConfig.rotation.z ?? 0);

      const roll = Cesium.Math.toRadians(isNaN(rollDeg) ? 0 : rollDeg);
      const pitch = Cesium.Math.toRadians(isNaN(pitchDeg) ? 0 : pitchDeg);
      const heading = Cesium.Math.toRadians(isNaN(headingDeg) ? 0 : headingDeg);

      const positionCartesian = (() => {
        if (entityOptions.position) {
          // Support both static Cartesian3 and time-varying Cesium properties (e.g. SampledPositionProperty)
          const p = entityOptions.position as any;
          if (p && typeof p.getValue === 'function') {
            try {
              return p.getValue(Cesium.JulianDate.now());
            } catch {
              // fallthrough
            }
          }
          return p;
        }
        const pos = entityConfig.position || { longitude: 0, latitude: 0, height: 0 };
        const transformed = transformCoordinate({
          longitude: pos.longitude,
          latitude: pos.latitude,
          height: pos.height ?? 0
        }) as { longitude: number; latitude: number; height: number };
        return Cesium.Cartesian3.fromDegrees(
          transformed.longitude,
          transformed.latitude,
          transformed.height ?? 0
        );
      })();

      if (!positionCartesian) {
        return;
      }

      entityOptions.orientation = Cesium.Transforms.headingPitchRollQuaternion(
        positionCartesian,
        new Cesium.HeadingPitchRoll(heading, pitch, roll)
      );
    }
    return;
  }

  entityOptions.point = {
    pixelSize: 10,
    color: Cesium.Color.YELLOW,
    outlineColor: Cesium.Color.WHITE,
    outlineWidth: 2
  };

  console.log('[CesiumMap] Loading model from URL:', entityConfig.modelUrl);

  modelLoader
    .loadModel(entityConfig.modelUrl, {
      scale: entityConfig.scale || 1.0,
      rotation: entityConfig.rotation,
      ...(propsConfigOptions as any)?.modelLoader?.threejsOptions
    })
    .then((modelResult: any) => {
      console.log('[CesiumMap] Model load result:', modelResult);
      if (modelResult.success && modelResult.model) {
        const useRealTimeRendering = (propsConfigOptions as any)?.modelLoader?.useRealTimeRendering !== false;

        if (useRealTimeRendering && threeJSIntegrator) {
          try {
            const position = entityConfig.position || { longitude: 0, latitude: 0, height: 0 };
            const transformedPosition = transformCoordinate({
              longitude: position.longitude,
              latitude: position.latitude,
              height: position.height ?? 0
            }) as { longitude: number; latitude: number; height: number };

            const animationConfig = entityConfig.modelTypeSettings?.animation || {};
            const animationsEnabled = animationConfig.enabled !== false;

            threeJSIntegrator.addModel(entityConfig.id, {
              model: modelResult.model,
              position: transformedPosition,
              scale: entityConfig.scale || 1.0,
              rotation: entityConfig.rotation,
              showBoundingBox: entityConfig.showBoundingBox || false,
              animations: modelResult.animations,
              animationConfig: animationsEnabled
                ? {
                    enabled: true,
                    loop: animationConfig.loop !== false,
                    timeScale: animationConfig.speed || 1.0,
                    clipIndex: 0
                  }
                : { enabled: false }
            });

            if (dataSource) {
              const entity = dataSource.entities.getById(entityConfig.id);
              if (entity) {
                entity.point = undefined;
                console.log('[CesiumMap] Model loaded successfully with real-time Three.js rendering');
              }
            }
          } catch (error) {
            console.error('[CesiumMap] Failed to add model to Three.js integrator:', error);
            fallbackToBillboard();
          }
        } else {
          fallbackToBillboard();
        }

        function fallbackToBillboard() {
          const cesiumPrimitive = modelLoader.createCesiumPrimitiveFromThreeJS(
            modelResult.model,
            Cesium,
            entityConfig.position || { longitude: 0, latitude: 0, height: 0 },
            { scale: entityConfig.scale || 1.0 }
          );

          if (dataSource) {
            const entity = dataSource.entities.getById(entityConfig.id);
            if (entity) {
              entity.point = undefined;
              if (cesiumPrimitive instanceof Cesium.Entity) {
                if (cesiumPrimitive.billboard) {
                  entity.billboard = cesiumPrimitive.billboard;
                  console.log('[CesiumMap] Model loaded successfully as billboard');
                } else if (cesiumPrimitive.point) {
                  entity.point = cesiumPrimitive.point;
                  console.log('[CesiumMap] Model loaded successfully as point');
                }
              }
            } else {
              console.warn('[CesiumMap] Entity not found after model load:', entityConfig.id);
            }
          }
        }
      } else {
        console.error('[CesiumMap] Failed to load model:', modelResult.error);
      }
    })
    .catch((error: any) => {
      console.error('[CesiumMap] Error loading model:', error);
    });
}
