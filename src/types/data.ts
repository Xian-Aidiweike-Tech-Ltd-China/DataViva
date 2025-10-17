export interface DataSourceConfig {
  id: string;
  name: string;
  type: 'static' | 'http' | 'websocket' | 'database';
  config: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DataTransformationConfig {
  id: string;
  name: string;
  type: string;
  config: Record<string, any>;
  sourceId: string;
  createdAt: string;
  updatedAt: string;
} 

export interface DataPoint {
  [key: string]: any;
  timestamp?: number | string;
}

export interface DataResponse<T = DataPoint> {
  data: T[];
  metadata: {
    count: number;
    total?: number;
    page?: number;
    pageSize?: number;
    hasMore?: boolean;
  };
}

export interface DataQuery {
  filters?: Record<string, any>;
  sort?: Array<{ field: string; direction: 'asc' | 'desc' }>;
  pagination?: {
    page: number;
    pageSize: number;
  };
  fields?: string[];
}

export interface DataSourcePlugin {
  id: string;
  name: string;
  description?: string;
  version: string;
  author?: string;
  configSchema?: Record<string, any>;
  testConnection?: (config: any) => Promise<boolean>;
  executeQuery?: (query: DataQuery, config: any) => Promise<DataResponse>;
}
