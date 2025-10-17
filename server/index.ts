import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
// Import with .ts extension - tsx will handle it correctly
import tableRouter from './api/table.ts';
import type { Request, Response, NextFunction } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create Express app
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/table', tableRouter);

// In development, only handle API requests
if (process.env.NODE_ENV !== 'development') {
  // In production, serve static files from dist
  const clientBuildPath = path.join(__dirname, '../../dist');
  app.use(express.static(clientBuildPath));
  
  // Handle SPA routing
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
}

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Server Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`API Server is running on http://localhost:${PORT}`);
  if (process.env.NODE_ENV === 'development') {
    console.log(`Vite dev server should be running on http://localhost:3000`);
  }
});

export default app;
