#!/usr/bin/env pwsh

param(
    [string]$Target = "",
    [string]$SiteName = "dataviva",
    [string]$ServerName = "_",
    [int]$Listen = 80,
    [string]$ProxyConfig = "",
    [switch]$Apply = $false,
    [switch]$Help = $false
)

function Show-Usage {
    Write-Host "Usage:"
    Write-Host "  ./scripts/setup-production-server.ps1 -Target /opt/dataviva \"
    Write-Host "    [-SiteName dataviva] [-ServerName yourdomain.com] [-Listen 80] [-ProxyConfig proxy-config.json] [-Apply]"
    Write-Host ""
    Write-Host "Required:"
    Write-Host "  -Target             Deployment root directory (expects: <target>/current/dist)"
    Write-Host ""
    Write-Host "Optional:"
    Write-Host "  -SiteName          Nginx site name / config filename (default: dataviva)"
    Write-Host "  -ServerName        Nginx server_name (default: _)"
    Write-Host "  -Listen            Nginx listen port (default: 80)"
    Write-Host "  -ProxyConfig       Proxy configuration file (default: proxy-config.json in script directory)"
    Write-Host "  -Apply             Apply nginx config (requires running as root/Administrator)"
    Write-Host ""
    Write-Host "This script generates:"
    Write-Host "  - <target>/{releases,shared} (if missing)"
    Write-Host "  - <target>/shared/<site-name>.nginx.conf"
    Write-Host ""
    Write-Host "Then it prints the exact commands to enable the Nginx site and reload nginx."
    exit 1
}

if ($Help) {
    Show-Usage
}

if ([string]::IsNullOrEmpty($Target)) {
    Write-Host "❌ Missing required args." -ForegroundColor Red
    Show-Usage
}

# Resolve proxy config file path
if ([string]::IsNullOrEmpty($ProxyConfig)) {
    $ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    $ProxyConfig = Join-Path $ScriptDir "proxy-config.json"
}

