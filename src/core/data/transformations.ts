/**
 * Built-in Data Transformations
 * 
 * This module provides common data transformations that can be used
 * to convert various data sources into the unified format.
 */

import { DataTransformation, UnifiedDataSet, UnifiedDataPoint } from '@/types/data-protocol';

// CSV Data Transformation
export const csvTransformation: DataTransformation = {
  id: 'csv',
  name: 'CSV Data Transformation',
  description: 'Transforms CSV data into unified format',
  inputType: 'csv',
  outputType: 'unified',
  transform: (csvData: string): UnifiedDataSet => {
    const lines = csvData.trim().split('\n');
    if (lines.length === 0) {
      throw new Error('Empty CSV data');
    }
    
    const headers = lines[0].split(',').map(h => h.trim());
    const dataPoints: UnifiedDataPoint[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const rowData: Record<string, any> = {};
      
      headers.forEach((header, index) => {
        let value = values[index] || '';
        
        // Try to parse as number
        if (!isNaN(Number(value)) && value !== '') {
          // Keep as string for now, can be converted later if needed
          // value = Number(value);
        }
        // Try to parse as boolean
        else if (value.toLowerCase() === 'true' || value.toLowerCase() === 'false') {
          // Keep as string for now, can be converted later if needed
          // value = value.toLowerCase() === 'true';
        }
        // Try to parse as date
        else if (!isNaN(Date.parse(value))) {
          // Keep as string for now, can be converted later if needed
          // value = new Date(value);
        }
        
        rowData[header] = value;
      });
      
      dataPoints.push({
        id: `csv-row-${i}`,
        timestamp: Date.now(),
        value: rowData,
        metadata: {
          source: 'csv',
          quality: 'good',
          tags: ['csv-import']
        }
      });
    }
    
    return {
      id: `csv-${Date.now()}`,
      name: 'CSV Data',
      type: 'tabular',
      data: dataPoints,
      schema: {
        fields: headers.map(header => ({
          name: header,
          type: 'string' as const,
          required: true
        }))
      },
      metadata: {
        source: 'csv',
        lastUpdated: Date.now(),
        version: '1.0.0',
        description: 'Data imported from CSV',
        tags: ['csv-import']
      }
    };
  },
  validate: (data: string): boolean => {
    return typeof data === 'string' && data.includes(',');
  }
};

// JSON Data Transformation
export const jsonTransformation: DataTransformation = {
  id: 'json',
  name: 'JSON Data Transformation',
  description: 'Transforms JSON data into unified format',
  inputType: 'json',
  outputType: 'unified',
  transform: (jsonData: any): UnifiedDataSet => {
    let parsedData: any;
    
    if (typeof jsonData === 'string') {
      try {
        parsedData = JSON.parse(jsonData);
      } catch (error) {
        throw new Error('Invalid JSON data');
      }
    } else {
      parsedData = jsonData;
    }
    
    const dataPoints: UnifiedDataPoint[] = [];
    
    if (Array.isArray(parsedData)) {
      parsedData.forEach((item, index) => {
        dataPoints.push({
          id: `json-item-${index}`,
          timestamp: Date.now(),
          value: item,
          metadata: {
            source: 'json',
            quality: 'good',
            tags: ['json-import']
          }
        });
      });
    } else {
      dataPoints.push({
        id: 'json-object',
        timestamp: Date.now(),
        value: parsedData,
        metadata: {
          source: 'json',
          quality: 'good',
          tags: ['json-import']
        }
      });
    }
    
    return {
      id: `json-${Date.now()}`,
      name: 'JSON Data',
      type: Array.isArray(parsedData) ? 'tabular' : 'mixed',
      data: dataPoints,
      schema: {
        fields: Array.isArray(parsedData) && parsedData.length > 0
          ? Object.keys(parsedData[0]).map(key => ({
              name: key,
              type: 'string' as const,
              required: true
            }))
          : [{
              name: 'value',
              type: 'object' as const,
              required: true
            }]
      },
      metadata: {
        source: 'json',
        lastUpdated: Date.now(),
        version: '1.0.0',
        description: 'Data imported from JSON',
        tags: ['json-import']
      }
    };
  },
  validate: (data: any): boolean => {
    if (typeof data === 'string') {
      try {
        JSON.parse(data);
        return true;
      } catch {
        return false;
      }
    }
    return typeof data === 'object' && data !== null;
  }
};

