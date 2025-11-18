# Comprehensive Build Script (Windows PowerShell)
# 
# Builds all plugins and the platform in the correct order.
#
# Usage:
#   .\scripts\build-all.ps1 [options]
#   .\scripts\build-all.ps1 -PluginsOnly
#   .\scripts\build-all.ps1 -PlatformOnly
#   .\scripts\build-all.ps1 -Archive

param(
    [switch]$PluginsOnly,
    [switch]$PlatformOnly,
    [switch]$Archive,
    [switch]$NoValidate,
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
    Write-Output "Usage: .\scripts\build-all.ps1 [options]"
    Write-Output ""
    Write-Output "Options:"
    Write-Output "  -PluginsOnly    Build only plugins, skip platform"
    Write-Output "  -PlatformOnly   Build only platform, skip plugins"
    Write-Output "  -Archive        Create archives for all plugins"
    Write-Output "  -NoValidate     Skip validation before build"
    Write-Output "  -Help           Show this help message"
    exit 0
}

$BuildPlugins = -not $PlatformOnly
$BuildPlatform = -not $PluginsOnly
$CreateArchive = $Archive
$Validate = -not $NoValidate

# Change to project root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
Set-Location $ProjectRoot

Write-ColorOutput Cyan "🚀 Starting comprehensive build process..."
Write-Output ""

# Step 1: Validate
if ($Validate) {
    Write-ColorOutput Cyan "📋 Step 1: Validating plugins and dashboard..."
    try {
        yarn validate-plugins
        if ($LASTEXITCODE -ne 0) { throw "Plugin validation failed" }
        yarn validate-dashboard
        if ($LASTEXITCODE -ne 0) { throw "Dashboard validation failed" }
        Write-ColorOutput Green "✅ Validation passed"
    } catch {
        Write-ColorOutput Red "❌ Validation failed: $_"
        exit 1
    }
    Write-Output ""
}

# Step 2: Build plugins
if ($BuildPlugins) {
    Write-ColorOutput Cyan "📦 Step 2: Building all plugins..."
    try {
        if ($CreateArchive) {
            yarn build:plugins --archive
            if ($LASTEXITCODE -ne 0) { throw "Plugin build failed" }
            Write-ColorOutput Green "✅ Plugins built and archived"
        } else {
            yarn build:plugins
            if ($LASTEXITCODE -ne 0) { throw "Plugin build failed" }
            Write-ColorOutput Green "✅ Plugins built successfully"
        }
    } catch {
        Write-ColorOutput Red "❌ Plugin build failed: $_"
        exit 1
    }
    Write-Output ""
}

# Step 3: Build platform
if ($BuildPlatform) {
    Write-ColorOutput Cyan "🏗️  Step 3: Building platform..."
    try {
        yarn build
        if ($LASTEXITCODE -ne 0) { throw "Platform build failed" }
        Write-ColorOutput Green "✅ Platform built successfully"
    } catch {
        Write-ColorOutput Red "❌ Platform build failed: $_"
        exit 1
    }
    Write-Output ""
}

# Summary
Write-ColorOutput Green "🎉 Build process completed successfully!"
Write-Output ""
Write-Output "📊 Build Summary:"
if ($BuildPlugins) {
    Write-Output "  ✅ Plugins built"
    if ($CreateArchive) {
        Write-Output "  ✅ Plugin archives created"
    }
}
if ($BuildPlatform) {
    Write-Output "  ✅ Platform built"
}
if ($Validate) {
    Write-Output "  ✅ Validation passed"
}
Write-Output ""
Write-Output "📁 Output locations:"
if ($BuildPlugins) {
    Write-Output "  - Plugins: dist\plugins\"
    if ($CreateArchive) {
        Write-Output "  - Archives: dist\plugins\*.tar.gz"
    }
}
if ($BuildPlatform) {
    Write-Output "  - Platform: dist\"
}

