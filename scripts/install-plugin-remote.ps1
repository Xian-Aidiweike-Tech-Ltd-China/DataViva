# Remote Plugin Installation Script (Windows PowerShell)
# 
# Installs a plugin from a remote URL
#
# Usage:
#   .\scripts\install-plugin-remote.ps1 [plugin-url] [production-path] [options]
#   .\scripts\install-plugin-remote.ps1 https://example.com/plugins/my-plugin.tar.gz C:\www\dashboard

param(
    [Parameter(Mandatory=$true)]
    [string]$PluginUrl,
    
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

# Resolve production path
$ProductionPath = Resolve-Path -Path $ProductionPath -ErrorAction Stop

Write-ColorOutput Cyan "📦 Installing plugin from remote URL"
Write-ColorOutput Cyan "   URL: $PluginUrl"
Write-ColorOutput Cyan "   Production path: $ProductionPath"
Write-Output ""

# Change to project root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
Set-Location $ProjectRoot

# Build command
$cmd = "yarn", "install:plugin:remote", $PluginUrl, $ProductionPath
if ($Options) {
    $cmd += $Options
}

# Run installation
try {
    & $cmd[0] $cmd[1..($cmd.Length-1)]
    if ($LASTEXITCODE -ne 0) {
        throw "Installation failed with exit code $LASTEXITCODE"
    }
    Write-Output ""
    Write-ColorOutput Green "✅ Plugin installation completed successfully!"
    exit 0
} catch {
    Write-Output ""
    Write-ColorOutput Red "❌ Plugin installation failed: $_"
    exit 1
}