// Time Series Data Transformation
export const timeSeriesTransformation: DataTransformation = {
  id: 'timeseries',
  name: 'Time Series Data Transformation',
  description: 'Transforms time series data into unified format',
  inputType: 'timeseries',
  outputType: 'unified',
  transform: (timeSeriesData: Array<{timestamp: number | string | Date, value: number}>): UnifiedDataSet => {
    const dataPoints: UnifiedDataPoint[] = timeSeriesData.map((item, index) => {
      let timestamp: number;
      
      if (typeof item.timestamp === 'number') {
        timestamp = item.timestamp;
      } else if (typeof item.timestamp === 'string') {
        timestamp = new Date(item.timestamp).getTime();
      } else if (item.timestamp instanceof Date) {
        timestamp = item.timestamp.getTime();
      } else {
        timestamp = Date.now();
      }
      
      return {
        id: `ts-${index}`,
        timestamp,
        value: item.value,
        metadata: {
          source: 'timeseries',
          quality: 'good',
          tags: ['time-series']
        }
      };
    });
    
    return {
      id: `timeseries-${Date.now()}`,
      name: 'Time Series Data',
      type: 'time-series',
      data: dataPoints,
      schema: {
        fields: [
          {
            name: 'timestamp',
            type: 'number' as const,
            required: true
          },
          {
            name: 'value',
            type: 'number' as const,
            required: true
          }
        ]
      },
      metadata: {
        source: 'timeseries',
        lastUpdated: Date.now(),
        version: '1.0.0',
        description: 'Time series data',
        tags: ['time-series']
      }
    };
  },
  validate: (data: any): boolean => {
    return Array.isArray(data) && data.every(item => 
      typeof item === 'object' && 
      item !== null && 
      ('timestamp' in item) && 
      ('value' in item) &&
      typeof item.value === 'number'
    );
  }
};

// Geospatial Data Transformation
export const geospatialTransformation: DataTransformation = {
  id: 'geospatial',
  name: 'Geospatial Data Transformation',
  description: 'Transforms geospatial data into unified format',
  inputType: 'geospatial',
  outputType: 'unified',
  transform: (geoData: Array<{latitude: number, longitude: number, [key: string]: any}>): UnifiedDataSet => {
    const dataPoints: UnifiedDataPoint[] = geoData.map((item, index) => ({
      id: `geo-${index}`,
      timestamp: Date.now(),
      value: {
        ...item,
        coordinates: [item.longitude, item.latitude]
      },
      metadata: {
        source: 'geospatial',
        quality: 'good',
        tags: ['geospatial']
      }
    }));
    
    return {
      id: `geospatial-${Date.now()}`,
      name: 'Geospatial Data',
      type: 'geospatial',
      data: dataPoints,
      schema: {
        fields: [
          {
            name: 'latitude',
            type: 'number' as const,
            required: true
          },
          {
            name: 'longitude',
            type: 'number' as const,
            required: true
          },
          {
            name: 'coordinates',
            type: 'array' as const,
            required: true
          }
        ]
      },
      metadata: {
        source: 'geospatial',
        lastUpdated: Date.now(),
        version: '1.0.0',
        description: 'Geospatial data',
        tags: ['geospatial']
      }
    };
  },
  validate: (data: any): boolean => {
    return Array.isArray(data) && data.every(item => 
      typeof item === 'object' && 
      item !== null && 
      typeof item.latitude === 'number' && 
      typeof item.longitude === 'number'
    );
  }
};

// Register all built-in transformations
export function registerBuiltInTransformations(): void {
  // Import DataTransformer dynamically to avoid circular dependencies
  import('./transformer').then(({ DataTransformer }) => {
  
    DataTransformer.registerTransformation(csvTransformation);
    DataTransformer.registerTransformation(jsonTransformation);
    DataTransformer.registerTransformation(timeSeriesTransformation);
    DataTransformer.registerTransformation(geospatialTransformation);
  }).catch((error) => {
    console.error('Failed to register built-in transformations:', error);
  });
}
