import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

// Types
interface DataItem {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: number;
  lastUpdated: string;
  [key: string]: any; // For any additional properties
}

type DataSourceType = 'memory' | 'database' | 'api' | 'file';

interface DataSourceConfig {
  type: DataSourceType;
  options: {
    connectionString?: string;
    tableName?: string;
    apiEndpoint?: string;
    filePath?: string;
    [key: string]: any;
  };
  metadata?: {
    name: string;
    description?: string;
    createdAt: string;
    updatedAt?: string;
  };
}

interface DataTransformation {
  type: 'filter' | 'sort' | 'aggregate' | 'map' | 'select';
  options: Record<string, any>;
}

interface UnifiedDataResponse<T = DataItem> {
  data: T[];
  metadata: {
    source: string;
    timestamp: number;
    count: number;
    page: number;
    pageSize: number;
    totalPages: number;
    totalItems: number;
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

// Constants
const MAX_PAGE_SIZE = 1000;
const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_PAGE = 1;

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later'
});

// Type guards
function isDataSourceType(type: string): type is DataSourceType {
  return ['memory', 'database', 'api', 'file'].includes(type);
}

// Initialize Express router with rate limiting
const router = express.Router();
router.use(apiLimiter);

// In-memory data store with type safety
const dataStore: Record<string, DataItem[]> = {
  'sample-data': Array.from({ length: 1000 }, (_, i) => ({
    id: i + 1,
    name: `Item ${i + 1}`,
    category: ['Electronics', 'Clothing', 'Books', 'Home'][Math.floor(Math.random() * 4)],
    price: Math.floor(Math.random() * 1000) + 10,
    stock: Math.floor(Math.random() * 100),
    lastUpdated: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
  }))
};

// Active data sources configuration
const dataSources: Record<string, DataSourceConfig> = {};

// Middleware to parse JSON bodies with size limit
router.use(express.json({ limit: '10mb' }));

