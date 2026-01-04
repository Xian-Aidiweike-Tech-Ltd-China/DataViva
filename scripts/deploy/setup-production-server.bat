@echo off
setlocal enabledelayedexpansion

if "%1"=="--help" goto :usage
if "%1"=="-h" goto :usage

set "TARGET="
set "SITE_NAME=dataviva"
set "SERVER_NAME=_"
set "LISTEN_PORT=80"
set "PROXY_CONFIG="
set "APPLY=false"

:parse_args
if "%1"=="" goto :validate_args
if "%1"=="--target" (
    set "TARGET=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--site-name" (
    set "SITE_NAME=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--server-name" (
    set "SERVER_NAME=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--listen" (
    set "LISTEN_PORT=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--proxy-config" (
    set "PROXY_CONFIG=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--apply" (
    set "APPLY=true"
    shift
    goto :parse_args
)
echo ❌ Unknown option: %1
goto :usage

:validate_args
if not defined TARGET (
    echo ❌ Missing required args.
    goto :usage
)

rem Resolve proxy config file path
if not defined PROXY_CONFIG (
    set "PROXY_CONFIG=%~dp0proxy-config.json"
)

mkdir "%TARGET%" 2>nul
mkdir "%TARGET%\releases" 2>nul
mkdir "%TARGET%\shared" 2>nul

rem Get timestamp
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "TIMESTAMP=%dt:~0,8%-%dt:~8,6%"

set "NGINX_CONF_FILE=%TARGET%\shared\%SITE_NAME%.nginx.conf"
set "CURRENT_DIR=%TARGET%\current"
set "DIST_DIR=%CURRENT_DIR%\dist"
set "PUBLIC_DIR=%CURRENT_DIR%\dist"

rem Generate nginx config
(
echo server {
echo   listen %LISTEN_PORT%;
echo   server_name %SERVER_NAME%;
echo.
echo   root %DIST_DIR%;
echo   index index.html;
echo.
echo   # Proxy configurations
echo   # Note: Windows batch script cannot parse JSON easily
echo   # Please manually add proxy configurations or use PowerShell script
echo   # Example:
echo   # location /api/ {
echo   #   proxy_pass http://192.168.40.32:3001/;
echo   #   proxy_set_header Host $host;
echo   #   proxy_set_header X-Real-IP $remote_addr;
echo   #   proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
echo   #   proxy_set_header X-Forwarded-Proto $scheme;
echo   # }
echo.
echo   # Serve dashboard JSON and other public assets ^(deploy.sh places dashboard link under dist/^)
echo   location ^~ /public/ {
echo     alias %PUBLIC_DIR%\;
echo     try_files $uri $uri/ =404;
echo     add_header Cache-Control "no-cache, no-store, must-revalidate" always;
echo     add_header Pragma "no-cache" always;
echo     add_header Expires "0" always;
echo   }
echo.
echo   # SPA routing
echo   location / {
echo     try_files $uri $uri/ /index.html;
echo   }
echo.
echo   # Avoid caching JSON ^(schema/dashboard manifests^)
echo   location ~* \.json$ {
echo     add_header Cache-Control "no-cache, no-store, must-revalidate" always;
echo     add_header Pragma "no-cache" always;
echo     add_header Expires "0" always;
echo   }
echo }
) > "%NGINX_CONF_FILE%"

echo ✅ Generated: %NGINX_CONF_FILE%
echo    Expecting dist at: %DIST_DIR%
echo    Expecting public at: %PUBLIC_DIR%
echo    Proxy config: %PROXY_CONFIG%
echo.
echo Next steps ^(run as Administrator^):
echo   # Install nginx on Windows ^(download from https://nginx.org/en/download.html^)
echo   # Extract to C:\nginx and add to PATH
echo   # Create nginx.conf in C:\nginx\conf\ that includes sites-enabled:
echo   #   include C:/nginx/sites-enabled/*.conf;
echo   mkdir C:\nginx\sites-available 2^>nul
echo   mkdir C:\nginx\sites-enabled 2^>nul
echo   copy "%NGINX_CONF_FILE%" C:\nginx\sites-available\%SITE_NAME%
echo   mklink C:\nginx\sites-enabled\%SITE_NAME% C:\nginx\sites-available\%SITE_NAME%
echo   C:\nginx\nginx.exe -t
echo   C:\nginx\nginx.exe -s reload
echo.
echo If you haven't deployed yet, run deploy.bat first to create ^<target^>\current\dist:
echo   ./scripts/deploy.bat --target "%TARGET%" --artifacts C:\path\to\artifacts --dashboard-path C:\path\to\dashboard-json
echo.
echo Generated at: %TIMESTAMP%

if "%APPLY%"=="true" (
    net session >nul 2>&1
    if errorlevel 1 (
        echo ❌ --apply requires Administrator. Re-run as Administrator.
        exit /b 1
    )
    
    mkdir C:\nginx\sites-available 2>nul
    mkdir C:\nginx\sites-enabled 2>nul
    copy "%NGINX_CONF_FILE%" C:\nginx\sites-available\%SITE_NAME% >nul
    if exist C:\nginx\sites-enabled\%SITE_NAME% del C:\nginx\sites-enabled\%SITE_NAME% >nul 2>&1
    mklink C:\nginx\sites-enabled\%SITE_NAME% C:\nginx\sites-available\%SITE_NAME% >nul
    C:\nginx\nginx.exe -t
    if not errorlevel 1 (
        C:\nginx\nginx.exe -s reload
        echo ✅ Applied nginx site: %SITE_NAME%
    ) else (
        echo ❌ nginx config test failed
        exit /b 1
    )
)
goto :end

:usage
echo Usage:
echo   %0 --target C:\dataviva [--site-name dataviva] [--server-name yourdomain.com] [--listen 80] [--proxy-config proxy-config.json] [--apply]
echo.
echo Required:
echo   --target             Deployment root directory ^(expects: ^<target^>\current\dist^)
echo.
echo Optional:
echo   --site-name          Nginx site name / config filename ^(default: dataviva^)
echo   --server-name        Nginx server_name ^(default: _^)
echo   --listen             Nginx listen port ^(default: 80^)
echo   --proxy-config       Proxy configuration file ^(default: proxy-config.json in script directory^)
echo   --apply              Apply nginx config ^(requires running as Administrator^)
echo.
echo This script generates:
echo   - ^<target^>\{releases,shared\} ^(if missing^)
echo   - ^<target^>\shared\^<site-name^>.nginx.conf
echo.
echo Then it prints the exact commands to enable the Nginx site and reload nginx.
exit /b 1

:end
