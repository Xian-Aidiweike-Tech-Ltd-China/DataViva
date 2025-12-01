import { createApp, h, reactive } from 'vue';
import type { App, UnwrapNestedRefs } from 'vue';
import { BasePresentationPlugin } from '../../../presentation/BasePresentationPlugin';
import { PLUGIN_METADATA } from './metadata';
import CesiumMap from './components/CesiumMap.vue';

type GisReactiveState = {
  config: Record<string, any>;
  dataBinding?: Record<string, any> | null;
};

/**
 * Visualization GIS Plugin
 *
 * Wraps the Cesium map Vue component inside the presentation plugin lifecycle so
 * it participates in the platform's three-layer architecture without leaking UI
 * logic into the core layer.
 */
export default class VisualizationGisPlugin extends BasePresentationPlugin {
  /** Plugin metadata consumed by the registry */
  readonly metadata = PLUGIN_METADATA;

  /** Mounted Vue application instance */
  private vueApp: App<Element> | null = null;

  /** Last rendered container */
  private container: HTMLElement | null = null;

  /** Reactive bridge shared with the Vue tree */
  private reactiveState: UnwrapNestedRefs<GisReactiveState> | null = null;

  /** Cached Cesium viewer reference for resize handling */
  private viewerInstance: any = null;

  async initialize(config?: any): Promise<void> {
    const mergedConfig = this.mergeConfig(config);
    this.setConfig(mergedConfig);
  }

  protected getPluginDefaults(): any {
    return {
      options: {
        camera: {
          position: {
            lng: 108.94234,
            lat: 34.26101,
            height: 1500
          },
          heading: 45,
          pitch: -30,
          range: 1000
        },
        entities: []
      },
      dataBinding: null
    };
  }

  async render(container: HTMLElement, data: any, config?: any): Promise<void> {
    if (!(container instanceof HTMLElement)) {
      throw new Error('Container element is required for Visualization GIS plugin render.');
    }

    this.container = container;
    this.setupContainer(container);
    container.innerHTML = '';

    const mergedConfig = this.mergeConfig(config);
    this.setConfig(mergedConfig);

    const extractedData = data ? this.extractData(data) : undefined;
    if (extractedData !== undefined) {
      this.setData(extractedData);
    }

    this.mountVueApp(container, mergedConfig);
  }

  async update(data: any, config?: any): Promise<void> {
    if (!this.container || !this.reactiveState) {
      console.warn(`[${this.metadata.id}] update() called before render. Ignoring.`);
      return;
    }

    if (!this.shouldPreserveConfig(config)) {
      const mergedConfig = this.mergeConfig(config);
      this.setConfig(mergedConfig);
      this.reactiveState.config = mergedConfig;
      this.reactiveState.dataBinding = mergedConfig?.dataBinding ?? null;
    }

    if (data !== undefined) {
      const extractedData = this.extractData(data);
      this.setData(extractedData);
      this.broadcastToPlugins('gis:data-updated', {
        pluginId: this.metadata.id,
        data: extractedData
      });
    }
  }

  resize(): void {
    if (this.viewerInstance?.resize) {
      try {
        this.viewerInstance.resize();
      } catch (error) {
        console.warn(`[${this.metadata.id}] Failed to resize viewer`, error);
      }
    }
  }

  setTheme(theme: string | object): void {
    this.theme = theme;

    if (this.reactiveState) {
      const mergedConfig = this.mergeConfig(this.reactiveState.config);
      this.setConfig(mergedConfig);
      this.reactiveState.config = mergedConfig;
    }
  }

  async destroy(): Promise<void> {
    this.destroyVueApp();
    this.containerManager.destroy();
    this.viewerInstance = null;
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.container = null;
  }

  private mountVueApp(container: HTMLElement, config: Record<string, any>): void {
    this.destroyVueApp();

    const reactiveState = reactive<GisReactiveState>({
      config,
      dataBinding: config?.dataBinding ?? null
    });

    this.reactiveState = reactiveState;

    const plugin = this;
    this.vueApp = createApp({
      name: 'VisualizationGisPluginRoot',
      setup() {
        return () =>
          h(CesiumMap, {
            config: reactiveState.config,
            dataBinding: reactiveState.dataBinding || undefined,
            onMapReady: (viewer: any) => plugin.handleMapReady(viewer),
            onMapError: (error: Error) => plugin.handleMapError(error),
            onEntitySelected: (entity: any) => plugin.handleEntitySelected(entity),
            onMapClick: (payload: any) => plugin.handleMapClick(payload)
          });
      }
    });

    this.vueApp.mount(container);
  }

  private destroyVueApp(): void {
    if (this.vueApp) {
      this.vueApp.unmount();
      this.vueApp = null;
    }
    this.reactiveState = null;
  }

  private handleMapReady(viewer: any): void {
    this.viewerInstance = viewer;
    this.broadcastToPlugins('gis:map-ready', {
      pluginId: this.metadata.id
    });
  }

  private handleMapError(error: Error): void {
    this.handleError(error);
  }

  private handleEntitySelected(entity: any): void {
    this.broadcastToPlugins('gis:entity-selected', {
      pluginId: this.metadata.id,
      entity
    });
  }

  private handleMapClick(payload: any): void {
    this.handleInteraction('click', 'visualization-gis-map', payload);
    this.broadcastToPlugins('gis:map-click', {
      pluginId: this.metadata.id,
      payload
    });
  }
}