// Logging middleware
router.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// Error handling middleware with proper typing
router.use((err: Error, req: Request, res: Response<ErrorResponse>, next: NextFunction) => {
  console.error('API Error:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  const statusCode = 'status' in err ? (err as any).status : 500;
  
  res.status(statusCode).json({
    error: {
      code: (err as any).code || 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected error occurred',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
});

// Validate data source configuration
const validateDataSourceConfig = (config: Partial<DataSourceConfig>): { valid: boolean; error?: string } => {
  if (!config.type || !isDataSourceType(config.type)) {
    return { 
      valid: false, 
      error: `Invalid data source type. Must be one of: memory, database, api, file` 
    };
  }
  
  // Add more specific validation based on data source type
  if (config.type === 'api' && !config.options?.apiEndpoint) {
    return { 
      valid: false, 
      error: 'API endpoint is required for API data source type' 
    };
  }
  
  return { valid: true };
};

// Types for API responses
interface DataSourceResponse extends DataSourceConfig {
  id: string;
}

// Register a new data source
router.post('/sources', (req: Request<{}, {}, DataSourceConfig>, res: Response<DataSourceResponse | ErrorResponse>) => {
  const config = req.body;
  
  // Validate input
  const { valid, error } = validateDataSourceConfig(config);
  if (!valid) {
    return res.status(400).json({
      error: {
        code: 'INVALID_CONFIGURATION',
        message: error || 'Invalid data source configuration'
      }
    });
  }
  
  // Generate a unique ID for the data source
  const sourceId = `source-${uuidv4()}`;
  const now = new Date().toISOString();
  
  // Store the data source configuration
  dataSources[sourceId] = {
    ...config,
    metadata: {
      name: config.metadata?.name || `Data Source ${sourceId}`,
      description: config.metadata?.description || '',
      createdAt: now,
      updatedAt: now
    }
  };
  
  // In a real app, you might want to test the connection here
  
  res.status(201).json({
    id: sourceId,
    ...dataSources[sourceId]
  });
});

// Get data source by ID
router.get('/sources/:sourceId', (req: Request<{ sourceId: string }>, res: Response<DataSourceResponse | ErrorResponse>) => {
  const { sourceId } = req.params;
  const source = dataSources[sourceId];
  
  if (!source) {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Data source with ID '${sourceId}' not found`
      }
    });
  }
  
  res.json({
    id: sourceId,
    ...source
  });
});

// List all data sources
router.get('/sources', (req: Request, res: Response<DataSourceResponse[]>) => {
  const sources = Object.entries(dataSources).map(([id, config]) => ({
    id,
    ...config
  }));
  
  res.json(sources);
});

// Delete a data source
router.delete('/sources/:sourceId', (req: Request<{ sourceId: string }>, res: Response<{ success: true } | ErrorResponse>) => {
  const { sourceId } = req.params;
  
  if (!dataSources[sourceId]) {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Data source with ID '${sourceId}' not found`
      }
    });
  }
  
  delete dataSources[sourceId];
  res.json({ success: true });
});

// Get data from a data source
router.get('/sources/:sourceId/data', (req, res) => {
  const { sourceId } = req.params;
  const { 
    page = 1, 
    pageSize = 10, 
    sortBy, 
    sortOrder = 'asc',
    ...filters 
  } = req.query;
  
  // Get data from the data store
  let data = [...(dataStore[sourceId] || [])];
  const totalItems = data.length;
  
  // Apply filters
  if (Object.keys(filters).length > 0) {
    data = data.filter(item => {
      return Object.entries(filters).every(([key, value]) => {
        if (!value) return true;
        const itemValue = getNestedValue(item, key);
        if (itemValue === undefined) return false;
        return String(itemValue).toLowerCase().includes(String(value).toLowerCase());
      });
    });
  }
  
  // Apply sorting
  if (sortBy) {
    const order = sortOrder === 'desc' ? -1 : 1;
    data.sort((a, b) => {
      const aValue = getNestedValue(a, sortBy as string);
      const bValue = getNestedValue(b, sortBy as string);
      
      if (aValue === bValue) return 0;
      if (aValue == null) return 1;
      if (bValue == null) return -1;
      
      return aValue > bValue ? order : -order;
    });
  }
  
  // Apply pagination
  const pageNum = Number(page);
  const pageSizeNum = Number(pageSize);
  const totalPages = Math.ceil(data.length / pageSizeNum);
  const start = (pageNum - 1) * pageSizeNum;
  const end = start + pageSizeNum;
  const paginatedData = data.slice(start, end);
  
  // Prepare the response
  const response: UnifiedDataResponse = {
    data: paginatedData,
    metadata: {
      source: sourceId,
      timestamp: Date.now(),
      count: data.length,
      page: pageNum,
      pageSize: pageSizeNum,
      totalPages,
      totalItems: totalItems
    }
  };
  
  res.json(response);
});

// Get schema for a data source
router.get('/sources/:sourceId/schema', (req, res) => {
  const { sourceId } = req.params;
  
  // In a real app, this would return the schema of the data source
  // For demo purposes, we'll return a sample schema
  if (!dataStore[sourceId] || dataStore[sourceId].length === 0) {
    return res.status(404).json({ error: 'Data not found' });
  }
  
  const sample = dataStore[sourceId][0];
  const schema: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(sample)) {
    schema[key] = {
      type: inferType(value),
      nullable: value === null || value === undefined
    };
  }
  
  res.json(schema);
});

// Test a data source connection
router.post('/sources/:sourceId/test', (req, res) => {
  // In a real app, this would test the connection to the data source
  // For demo purposes, we'll just return success
  res.json({ success: true });
});

// Helper function to get a nested property from an object
function getNestedValue(obj: any, path: string): any {
  if (!path) return undefined;
  return path.split('.').reduce((result, key) => {
    return result !== null && result !== undefined ? result[key] : undefined;
  }, obj);
}

// Helper function to infer the type of a value
function inferType(value: any): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (value instanceof Date) return 'date';
  if (!isNaN(Date.parse(value))) return 'date';
  return 'string';
}

export default router;
