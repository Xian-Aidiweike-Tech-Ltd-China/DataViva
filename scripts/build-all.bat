@echo off
REM Comprehensive Build Script (Windows)
REM 
REM Builds all plugins and the platform in the correct order.
REM
REM Usage:
REM   scripts\build-all.bat [options]
REM   scripts\build-all.bat --plugins-only
REM   scripts\build-all.bat --platform-only
REM   scripts\build-all.bat --archive

setlocal enabledelayedexpansion

set BUILD_PLUGINS=1
set BUILD_PLATFORM=1
set CREATE_ARCHIVE=0
set VALIDATE=1

REM Parse arguments
:parse_args
if "%~1"=="" goto :end_parse
if "%~1"=="--plugins-only" (
    set BUILD_PLATFORM=0
    shift
    goto :parse_args
)
if "%~1"=="--platform-only" (
    set BUILD_PLUGINS=0
    shift
    goto :parse_args
)
if "%~1"=="--archive" (
    set CREATE_ARCHIVE=1
    shift
    goto :parse_args
)
if "%~1"=="--no-validate" (
    set VALIDATE=0
    shift
    goto :parse_args
)
if "%~1"=="--help" (
    echo Usage: %~nx0 [options]
    echo.
    echo Options:
    echo   --plugins-only    Build only plugins, skip platform
    echo   --platform-only   Build only platform, skip plugins
    echo   --archive         Create archives for all plugins
    echo   --no-validate     Skip validation before build
    echo   --help            Show this help message
    exit /b 0
)
echo Unknown option: %~1
echo Use --help for usage information
exit /b 1

:end_parse

REM Change to project root
cd /d "%~dp0.."

echo 🚀 Starting comprehensive build process...
echo.

REM Step 1: Validate
if !VALIDATE!==1 (
    echo 📋 Step 1: Validating plugins and dashboard...
    call yarn validate-plugins
    if errorlevel 1 exit /b 1
    call yarn validate-dashboard
    if errorlevel 1 exit /b 1
    echo ✅ Validation passed
    echo.
)

REM Step 2: Build plugins
if !BUILD_PLUGINS!==1 (
    echo 📦 Step 2: Building all plugins...
    if !CREATE_ARCHIVE!==1 (
        call yarn build:plugins --archive
        if errorlevel 1 exit /b 1
        echo ✅ Plugins built and archived
    ) else (
        call yarn build:plugins
        if errorlevel 1 exit /b 1
        echo ✅ Plugins built successfully
    )
    echo.
)

REM Step 3: Build platform
if !BUILD_PLATFORM!==1 (
    echo 🏗️  Step 3: Building platform...
    call yarn build
    if errorlevel 1 exit /b 1
    echo ✅ Platform built successfully
    echo.
)

REM Summary
echo 🎉 Build process completed successfully!
echo.
echo 📊 Build Summary:
if !BUILD_PLUGINS!==1 (
    echo   ✅ Plugins built
    if !CREATE_ARCHIVE!==1 (
        echo   ✅ Plugin archives created
    )
)
if !BUILD_PLATFORM!==1 (
    echo   ✅ Platform built
)
if !VALIDATE!==1 (
    echo   ✅ Validation passed
)
echo.
echo 📁 Output locations:
if !BUILD_PLUGINS!==1 (
    echo   - Plugins: dist\plugins\
    if !CREATE_ARCHIVE!==1 (
        echo   - Archives: dist\plugins\*.tar.gz
    )
)
if !BUILD_PLATFORM!==1 (
    echo   - Platform: dist\
)

exit /b 0

