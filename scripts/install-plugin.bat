@echo off
REM Plugin Installation Script (Windows)
REM 
REM Installs a plugin from local build or archive
REM
REM Usage:
REM   scripts\install-plugin.bat [plugin-id] [production-path] [options]
REM   scripts\install-plugin.bat echarts C:\www\dashboard
REM   scripts\install-plugin.bat echarts C:\www\dashboard --rebuild

setlocal enabledelayedexpansion

REM Check if yarn is available
where yarn >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Error: yarn is not installed
    echo Please install yarn first: https://yarnpkg.com/getting-started/install
    exit /b 1
)

REM Check arguments
if "%~1"=="" (
    echo ❌ Error: Missing required arguments
    echo.
    echo Usage:
    echo   scripts\install-plugin.bat [plugin-id] [production-path] [options]
    echo.
    echo Options:
    echo   --rebuild, --auto-rebuild  Automatically rebuild after installation
    echo.
    echo Examples:
    echo   scripts\install-plugin.bat echarts C:\www\dashboard
    echo   scripts\install-plugin.bat echarts C:\www\dashboard --rebuild
    exit /b 1
)

if "%~2"=="" (
    echo ❌ Error: Missing production path
    exit /b 1
)

set PLUGIN_ID=%~1
set PRODUCTION_PATH=%~2
shift
shift
set OPTIONS=%*

echo 📦 Installing plugin: %PLUGIN_ID%
echo    Production path: %PRODUCTION_PATH%
echo.

REM Change to project root (assuming script is in scripts/ directory)
cd /d "%~dp0.."

REM Run installation
call yarn install:plugin "%PLUGIN_ID%" "%PRODUCTION_PATH%" %OPTIONS%
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ Plugin installation failed
    exit /b 1
)

echo.
echo ✅ Plugin installation completed successfully!
exit /b 0