# Function to generate nginx proxy configuration
function Generate-ProxyConfig {
    param([string]$ConfigFile)
    
    if (-not (Test-Path $ConfigFile)) {
        return "# No proxy configuration found at $ConfigFile"
    }
    
    try {
        $Config = Get-Content $ConfigFile -Raw | ConvertFrom-Json
        $ProxyConfigs = @()
        
        foreach ($Proxy in $Config.proxies) {
            if ($Proxy.enabled) {
                $ConfigBlock = @"
# Proxy configuration: $($Proxy.name)
location $($Proxy.path) {
    proxy_pass $($Proxy.target);
    proxy_set_header Host `$host;
    proxy_set_header X-Real-IP `$remote_addr;
    proxy_set_header X-Forwarded-For `$proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto `$scheme;
"@
                
                if ($Proxy.options.ws) {
                    $ConfigBlock += @"
    proxy_http_version 1.1;
    proxy_set_header Upgrade `$http_upgrade;
    proxy_set_header Connection "upgrade";
"@
                }
                
                $ConfigBlock += "}`n"
                $ProxyConfigs += $ConfigBlock
            }
        }
        
        if ($ProxyConfigs.Count -gt 0) {
            return "# Proxy configurations from $ConfigFile`n" + ($ProxyConfigs -join "`n")
        } else {
            return "# No enabled proxy configurations found in $ConfigFile"
        }
    } catch {
        return "# Error parsing proxy configuration: $_"
    }
}

New-Item -ItemType Directory -Path $Target -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $Target "releases") -Force | Out-Null
New-Item -ItemType Directory -Path (Join-Path $Target "shared") -Force | Out-Null

$Timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$NginxConfFile = Join-Path $Target "shared" "$SiteName.nginx.conf"
$CurrentDir = Join-Path $Target "current"
$DistDir = Join-Path $CurrentDir "dist"
$PublicDir = Join-Path $CurrentDir "dist"

$ProxyConfigContent = Generate-ProxyConfig -ConfigFile $ProxyConfig

$NginxConfig = @"
server {
  listen $Listen;
  server_name $ServerName;

  root $DistDir;
  index index.html;

  # Proxy configurations
$ProxyConfigContent

  # Serve dashboard JSON and other public assets (deploy.sh places dashboard link under dist/)
  location ^~ /public/ {
    alias $PublicDir/;
    try_files `$uri `$uri/ =404;
    add_header Cache-Control "no-cache, no-store, must-revalidate" always;
    add_header Pragma "no-cache" always;
    add_header Expires "0" always;
  }

  # SPA routing
  location / {
    try_files `$uri `$uri/ /index.html;
  }

  # Avoid caching JSON (schema/dashboard manifests)
  location ~* \.json`$ {
    add_header Cache-Control "no-cache, no-store, must-revalidate" always;
    add_header Pragma "no-cache" always;
    add_header Expires "0" always;
  }
}
"@

Set-Content -Path $NginxConfFile -Value $NginxConfig -Encoding UTF8

Write-Host "✅ Generated: $NginxConfFile" -ForegroundColor Green
Write-Host "   Expecting dist at: $DistDir"
Write-Host "   Expecting public at: $PublicDir"
Write-Host "   Proxy config: $ProxyConfig"
Write-Host ""

if ($IsWindows) {
    Write-Host "Next steps (run as Administrator):"
    Write-Host "  # Install nginx on Windows (download from https://nginx.org/en/download.html)"
    Write-Host "  # Extract to C:\nginx and add to PATH"
    Write-Host "  # Create nginx.conf in C:\nginx\conf\ that includes sites-enabled:"
    Write-Host "  #   include C:/nginx/sites-enabled/*.conf;"
    Write-Host "  mkdir C:\nginx\sites-available -ErrorAction SilentlyContinue"
    Write-Host "  mkdir C:\nginx\sites-enabled -ErrorAction SilentlyContinue"
    Write-Host "  copy '$NginxConfFile' C:\nginx\sites-available\$SiteName"
    Write-Host "  New-Item -ItemType SymbolicLink -Path C:\nginx\sites-enabled\$SiteName -Value C:\nginx\sites-available\$SiteName -Force"
    Write-Host "  C:\nginx\nginx.exe -t"
    Write-Host "  C:\nginx\nginx.exe -s reload"
} else {
    Write-Host "Next steps (run as root / with sudo):"
    Write-Host "  # Ensure nginx loads sites-enabled and conf.d in /etc/nginx/nginx.conf (inside http { }):"
    Write-Host "  #   include /etc/nginx/conf.d/*.conf;"
    Write-Host "  #   include /etc/nginx/sites-enabled/*;"
    Write-Host "  sudo mkdir -p /etc/nginx/sites-available /etc/nginx/sites-enabled"
    if (Get-Command apt -ErrorAction SilentlyContinue) {
        Write-Host "  sudo apt-get update && sudo apt-get install -y nginx"
    } elseif (Get-Command yum -ErrorAction SilentlyContinue) {
        Write-Host "  sudo yum install -y nginx"
    } elseif (Get-Command brew -ErrorAction SilentlyContinue) {
        Write-Host "  brew install nginx"
    }
    Write-Host "  sudo cp '$NginxConfFile' /etc/nginx/sites-available/$SiteName"
    Write-Host "  sudo ln -sfn /etc/nginx/sites-available/$SiteName /etc/nginx/sites-enabled/$SiteName"
    Write-Host "  sudo nginx -t"
    Write-Host "  sudo systemctl reload nginx"
}

Write-Host ""
Write-Host "If you haven't deployed yet, run deploy.ps1 first to create <target>/current/dist:"
if ($IsWindows) {
    Write-Host "  ./scripts/deploy.ps1 -Target '$Target' -Artifacts C:\path\to\artifacts -DashboardPath C:\path\to\dashboard-json"
} else {
    Write-Host "  ./scripts/deploy.ps1 -Target '$Target' -Artifacts /path/to/artifacts -DashboardPath /path/to/dashboard-json"
}
Write-Host ""
Write-Host "Generated at: $Timestamp"

if ($Apply) {
    if ($IsWindows) {
        $CurrentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
        $Principal = New-Object Security.Principal.WindowsPrincipal($CurrentUser)
        if (-not $Principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
            Write-Host "❌ -Apply requires Administrator. Re-run as Administrator." -ForegroundColor Red
            exit 1
        }
        
        mkdir "C:\nginx\sites-available" -ErrorAction SilentlyContinue
        mkdir "C:\nginx\sites-enabled" -ErrorAction SilentlyContinue
        Copy-Item $NginxConfFile "C:\nginx\sites-available\$SiteName" -Force
        $LinkPath = "C:\nginx\sites-enabled\$SiteName"
        if (Test-Path $LinkPath) { Remove-Item $LinkPath -Force }
        New-Item -ItemType SymbolicLink -Path $LinkPath -Value "C:\nginx\sites-available\$SiteName" -Force | Out-Null
        
        & "C:\nginx\nginx.exe" -t
        if ($LASTEXITCODE -eq 0) {
            & "C:\nginx\nginx.exe" -s reload
            Write-Host "✅ Applied nginx site: $SiteName" -ForegroundColor Green
        } else {
            Write-Host "❌ nginx config test failed" -ForegroundColor Red
            exit 1
        }
    } else {
        if ((id -u) -ne 0) {
            Write-Host "❌ -Apply requires root. Re-run with: sudo ./scripts/setup-production-server.ps1 ... -Apply" -ForegroundColor Red
            exit 1
        }
        
        mkdir -p "/etc/nginx/sites-available" "/etc/nginx/sites-enabled"
        cp $NginxConfFile "/etc/nginx/sites-available/$SiteName"
        ln -sfn "/etc/nginx/sites-available/$SiteName" "/etc/nginx/sites-enabled/$SiteName"
        nginx -t
        if ($LASTEXITCODE -eq 0) {
            systemctl reload nginx
            Write-Host "✅ Applied nginx site: $SiteName" -ForegroundColor Green
        } else {
            Write-Host "❌ nginx config test failed" -ForegroundColor Red
            exit 1
        }
    }
}
