# Plugin Update Script (Windows PowerShell)
# 
# Updates an existing plugin to a new version
#
# Usage:
#   .\scripts\update-plugin.ps1 [plugin-id] [source] [production-path] [options]
#   .\scripts\update-plugin.ps1 echarts dist\plugins\echarts C:\www\dashboard

param(
    [Parameter(Mandatory=$true)]
    [string]$PluginId,
    
    [Parameter(Mandatory=$true)]
    [string]$Source,
    
    [Parameter(Mandatory=$true)]
    [string]$ProductionPath,
    
    [Parameter(ValueFromRemainingArguments=$true)]
    [string[]]$Options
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

# Check if yarn is available
try {
    $null = Get-Command yarn -ErrorAction Stop
} catch {
    Write-ColorOutput Red "❌ Error: yarn is not installed"
    Write-Output "Please install yarn first: https://yarnpkg.com/getting-started/install"
    exit 1
}

# Resolve paths
if (-not $Source.StartsWith("http")) {
    $Source = Resolve-Path -Path $Source -ErrorAction Stop
}
$ProductionPath = Resolve-Path -Path $ProductionPath -ErrorAction Stop

Write-ColorOutput Cyan "🔄 Updating plugin: $PluginId"
Write-ColorOutput Cyan "   Source: $Source"
Write-ColorOutput Cyan "   Production path: $ProductionPath"
Write-Output ""

# Change to project root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
Set-Location $ProjectRoot

# Build command
$cmd = "yarn", "update:plugin", $PluginId, $Source, $ProductionPath
if ($Options) {
    $cmd += $Options
}

# Run update
try {
    & $cmd[0] $cmd[1..($cmd.Length-1)]
    if ($LASTEXITCODE -ne 0) {
        throw "Update failed with exit code $LASTEXITCODE"
    }
    Write-Output ""
    Write-ColorOutput Green "✅ Plugin update completed successfully!"
    exit 0
} catch {
    Write-Output ""
    Write-ColorOutput Red "❌ Plugin update failed: $_"
    exit 1
}

