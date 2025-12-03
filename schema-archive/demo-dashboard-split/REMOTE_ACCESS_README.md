# Demo Dashboard - Remote Access Configuration

## ✅ URLs Updated for Remote Access

All data source endpoints in this dashboard have been configured to use the remote IP address instead of localhost.

## Network Configuration

- **Remote IP Address**: `http://192.168.40.32`
- **Mock API Port**: `3001`
- **Base URL**: `http://http://192.168.40.32:3001`

## Updated Data Sources

All 14 data sources have been updated to use the remote URL:

1. `runway-usage-source` → `http://http://192.168.40.32:3001/api/runway-usage`
2. `runway-status-source` → `http://http://192.168.40.32:3001/api/runway-status`
3. `maintenance-data-source` → `http://http://192.168.40.32:3001/api/maintenance-data`
4. `material-consumption-source` → `http://http://192.168.40.32:3001/api/material-consumption`
5. `material-consumption-source-2` → `http://http://192.168.40.32:3001/api/material-consumption-2`
6. `material-consumption-source-3` → `http://http://192.168.40.32:3001/api/material-consumption-3`
7. `environmental-metrics-source` → `http://http://192.168.40.32:3001/api/environmental-metrics`
8. `alarm-data-source` → `http://http://192.168.40.32:3001/api/alarm-data`
9. `production-data-source` → `http://http://192.168.40.32:3001/api/production-data`
10. `temperature-trend-source` → `http://http://192.168.40.32:3001/api/temperature-trend`
11. `quality-data-source` → `http://http://192.168.40.32:3001/api/quality-data`
12. `safety-data-source` → `http://http://192.168.40.32:3001/api/safety-data`
13. `performance-data-source` → `http://http://192.168.40.32:3001/api/performance-data`
14. `test-card-data-source` → `http://http://192.168.40.32:3001/api/test-card-data`

## Requirements

1. **Mock API Server**: Must be running and accessible at `http://http://192.168.40.32:3001`
2. **Network Access**: Both the dashboard server and remote clients must be able to reach `http://192.168.40.32:3001`
3. **Firewall**: Port 3001 must be open for incoming connections

## Testing

### Test from Remote Computer

```bash
# Test health endpoint
curl http://http://192.168.40.32:3001/api/health

# Test a data endpoint
curl http://http://192.168.40.32:3001/api/runway-usage
```

### Test from Dashboard

The dashboard will automatically use these remote URLs when loading data sources. Make sure:
- Mock API is running on the server at `http://192.168.40.32:3001`
- Network connectivity is available
- CORS is properly configured (already enabled in mock-api)

## Reverting to Localhost

If you need to revert to localhost for local development, replace all instances of:
- `http://http://192.168.40.32:3001` → `http://localhost:3001`

## Notes

- The IP address `http://192.168.40.32` is the current network IP of the server
- If the server's IP address changes, update all URLs in `dataSources.json`
- For production deployments, consider using environment variables or configuration files to manage URLs dynamically

