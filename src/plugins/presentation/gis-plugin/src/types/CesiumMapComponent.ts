import type * as Cesium from 'cesium';
import type {
  AtmosphereConfig,
  ClippingPlaneConfig,
  ClockConfig,
  CoordinateAxesConfig,
  DataSourceConfig,
  EntityClampingConfig,
  FogConfig,
  HTMLOverlayConfig,
  I3SConfig,
  ImageryAdjustmentConfig,
  LightingConfig,
  MaskingConfig,
  ParticleSystemConfig,
  PostProcessingConfig,
  SceneTransitionConfig,
  Tileset3DConfig,
  ViewportConfig,
} from '../utils';

export interface CesiumMapProps {
  config: {
    options?: {
      accessToken?: string;
      terrainProvider?: any;
      imageryProvider?: any;
      scene3DOnly?: boolean;
      baseLayerPicker?: boolean;
      geocoder?: boolean;
      homeButton?: boolean;
      sceneModePicker?: boolean;
      selectionIndicator?: boolean;
      timeline?: boolean;
      navigationHelpButton?: boolean;
      animation?: boolean;
      shouldAnimate?: boolean;
      fullscreenButton?: boolean;
      baseLayer?: 'bing' | 'mapbox' | 'openstreetmap' | 'arcgis' | 'custom';
      camera?: {
        position?: {
          lng: number;
          lat: number;
          height: number;
        };
        heading?: number;
        pitch?: number;
        roll?: number;
        range?: number;
      };
      entities?: any[];
      terrain?: {
        provider?: string;
        url?: string;
        token?: string;
        requestVertexNormals?: boolean;
        requestWaterMask?: boolean;
      };
      masking?: MaskingConfig;
      tilesets?: (Tileset3DConfig & { id?: string })[];
      dataSources?: (DataSourceConfig & { id?: string })[];
      postProcessing?: PostProcessingConfig[];
      clock?: ClockConfig;
      lighting?: LightingConfig;
      fog?: FogConfig;
      atmosphere?: AtmosphereConfig;
      shadows?: boolean;
      i3sProviders?: (I3SConfig & { id?: string })[];
      particleSystems?: (ParticleSystemConfig & { id?: string })[];
      inspector?: any;
      htmlOverlays?: (HTMLOverlayConfig & { id?: string })[];
      customGeocoder?: {
        type: 'nominatim' | 'mapbox' | 'google' | 'pelias' | 'custom';
        url?: string;
        apiKey?: string;
        placeholder?: string;
      };
      entityClamping?: EntityClampingConfig;
      terrainClippingPlanes?: ClippingPlaneConfig[];
      sceneTransition?: SceneTransitionConfig;
      viewports?: (ViewportConfig & { id?: string })[];
      customPrimitives?: any[];
      clustering?: any;
      imageryAdjustments?: Array<{
        layerId?: string;
        adjustment: ImageryAdjustmentConfig;
      }>;
      showCoordinateAxes?: boolean;
      coordinateAxes?: CoordinateAxesConfig;
      initialView?: {
        longitude: number;
        latitude: number;
        height: number;
        heading?: number;
        pitch?: number;
        range?: number;
      };
      showInitialViewMarker?: boolean;
      showLookAtMarker?: boolean;
      coordinateSystem?: any;
      trackedEntityId?: string;
      modelLoader?: any;
    };
  };
  dataBinding?: {
    sourceId: string;
    entityMapping?: Record<string, string>;
    onUpdate?: (viewer: any, data: any) => void;
  };
  // Event handlers - Vue 3 h() function expects these to match (...args: any[]) => any signature
  onMapReady?: (...args: any[]) => any;
  onEntitySelected?: (...args: any[]) => any;
  onMapClick?: (...args: any[]) => any;
  onMapError?: (...args: any[]) => any;
}

export type CesiumMapEmits = {
  (e: 'map-ready', viewer: Cesium.Viewer | null): void;
  (e: 'entity-selected', entity: Cesium.Entity): void;
  (e: 'map-click', payload: { lng: number; lat: number; position: Cesium.Cartesian3 }): void;
  (e: 'map-error', error: unknown): void;
  (e: 'entity-hover', payload: { entity: Cesium.Entity; position: Cesium.Cartesian2 }): void;
  (e: 'entity-mousemove', payload: { entity: Cesium.Entity; position: Cesium.Cartesian2 }): void;
  (e: 'entity-rightclick', payload: { entity: Cesium.Entity; position: Cesium.Cartesian2; button: number }): void;
  (e: 'entity-doubleclick', payload: { entity: Cesium.Entity; position: Cesium.Cartesian2 }): void;
  (e: 'entity-mouseenter', payload: { entity: Cesium.Entity; position: Cesium.Cartesian2 }): void;
  (e: 'entity-mouseleave', payload: { entity: Cesium.Entity; position: Cesium.Cartesian2 }): void;
  (e: 'entity-wheel', payload: { entity: Cesium.Entity; position: Cesium.Cartesian2; delta: number }): void;
};
