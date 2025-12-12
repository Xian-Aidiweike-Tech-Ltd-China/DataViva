/**
 * Mock API Server
 * Simple Express server to serve mock data for dashboard development
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// Enable CORS for all routes
app.use(cors());

// Parse JSON bodies
app.use(express.json());

// Serve static JSON files from the mock-api directory
const mockApiDir = path.join(__dirname);

// Helper function to read and return JSON file
const serveJsonFile = (filename) => {
  return (req, res) => {
    const filePath = path.join(mockApiDir, filename);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: `File ${filename} not found` });
    }
    
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      // Add a small random variation to simulate real-time data
      if (filename === 'runway-status.json') {
        // Add slight random variation to status numbers
        data.online = Math.max(0, data.online + Math.floor(Math.random() * 3) - 1);
        data.offline = Math.max(0, data.offline + Math.floor(Math.random() * 3) - 1);
        data.fault = Math.max(0, data.fault + Math.floor(Math.random() * 3) - 1);
      } else if (filename === 'runway-usage.json') {
        // Add slight random variation to flight counts
        data.flightCount = data.flightCount.map(count => 
          Math.max(0, count + Math.floor(Math.random() * 5) - 2)
        );
      }
      
      res.json(data);
    } catch (error) {
      console.error(`Error reading ${filename}:`, error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
};

// API Routes
app.get('/api/runway-usage', serveJsonFile('runway-usage.json'));
app.get('/api/runway-status', serveJsonFile('runway-status.json'));
app.get('/api/maintenance-data', serveJsonFile('maintenance-data.json'));
// Global background ECharts demo data (scatter + lines)
app.get('/api/echarts-background', serveJsonFile('echarts-background.json'));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`Mock API server running on http://localhost:${PORT}`);
  console.log(`Available endpoints:`);
  console.log(`  GET /api/runway-usage`);
  console.log(`  GET /api/runway-status`);
  console.log(`  GET /api/maintenance-data`);
console.log(`  GET /api/echarts-background`);
  console.log(`  GET /health`);
});


