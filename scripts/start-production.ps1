# Production Environment Startup Script (Windows PowerShell)
# 
# Starts DataViva platform in production mode
#
# Usage:
#   .\scripts\start-production.ps1 [options]
#   .\scripts\start-production.ps1 -Port 3003
#   .\scripts\start-production.ps1 -UsePM2

param(
    [int]$Port = 3003,
    [switch]$UsePM2,
    [switch]$Help
)

# Set error action preference
$ErrorActionPreference = "Stop"

# Colors for output
function Write-ColorOutput($ForegroundColor) {
    $fc = $host.UI.RawUI.ForegroundColor
    $host.UI.RawUI.ForegroundColor = $ForegroundColor
    if ($args) {
        Write-Output $args
    }
    $host.UI.RawUI.ForegroundColor = $fc
}

if ($Help) {
    Write-Output "Usage: .\scripts\start-production.ps1 [options]"
    Write-Output ""
    Write-Output "Options:"
    Write-Output "  -Port PORT       Server port (default: 3003)"
    Write-Output "  -UsePM2          Use PM2 to manage process"
    Write-Output "  -Help            Show this help message"
    Write-Output ""
    Write-Output "Environment Variables:"
    Write-Output "  PORT              Server port"
    Write-Output "  NODE_ENV          Node environment (default: production)"
    exit 0
}

# Get script directory
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

# Change to project root
Set-Location $ProjectRoot

# Check if dist directory exists
if (-not (Test-Path "dist")) {
    Write-ColorOutput Red "❌ Error: dist/ directory not found"
    Write-Output "Please run 'yarn build' first to build the production version."
    exit 1
}

# Check if server directory exists
if (-not (Test-Path "server")) {
    Write-ColorOutput Red "❌ Error: server/ directory not found"
    exit 1
}

# Check if tsx is available
try {
    $null = Get-Command tsx -ErrorAction Stop
} catch {
    Write-ColorOutput Yellow "⚠️  tsx not found, installing globally..."
    npm install -g tsx
}

# Set environment variables
$env:NODE_ENV = "production"
$env:PORT = $Port.ToString()

Write-ColorOutput Cyan "🚀 Starting DataViva in production mode..."
Write-ColorOutput Cyan "   Port: $Port"
Write-ColorOutput Cyan "   Environment: production"
Write-Output ""

# Create logs directory
if (-not (Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs" | Out-Null
}

# Start based on method
if ($UsePM2) {
    # PM2
    try {
        $null = Get-Command pm2 -ErrorAction Stop
    } catch {
        Write-ColorOutput Yellow "⚠️  PM2 not found, installing globally..."
        npm install -g pm2
    }
    
    Write-ColorOutput Cyan "📦 Using PM2..."
    
    # Check if ecosystem.config.js exists
    if (-not (Test-Path "ecosystem.config.js")) {
        Write-ColorOutput Yellow "⚠️  ecosystem.config.js not found, creating default..."
        @"
module.exports = {
  apps: [{
    name: 'dataviva',
    script: 'server/index.ts',
    interpreter: 'tsx',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: $Port
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
"@ | Out-File -FilePath "ecosystem.config.js" -Encoding UTF8
    }
    
    pm2 start ecosystem.config.js
    pm2 save
    Write-Output ""
    Write-ColorOutput Green "✅ Server started with PM2"
    Write-Output "   Use 'pm2 logs dataviva' to view logs"
    Write-Output "   Use 'pm2 stop dataviva' to stop"
    
} else {
    # Direct execution
    Write-ColorOutput Cyan "📦 Starting server directly..."
    Write-Output ""
    tsx server/index.ts
}
