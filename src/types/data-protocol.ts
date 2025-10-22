/**
 * Unified Data Protocol
 * 
 * This defines the standard data format that all plugins must use
 * to ensure interoperability and consistent data handling across the platform.
 */

export interface UnifiedDataPoint {
  id: string;
  timestamp: number;
  value: number | string | object;
  metadata?: {
    source: string;
    quality: 'good' | 'warning' | 'error';
    tags?: string[];
    confidence?: number; // 0-1 confidence score
  };
}

export interface UnifiedDataSet {
  id: string;
  name: string;
  type: 'time-series' | 'categorical' | 'geospatial' | 'tabular' | 'mixed';
  data: UnifiedDataPoint[];
  schema: {
    fields: Array<{
      name: string;
      type: 'number' | 'string' | 'boolean' | 'date' | 'object' | 'array';
      required: boolean;
      description?: string;
      constraints?: {
        min?: number;
        max?: number;
        pattern?: string;
        enum?: any[];
      };
    }>;
  };
  metadata: {
    source: string;
    lastUpdated: number;
    version: string;
    description?: string;
    tags?: string[];
  };
}

export interface DataTransformation {
  id: string;
  name: string;
  description: string;
  inputType: string;
  outputType: string;
  transform: (data: any) => UnifiedDataSet;
  validate?: (data: any) => boolean;
}

export interface DataQualityMetrics {
  completeness: number; // 0-1
  accuracy: number; // 0-1
  consistency: number; // 0-1
  timeliness: number; // 0-1
  validity: number; // 0-1
  overall: number; // 0-1
}

export interface DataValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  metrics: DataQualityMetrics;
}

// Additional types needed for plugins
export interface UnifiedDataResponse {
  data: any;
  metadata: {
    source: string;
    timestamp: number;
    cached?: boolean;
    headers?: Record<string, string>;
    status?: number;
    url?: string;
    query?: any;
  };
  errors?: string[];
}

export interface DataSchema {
  fields: FieldSchema[];
  metadata: {
    source: string;
    inferred: boolean;
    sampleSize?: number;
    timestamp: number;
  };
}

export interface FieldSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
  nullable: boolean;
  description?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors?: string[];
  warnings?: string[];
}
