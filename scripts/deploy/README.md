# Production Deployment Scripts

This directory contains scripts for setting up production deployment with proxy configurations.

## Scripts Overview

### Deployment Scripts
- `deploy.sh` - Linux/macOS deployment script
- `deploy.bat` - Windows batch deployment script  
- `deploy.ps1` - PowerShell deployment script (cross-platform)

### Server Setup Scripts
- `setup-production-server.sh` - Linux/macOS Nginx configuration
- `setup-production-server.bat` - Windows Nginx configuration (basic)
- `setup-production-server.ps1` - PowerShell Nginx configuration (full JSON support)

## Proxy Configuration

### Configuration File
The scripts use `proxy-config.json` for proxy settings. An example is provided in `proxy-config.example.json`.

### JSON Structure
```json
{
  "proxies": [
    {
      "name": "api-backend",
      "path": "/api/",
      "target": "http://192.168.40.32:3001",
      "enabled": true,
      "options": {
        "changeOrigin": true,
        "secure": false,
        "ws": true,
        "rewrite": ""
      }
    }
  ]
}
```

### Fields
- `name`: Descriptive name for the proxy
- `path`: URL path to proxy (e.g., "/api/")
- `target`: Target upstream server URL
- `enabled`: Whether this proxy is active
- `options`: Additional proxy options
  - `ws`: Enable WebSocket support
  - `secure`: HTTPS/SSL verification
  - `changeOrigin`: Change origin header
  - `rewrite`: Path rewriting rules

## Usage Examples

### Linux/macOS
```bash
# Setup with default proxy config
./scripts/deploy/setup-production-server.sh --target /opt/dataviva --apply

# Setup with custom proxy config
./scripts/deploy/setup-production-server.sh \
  --target /opt/dataviva \
  --proxy-config /path/to/custom-proxy.json \
  --apply
```

### Deployment with Models
```bash
# Deploy with external models directory
./scripts/deploy/deploy.sh \
  --target /opt/dataviva \
  --artifacts /path/to/build \
  --dashboard-path /data/dashboards \
  --models-path /opt/models

# Deploy with models and custom dashboard name
./scripts/deploy/deploy.sh \
  --target /opt/dataviva \
  --artifacts /path/to/build \
  --dashboard-path /data/dashboards \
  --models-path /opt/models \
  --dashboard-name my-dashboard
```

### Windows (PowerShell)
```powershell
# Setup with default proxy config
./scripts/deploy/setup-production-server.ps1 -Target "C:\dataviva" -Apply

# Setup with custom proxy config
./scripts/deploy/setup-production-server.ps1 `
  -Target "C:\dataviva" `
  -ProxyConfig "C:\config\custom-proxy.json" `
  -Apply

# Deploy with external models directory
./scripts/deploy/deploy.ps1 `
  -Target "C:\dataviva" `
  -Artifacts "C:\path\to\build" `
  -DashboardPath "C:\data\dashboards" `
  -ModelsPath "C:\models"
```

### Windows (Batch)
```cmd
# Setup (manual proxy configuration required)
setup-production-server.bat --target C:\dataviva

# Deploy with external models directory
deploy.bat --target C:\dataviva --artifacts C:\path\to\build --dashboard-path C:\data\dashboards --models-path C:\models
```

## Platform Differences

### Linux/macOS (Bash)
- Full JSON parsing with `jq`
- Automatic proxy configuration generation
- Complete feature support

### Windows (PowerShell)
- Full JSON parsing with native PowerShell
- Automatic proxy configuration generation
- Complete feature support

### Windows (Batch)
- Limited JSON support (manual configuration)
- Provides proxy configuration templates
- Use PowerShell for full functionality

## Generated Nginx Configuration

The scripts generate Nginx configuration files that include:

1. **Static file serving** for the built Vue.js application
2. **Proxy configurations** based on the JSON config
3. **SPA routing** support
4. **JSON file caching** controls
5. **WebSocket support** (when enabled)
6. **Models directory symlink** for external model storage

Example generated location block:
```nginx
# Proxy configuration: api-backend
location /api/ {
    proxy_pass http://192.168.40.32:3001;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
}
```

## Models Directory Structure

When using the `--models-path` parameter, the deployment scripts create a symlink:

```
/opt/dataviva/current/dist/models -> /opt/models
```

This allows:
- **Independent model storage**: Separate from application code
- **Easy updates**: Update models without redeploying application
- **Shared models**: Multiple deployments can share the same model library
- **Backup efficiency**: Backup models separately from application

### Recommended Models Directory Structure
```
/opt/models/
├── buildings/          # Architecture and building models
├── terrain/           # Terrain and elevation models
├── vehicles/          # Vehicle and transportation models
├── equipment/         # Equipment and machinery models
├── common/           # Shared/common models
└── cached/           # Downloaded/cached models
```

## Requirements

### Linux/macOS
- `jq` for JSON parsing (install via package manager)
- Nginx web server
- sudo/root access for applying configuration

### Windows
- PowerShell 5.1+ (for .ps1 script)
- Nginx for Windows
- Administrator privileges for applying configuration

## Deployment Workflow

1. **Build the application**: `yarn build`
2. **Deploy files**: Use `deploy.sh`/`deploy.ps1`/`deploy.bat`
3. **Configure server**: Use `setup-production-server.*` scripts
4. **Apply configuration**: Use `--apply` flag or manual nginx reload
5. **Test deployment**: Verify proxy functionality and static serving

## Troubleshooting

### Proxy Not Working
- Check if `proxy-config.json` exists and is valid JSON
- Verify `enabled: true` for the proxy configuration
- Ensure target server is accessible from the deployment server
- Check Nginx error logs: `sudo tail -f /var/log/nginx/error.log`

### JSON Parsing Errors
- Install `jq` on Linux/macOS: `sudo apt install jq` or `brew install jq`
- Use PowerShell script on Windows for better JSON support
- Validate JSON syntax: `jq . proxy-config.json`

### Permission Issues
- Run with sudo/Administrator privileges when using `--apply`
- Check file permissions on target directories
- Verify Nginx user can access deployment directories
