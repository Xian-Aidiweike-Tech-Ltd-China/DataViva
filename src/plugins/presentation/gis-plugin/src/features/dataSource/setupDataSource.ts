export async function setupDataSource(options: {
  pluginId: string;
  config: any;
  getViewer: () => any;

  dataSourceCallbackCleanup: (() => void) | undefined;
  setDataSourceCallbackCleanup: (fn: (() => void) | undefined) => void;

  subscribedDataSourceConfigs: Map<string, any>;

  boundEntities: any[];

  setDataSourceConfig: (config: any) => void;

  setStoredEntities: (entities: any[]) => void;

  applyBindings: (entityBase: any, bindings: Record<string, any>, data: any) => any;
  runTransformsPipeline: (input: any, transforms: any[]) => any;
  applyMapToEntity: (entityBase: any, mapToEntity: Record<string, any>, pipelineResult: any) => any;

  addEntities: (entities: any[]) => Promise<void>;
  transformUnifiedDataToEntities: (unifiedData: any, config: any) => any[];

  handleRawDataUpdate: (rawPayload: any) => Promise<boolean>;
}): Promise<void> {
  const {
    pluginId,
    config,
    getViewer,
    dataSourceCallbackCleanup,
    setDataSourceCallbackCleanup,
    subscribedDataSourceConfigs,
    boundEntities,
    setDataSourceConfig,
    setStoredEntities,
    applyBindings,
    runTransformsPipeline,
    applyMapToEntity,
    addEntities,
    transformUnifiedDataToEntities,
    handleRawDataUpdate
  } = options;

  if (dataSourceCallbackCleanup) {
    dataSourceCallbackCleanup();
    setDataSourceCallbackCleanup(undefined);
  }

  subscribedDataSourceConfigs.clear();
  boundEntities.length = 0;

  const dataSourceRefs: any[] = [];
  if (config.dataSource) dataSourceRefs.push(config.dataSource);

  const entitiesFromConfig: any[] = Array.isArray(config.entities) ? config.entities : [];
  for (const e of entitiesFromConfig) {
    if (e && typeof e === 'object' && ((e as any).bindings || (Array.isArray((e as any).transforms) && (e as any).mapToEntity))) {
      const ds = (e as any).dataSource || config.dataSource;
      if (ds) dataSourceRefs.push(ds);
    }
  }

  if (dataSourceRefs.length === 0) {
    setDataSourceConfig(null);
    return;
  }

  try {
    const { dataSourceManager } = await import('@/core/data-sources/DataSourceManager');

    const dashboardStore = await import('@/stores/dashboard');
    const dashboard = dashboardStore.useDashboardStore().currentDashboard;
    const dashboardDataSources = dashboard && (dashboard as any).dataSources ? (dashboard as any).dataSources : undefined;

    const resolveDataSourceConfig = (ref: any): any | null => {
      if (!ref) return null;
      if (typeof ref === 'string') {
        if (!dashboardDataSources) return null;
        return dashboardDataSources[ref] || null;
      }
      if (typeof ref === 'object') return ref;
      return null;
    };

    for (const ref of dataSourceRefs) {
      const dsConfig = resolveDataSourceConfig(ref);
      if (!dsConfig || !dsConfig.id) continue;
      if (!subscribedDataSourceConfigs.has(dsConfig.id)) {
        subscribedDataSourceConfigs.set(dsConfig.id, dsConfig);
      }
    }

    const primaryRef = config.dataSource;
    const primaryConfig = resolveDataSourceConfig(primaryRef);
    setDataSourceConfig(primaryConfig);

    for (const e of entitiesFromConfig) {
      if (!e || typeof e !== 'object' || !(e as any).id) continue;
      const hasBindings = Boolean((e as any).bindings);
      const hasTransforms = Array.isArray((e as any).transforms) && Boolean((e as any).mapToEntity);
      if (!hasBindings && !hasTransforms) continue;

      const ds = (e as any).dataSource || (primaryConfig && primaryConfig.id) || (typeof primaryRef === 'string' ? primaryRef : undefined);
      if (!ds || typeof ds !== 'string') continue;

      const baseConfig = { ...e };
      delete (baseConfig as any).dataSource;

      if (hasTransforms) {
        delete (baseConfig as any).transforms;
        delete (baseConfig as any).mapToEntity;
        boundEntities.push({
          id: (e as any).id,
          baseConfig,
          dataSourceId: ds,
          mode: 'transforms',
          transforms: (e as any).transforms,
          mapToEntity: (e as any).mapToEntity,
        });
      } else if (hasBindings) {
        delete (baseConfig as any).bindings;
        boundEntities.push({ id: (e as any).id, baseConfig, dataSourceId: ds, mode: 'bindings', bindings: (e as any).bindings });
      }
    }

    const { eventBus } = await import('@/core/event-bus');
    const { DataTransformer } = await import('@/core/data/transformer');

    const handleDataUpdateEvent = async (event: any) => {
      const sourceId = event?.pluginId;
      if (!sourceId || !subscribedDataSourceConfigs.has(sourceId)) return;

      const rawPayload =
        event?.data &&
        typeof event.data === 'object' &&
        Array.isArray((event.data as any).data) &&
        (event.data as any).data.length > 0
          ? (event.data as any).data[0]?.value
          : event?.data;

      console.log(`[${pluginId}] 📥 Received data update event from data source ${sourceId}`);

      const boundForSource = boundEntities.filter(b => b.dataSourceId === sourceId);
      if (boundForSource.length > 0) {
        for (const bound of boundForSource) {
          try {
            if (bound.mode === 'bindings') {
              const updatedConfig = applyBindings(bound.baseConfig, bound.bindings, rawPayload);
              await addEntities([updatedConfig]);
            } else {
              const pipelineResult = runTransformsPipeline(rawPayload, bound.transforms);
              const updatedConfig = applyMapToEntity(bound.baseConfig, bound.mapToEntity, pipelineResult);
              await addEntities([updatedConfig]);
            }
          } catch (error) {
            console.error(`[${pluginId}] Failed to apply bindings for entity ${bound.id}:`, error);
          }
        }
        return;
      }

      const dataSourceConfig = subscribedDataSourceConfigs.get(sourceId);
      if (!dataSourceConfig) return;

      if ((config as any)?.allowDirectDataDrivenPolygon === true) {
        try {
          const updated = await handleRawDataUpdate(rawPayload);
          if (updated) {
            return;
          }
        } catch (error) {
          console.error(`[${pluginId}] Failed to apply runway polygon update from raw data:`, error);
        }
      }

      let unifiedData: any;
      if (event.data && typeof event.data === 'object' && 'data' in event.data && Array.isArray(event.data.data)) {
        unifiedData = event.data;
      } else {
        try {
          unifiedData = DataTransformer.toUnifiedFormat(event.data, dataSourceConfig.type, {
            dataId: dataSourceConfig.id,
            dataName: dataSourceConfig.id,
            source: dataSourceConfig.endpoint || 'unknown',
            version: '1.0.0'
          });
        } catch (error) {
          console.error(`[${pluginId}] Failed to transform event data:`, error);
          return;
        }
      }

      const entities = transformUnifiedDataToEntities(unifiedData, config);
      const viewer = getViewer();
      if (entities && entities.length > 0 && viewer) {
        await addEntities(entities);
      } else if (entities && entities.length > 0) {
        setStoredEntities(entities);
      }
    };

    eventBus.onTyped('data:updated', handleDataUpdateEvent);

    setDataSourceCallbackCleanup(() => {
      eventBus.offTyped('data:updated', handleDataUpdateEvent);
    });

    const ids = Array.from(subscribedDataSourceConfigs.keys());
    console.log(`[${pluginId}] 📡 Triggering initial data fetch for data sources`, ids);

    setTimeout(async () => {
      try {
        for (const dsConfig of subscribedDataSourceConfigs.values()) {
          await dataSourceManager.fetchData(dsConfig);
        }
      } catch (error) {
        console.error(`[${pluginId}] Failed to trigger initial fetch:`, error);
      }
    }, 0);
  } catch (error) {
    console.error(`[${pluginId}] Failed to set up data source:`, error);
    setDataSourceConfig(null);
  }
}
