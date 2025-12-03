# Mock API Remote Access Configuration

## ✅ Configuration Complete

The mock-api server has been configured to listen on all network interfaces (`0.0.0.0`), making it accessible from remote computers.

## Access URLs

- **Local Access**: `http://localhost:3001`
- **Network Access**: `http://http://192.168.40.32:3001`

## Available Endpoints

All endpoints are accessible from remote computers:

- `GET /api/energy-consumption`
- `GET /api/equipment-status`
- `GET /api/material-consumption`
- `GET /api/material-consumption-2`
- `GET /api/material-consumption-3`
- `GET /api/environmental-metrics`
- `GET /api/alarm-data`
- `GET /api/production-data`
- `GET /api/temperature-trend`
- `GET /api/quality-data`
- `GET /api/safety-data`
- `GET /api/maintenance-data`
- `GET /api/performance-data`
- `GET /api/test-card-data`
- `GET /api/health`

## Testing from Remote Computer

### Test Health Endpoint
```bash
curl http://http://192.168.40.32:3001/api/health
```

### Test Data Endpoint
```bash
curl http://http://192.168.40.32:3001/api/energy-consumption
```

## Firewall Configuration

If you cannot access the API from remote computers, you may need to allow incoming connections on port 3001:

### Linux (ufw)
```bash
sudo ufw allow 3001/tcp
```

### Linux (firewalld)
```bash
sudo firewall-cmd --add-port=3001/tcp --permanent
sudo firewall-cmd --reload
```

### Linux (iptables)
```bash
sudo iptables -A INPUT -p tcp --dport 3001 -j ACCEPT
```

## Changes Made

1. **Updated `server.js`**:
   - Changed `app.listen(PORT, ...)` to `app.listen(PORT, '0.0.0.0', ...)`
   - Added IP address detection to show network URL in console
   - Server now listens on all network interfaces

2. **Server Output**:
   - Now displays both local and network URLs on startup
   - Shows the actual IP address for remote access

## Notes

- The server automatically detects your local IP address
- CORS is already enabled, so remote requests should work
- The vite dev server still proxies to `localhost:3001` for local development
- For remote access to the vite dev server, you would need to configure vite separately (it's already using `--host` flag)

## Troubleshooting

### Cannot Access from Remote Computer

1. **Check Firewall**: Ensure port 3001 is open
2. **Check Network**: Ensure both computers are on the same network (or configure routing)
3. **Check IP Address**: Verify the IP address shown in the server output
4. **Test Locally First**: Ensure `curl http://localhost:3001/api/health` works locally

### IP Address Changed

If your IP address changes, restart the mock-api server to see the new network URL:
```bash
cd ../mock-api
yarn start
```

