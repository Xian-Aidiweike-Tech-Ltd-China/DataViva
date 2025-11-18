@echo off
REM Plugin Update Script (Windows)
REM 
REM Updates an existing plugin to a new version
REM
REM Usage:
REM   scripts\update-plugin.bat [plugin-id] [source] [production-path] [options]
REM   scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard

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
    echo   scripts\update-plugin.bat [plugin-id] [source] [production-path] [options]
    echo.
    echo Source can be:
    echo   - Local directory: dist\plugins\echarts
    echo   - Archive file: plugins-all.tar.gz
    echo   - Remote URL: https://example.com/plugins/echarts.tar.gz
    echo.
    echo Options:
    echo   --rebuild, --auto-rebuild  Automatically rebuild after update
    echo   --no-backup                Skip creating backup of old version
    echo   --force                    Force update even if versions match
    echo.
    echo Examples:
    echo   scripts\update-plugin.bat echarts dist\plugins\echarts C:\www\dashboard
    echo   scripts\update-plugin.bat echarts plugins-all.tar.gz C:\www\dashboard --rebuild
    exit /b 1
)

if "%~2"=="" (
    echo ❌ Error: Missing source
    exit /b 1
)

if "%~3"=="" (
    echo ❌ Error: Missing production path
    exit /b 1
)

set PLUGIN_ID=%~1
set SOURCE=%~2
set PRODUCTION_PATH=%~3
shift
shift
shift
set OPTIONS=%*

echo 🔄 Updating plugin: %PLUGIN_ID%
echo    Source: %SOURCE%
echo    Production path: %PRODUCTION_PATH%
echo.

REM Change to project root
cd /d "%~dp0.."

REM Run update
call yarn update:plugin "%PLUGIN_ID%" "%SOURCE%" "%PRODUCTION_PATH%" %OPTIONS%
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ Plugin update failed
    exit /b 1
)

echo.
echo ✅ Plugin update completed successfully!
exit /b 0

