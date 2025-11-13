import * as Cesium from 'cesium';

/**
 * Entity Clustering utility functions
 * Supports clustering entities for performance
 */

export interface ClusteringConfig {
  enabled?: boolean;
  pixelRange?: number;
  minimumClusterSize?: number;
  clusterBillboards?: boolean;
  clusterLabels?: boolean;
  clusterPoints?: boolean;
}

/**
 * Entity Clustering utility class
 */
export class CesiumClusteringUtils {
  /**
   * Enable entity clustering for a data source
   */
  static enableClustering(
    dataSource: Cesium.DataSource,
    config: ClusteringConfig = {}
  ): void {
    const {
      enabled = true,
      pixelRange = 15,
      minimumClusterSize = 2,
      clusterBillboards = true,
      clusterLabels = true,
      clusterPoints = true,
    } = config;

    dataSource.clustering.enabled = enabled;
    dataSource.clustering.pixelRange = pixelRange;
    dataSource.clustering.minimumClusterSize = minimumClusterSize;

    // Configure what to cluster
    if (dataSource.clustering) {
      // Note: Cesium's clustering properties may vary by version
      // This is a generic approach
      (dataSource.clustering as any).clusterBillboards = clusterBillboards;
      (dataSource.clustering as any).clusterLabels = clusterLabels;
      (dataSource.clustering as any).clusterPoints = clusterPoints;
    }
  }

  /**
   * Disable entity clustering
   */
  static disableClustering(dataSource: Cesium.DataSource): void {
    if (dataSource.clustering) {
      dataSource.clustering.enabled = false;
    }
  }

  /**
   * Update clustering configuration
   */
  static updateClustering(
    dataSource: Cesium.DataSource,
    config: Partial<ClusteringConfig>
  ): void {
    if (!dataSource.clustering) {
      return;
    }

    if (config.enabled !== undefined) {
      dataSource.clustering.enabled = config.enabled;
    }

    if (config.pixelRange !== undefined) {
      dataSource.clustering.pixelRange = config.pixelRange;
    }

    if (config.minimumClusterSize !== undefined) {
      dataSource.clustering.minimumClusterSize = config.minimumClusterSize;
    }
  }

  /**
   * Get cluster count
   */
  static getClusterCount(dataSource: Cesium.DataSource): number {
    if (!dataSource.clustering || !dataSource.clustering.enabled) {
      return 0;
    }

    // Count clusters by checking entities
    let clusterCount = 0;
    dataSource.entities.values.forEach((entity) => {
      if ((entity as any).isCluster) {
        clusterCount++;
      }
    });

    return clusterCount;
  }

  /**
   * Get entities in a cluster
   */
  static getClusterEntities(clusterEntity: Cesium.Entity): Cesium.Entity[] {
    if (!(clusterEntity as any).isCluster) {
      return [];
    }

    // Get clustered entities from cluster properties
    const clusterIds = (clusterEntity as any).clusterIds || [];
    return clusterIds.map((id: string) => {
      return (clusterEntity as any).sourceDataSource?.entities.getById(id);
    }).filter((entity: Cesium.Entity | undefined) => entity !== undefined);
  }
}

