import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { Request, Response, NextFunction } from 'express';
// Using a more direct path that should work with the project structure
interface DataSourceConfig {
  type: string;
  options: Record<string, any>;
}

interface DataTransformation {
  type: string;
  options: Record<string, any>;
}

interface UnifiedDataResponse<T = any> {
  data: T[];
  metadata: {
    source: string;
    timestamp: number;
    count: number;
    page?: number;
    pageSize?: number;
    totalPages?: number;
    totalItems?: number;
  };
}

const router = express.Router();

// In-memory data store for demo purposes
// In a real app, this would be a database
const dataStore: Record<string, any[]> = {
  'sample-data': Array.from({ length: 1000 }, (_, i) => ({
    id: i + 1,
    name: `Item ${i + 1}`,
    category: ['Electronics', 'Clothing', 'Books', 'Home'][Math.floor(Math.random() * 4)],
    price: Math.floor(Math.random() * 1000) + 10,
    stock: Math.floor(Math.random() * 100),
    lastUpdated: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
  }))
};

// Middleware to parse JSON bodies
router.use(express.json());

// Error handling middleware
router.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('API Error:', err);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: err.message 
  });
});

// Register a new data source
router.post('/sources', (req, res) => {
  const { type, config } = req.body as { 
    type: string; 
    config: DataSourceConfig 
  };
  
  // In a real app, validate and store the data source configuration
  const sourceId = `source-${uuidv4()}`;
  
  res.status(201).json({
    id: sourceId,
    type,
    config,
    createdAt: new Date().toISOString()
  });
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
