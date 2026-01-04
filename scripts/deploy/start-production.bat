@echo off
REM Production Environment Startup Script (Windows)
REM 
REM Starts DataViva platform in production mode
REM
REM Usage:
REM   scripts\start-production.bat [port]
REM   scripts\start-production.bat 3003

setlocal enabledelayedexpansion

REM Default port
set PORT=%1
if "%PORT%"=="" set PORT=3003

REM Check if dist directory exists
if not exist "dist" (
    echo ❌ Error: dist/ directory not found
    echo Please run 'yarn build' first to build the production version.
    exit /b 1
)

REM Check if server directory exists
if not exist "server" (
    echo ❌ Error: server/ directory not found
    exit /b 1
)

REM Check if tsx is available
where tsx >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️  tsx not found, installing globally...
    call npm install -g tsx
)

REM Set environment variables
set NODE_ENV=production
set PORT=%PORT%

echo 🚀 Starting DataViva in production mode...
echo    Port: %PORT%
echo    Environment: production
echo.

REM Create logs directory
if not exist "logs" mkdir logs

REM Start server
echo 📦 Starting server directly...
echo.
tsx server/index.ts
