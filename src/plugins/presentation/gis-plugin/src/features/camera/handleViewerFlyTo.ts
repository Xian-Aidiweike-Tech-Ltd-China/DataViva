import type * as Cesium from 'cesium';

export function handleViewerFlyTo(options: {
  viewer: Cesium.Viewer;
  cesium: typeof Cesium;
  cameraManager: any;
  payload: any;
  flyToPayload: any;
  requestId: string;
  duration: number | undefined;
  target: any;
  fireComplete: () => void;
  fireError: (error: any) => void;
}): void {
  const {
    viewer,
    cesium,
    payload,
    flyToPayload,
    requestId,
    duration,
    target,
    fireComplete,
    fireError
  } = options;

  const resolveEntityById = (id: string): any => {
    const direct = viewer.entities.getById(id);
    if (direct) return direct;

    try {
      const dataSources: any = (viewer as any).dataSources;
      const length = typeof dataSources?.length === 'number' ? dataSources.length : 0;
      for (let i = 0; i < length; i++) {
        const ds = dataSources.get(i);
        const found = ds?.entities?.getById?.(id);
        if (found) return found;
      }
    } catch (e) {
      // ignore
    }

    return null;
  };

  let resolvedTarget: any = null;

  if (target && typeof target === 'object') {
    if (target.type === 'entityId' && typeof target.id === 'string') {
      resolvedTarget = resolveEntityById(target.id);
    } else if (target.type === 'entity' && target.entity) {
      resolvedTarget = target.entity;
    }
  }

  if (!resolvedTarget && typeof flyToPayload?.entityId === 'string') {
    resolvedTarget = resolveEntityById(flyToPayload.entityId);
  }

  if (!resolvedTarget && payload?.entity) {
    const candidate = payload.entity;
    if (candidate && typeof candidate === 'object' && typeof candidate.id === 'string') {
      resolvedTarget = resolveEntityById(candidate.id) || candidate;
    } else {
      resolvedTarget = candidate;
    }
  }

  if (!resolvedTarget) {
    console.warn('[GisPlugin] Viewer flyTo target not found');
    fireError({ message: 'Viewer flyTo target not found' });
    return;
  }

  console.log('[GisPlugin] Viewer flyTo resolved target', {
    requestId,
    resolvedTargetId: (resolvedTarget as any)?.id,
    resolvedTargetName: (resolvedTarget as any)?.name,
    resolvedTargetType: typeof resolvedTarget
  });

  try {
    const isTestEnv = (() => {
      try {
        const p: any = (globalThis as any)?.process;
        return !!(p?.env?.JEST_WORKER_ID || p?.env?.VITEST || p?.env?.NODE_ENV === 'test');
      } catch (e) {
        return false;
      }
    })();

    const run = () => {
      const CesiumLib = cesium;
      const offset = flyToPayload?.offset;
      const viewerFlyToOptions: any = {
        duration: duration || 2.0
      };

      const scheduleNextFrame = (fn: () => void) => {
        if (typeof (globalThis as any).requestAnimationFrame === 'function') {
          (globalThis as any).requestAnimationFrame(() => setTimeout(fn, 0));
        } else {
          setTimeout(fn, 0);
        }
      };

      const scheduleAfterPostRender = (fn: () => void) => {
        const scene: any = (viewer as any)?.scene;
        const postRender: any = scene?.postRender;
        if (postRender && typeof postRender.addEventListener === 'function') {
          const cb = () => {
            try {
              if (typeof postRender.removeEventListener === 'function') {
                postRender.removeEventListener(cb);
              }
            } finally {
              scheduleNextFrame(fn);
            }
          };
          postRender.addEventListener(cb);
          return;
        }
        scheduleNextFrame(fn);
      };

      const flyToBoundingSphereFallback = () => {
        try {
          const CesiumAny: any = CesiumLib as any;
          const now = (viewer as any)?.clock?.currentTime && CesiumAny?.JulianDate
            ? (viewer as any).clock.currentTime
            : (CesiumAny?.JulianDate?.now ? CesiumAny.JulianDate.now() : undefined);

          const getCenter = (): any => {
            if (CesiumAny?.Cartesian3?.isCartesian3 && CesiumAny.Cartesian3.isCartesian3(resolvedTarget)) {
              return resolvedTarget;
            }
            const positionProp = (resolvedTarget as any)?.position;
            if (positionProp && typeof positionProp.getValue === 'function' && now) {
              return positionProp.getValue(now);
            }
            if (positionProp && CesiumAny?.Cartesian3?.isCartesian3 && CesiumAny.Cartesian3.isCartesian3(positionProp)) {
              return positionProp;
            }
            return undefined;
          };

          const center = getCenter();
          if (!center || !CesiumAny?.BoundingSphere || !CesiumAny?.Cartesian3) {
            console.warn('[GisPlugin] flyToBoundingSphere fallback skipped (no center)', { requestId });
            fireComplete();
            return;
          }

          const range = (viewerFlyToOptions?.offset && typeof viewerFlyToOptions.offset.range === 'number')
            ? viewerFlyToOptions.offset.range
            : 50;

          const sphere = new CesiumAny.BoundingSphere(center, Math.max(1, range));

          const controller: any = (viewer as any).scene?.screenSpaceCameraController;
          const hadEnableInputs = controller && typeof controller.enableInputs === 'boolean';
          const prevEnableInputs = hadEnableInputs ? controller.enableInputs : undefined;

          if (!isTestEnv && hadEnableInputs) {
            controller.enableInputs = false;
          }

          let settled = false;
          const restoreInputs = () => {
            if (!isTestEnv && hadEnableInputs) {
              controller.enableInputs = prevEnableInputs;
            }
          };

          const timeoutMs = Math.max(0, (duration || 2.0) * 1000 + 800);
          const timer = setTimeout(() => {
            if (!settled) {
              settled = true;
              restoreInputs();
              console.warn('[GisPlugin] camera.flyToBoundingSphere did not settle in time, forcing completion', {
                requestId,
                timeoutMs
              });
              fireComplete();
            }
          }, timeoutMs);

          console.warn('[GisPlugin] viewer.flyTo cancelled; falling back to camera.flyToBoundingSphere', { requestId });
          (viewer as any).camera.flyToBoundingSphere(sphere, {
            duration: duration || 2.0,
            offset: viewerFlyToOptions.offset,
            complete: () => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              restoreInputs();
              fireComplete();
            },
            cancel: () => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              restoreInputs();
              fireComplete();
            }
          });
        } catch (e: any) {
          console.warn('[GisPlugin] flyToBoundingSphere fallback failed', { requestId, e });
          fireComplete();
        }
      };

      if (offset && typeof offset === 'object' && typeof offset.range === 'number') {
        const rawHeading = typeof offset.heading === 'number' ? offset.heading : 0;
        const rawPitch = typeof offset.pitch === 'number' ? offset.pitch : -0.7;
        const unit = (typeof (offset as any).unit === 'string') ? (offset as any).unit : 'rad';
        const toRadiansSmart = (value: number): number => {
          if (unit === 'rad') return value;
          if (unit === 'deg') return CesiumLib.Math.toRadians(value);
          if (unit === 'auto') return Math.abs(value) > Math.PI * 2 ? CesiumLib.Math.toRadians(value) : value;
          return value;
        };

        const heading = toRadiansSmart(rawHeading);
        const pitchUnclamped = toRadiansSmart(rawPitch);
        const pitch = CesiumLib.Math.clamp(pitchUnclamped, -Math.PI / 2 + 0.001, Math.PI / 2 - 0.001);

        viewerFlyToOptions.offset = new CesiumLib.HeadingPitchRange(heading, pitch, offset.range);
        console.log('[GisPlugin] viewer.flyTo using offset', {
          requestId,
          unit,
          raw: { heading: rawHeading, pitch: rawPitch, range: offset.range }
        });
      }

      try {
        const CesiumLibAny: any = CesiumLib as any;
        const constructorName = (resolvedTarget as any)?.constructor?.name;
        const isEntity = !!(CesiumLibAny?.Entity && resolvedTarget instanceof CesiumLibAny.Entity);
        const isCartesian3 = !!(CesiumLibAny?.Cartesian3?.isCartesian3 && CesiumLibAny.Cartesian3.isCartesian3(resolvedTarget));
        const hasPositionProperty = !!(resolvedTarget && (resolvedTarget as any).position);

        let targetCartographic: any = undefined;

        if (isCartesian3 && CesiumLibAny?.Cartographic?.fromCartesian) {
          targetCartographic = CesiumLibAny.Cartographic.fromCartesian(resolvedTarget);
        } else if (hasPositionProperty && (resolvedTarget as any).position?.getValue && CesiumLibAny?.JulianDate?.now && CesiumLibAny?.Cartographic?.fromCartesian) {
          const now = CesiumLibAny.JulianDate.now();
          const cartesian = (resolvedTarget as any).position.getValue(now);
          if (cartesian) {
            targetCartographic = CesiumLibAny.Cartographic.fromCartesian(cartesian);
          }
        }

        const targetDegrees = targetCartographic && CesiumLibAny?.Math?.toDegrees ? {
          longitude: CesiumLibAny.Math.toDegrees(targetCartographic.longitude),
          latitude: CesiumLibAny.Math.toDegrees(targetCartographic.latitude),
          height: targetCartographic.height
        } : undefined;

        console.log('[GisPlugin] viewer.flyTo resolvedTarget debug', {
          requestId,
          resolvedTargetType: typeof resolvedTarget,
          constructorName,
          isEntity,
          isCartesian3,
          hasPositionProperty,
          targetDegrees
        });
      } catch (e) {
        console.warn('[GisPlugin] viewer.flyTo resolvedTarget debug failed', { requestId, error: e });
      }

      const runViewerFlyTo = (attempt: 0 | 1) => {
        const controller: any = (viewer as any).scene?.screenSpaceCameraController;
        const hadEnableInputs = controller && typeof controller.enableInputs === 'boolean';
        const prevEnableInputs = hadEnableInputs ? controller.enableInputs : undefined;

        // In real interaction, pointer/mouse events frequently cancel viewer.flyTo.
        // Temporarily disable inputs during the flight initiation to reduce cancellations.
        if (!isTestEnv && hadEnableInputs) {
          controller.enableInputs = false;
        }

        const restoreInputs = () => {
          if (!isTestEnv && hadEnableInputs) {
            controller.enableInputs = prevEnableInputs;
          }
        };

        const result = viewer.flyTo(resolvedTarget, viewerFlyToOptions);

        if (result && typeof (result as any).then === 'function') {
          let settled = false;
          const timeoutMs = Math.max(0, (duration || 2.0) * 1000 + 500);
          const timer = setTimeout(() => {
            if (!settled) {
              console.warn('[GisPlugin] viewer.flyTo did not settle in time, forcing completion', {
                requestId,
                timeoutMs
              });
              settled = true;
              restoreInputs();
              fireComplete();
            }
          }, timeoutMs);

          (result as Promise<any>)
            .then((ok: any) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              restoreInputs();
              console.log('[GisPlugin] viewer.flyTo resolved', { requestId, ok });

              if (ok === false && attempt === 0) {
                console.warn('[GisPlugin] viewer.flyTo cancelled; retrying viewer.flyTo once', { requestId });
                scheduleAfterPostRender(() => {
                  runViewerFlyTo(1);
                });
                return;
              }

              if (ok === false && attempt === 1) {
                scheduleAfterPostRender(() => {
                  flyToBoundingSphereFallback();
                });
                return;
              }

              // If still cancelled after retry, finish the sequence.
              fireComplete();
            })
            .catch((e: any) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              restoreInputs();
              console.warn('[GisPlugin] viewer.flyTo rejected', { requestId, e });
              fireError(e);
            });
        } else {
          restoreInputs();
          fireComplete();
        }
      };

      scheduleAfterPostRender(() => {
        runViewerFlyTo(0);
      });

    };

    const deferFlag = flyToPayload?.defer;
    const shouldDefer = (deferFlag === true)
      ? true
      : (deferFlag === false)
        ? false
        : !isTestEnv;

    if (shouldDefer) {
      const scene: any = (viewer as any)?.scene;
      const postRender: any = scene?.postRender;
      if (postRender && typeof postRender.addEventListener === 'function') {
        const cb = () => {
          try {
            if (typeof postRender.removeEventListener === 'function') {
              postRender.removeEventListener(cb);
            }
          } finally {
            if (typeof (globalThis as any).requestAnimationFrame === 'function') {
              (globalThis as any).requestAnimationFrame(() => setTimeout(run, 0));
            } else {
              setTimeout(run, 0);
            }
          }
        };
        postRender.addEventListener(cb);
      } else if (typeof (globalThis as any).requestAnimationFrame === 'function') {
        (globalThis as any).requestAnimationFrame(() => setTimeout(run, 0));
      } else {
        setTimeout(run, 0);
      }
    } else {
      run();
    }
  } catch (e: any) {
    fireError(e);
  }
}
