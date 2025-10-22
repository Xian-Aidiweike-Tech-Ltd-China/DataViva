/**
 * Simple Test Server
 * 
 * This is a minimal Express server to test basic functionality.
 */

import express from 'express';

const app = express();
const PORT = 3002;

// Basic middleware
app.use(express.json());

// Health endpoint
app.get('/api/health', (req, res) => {
  console.log('🏥 Health check requested');
  res.json({
    status: 'healthy',
    timestamp: Date.now(),
    uptime: process.uptime()
  });
});

// Metrics endpoint
app.get('/api/metrics', (req, res) => {
  console.log('📊 Metrics requested');
  res.json({
    requests: { total: 0, successful: 0, failed: 0 },
    uptime: process.uptime(),
    timestamp: Date.now()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Simple test server running on port ${PORT}`);
  console.log(`📊 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`📈 Metrics: http://localhost:${PORT}/api/metrics`);
});
