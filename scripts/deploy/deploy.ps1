#!/usr/bin/env pwsh

param(
    [string]$Target = "",
    [string]$Artifacts = "",
    [string]$DashboardPath = "",
    [string]$DashboardName = "",
    [string]$ModelsPath = "",
    [int]$Keep = 5,
    [switch]$NoCurrent = $false,
    [switch]$Help = $false
)

function Show-Usage {
    Write-Host "Usage:"
    Write-Host "  ./scripts/deploy.ps1 -Target /opt/dataviva -Artifacts /path/to/build -DashboardPath /data/dashboards [-DashboardName foo] [-ModelsPath /opt/models] [-Keep 5]"
    Write-Host ""
    Write-Host "Required:"
    Write-Host "  -Target           Deployment root directory on this machine"
    Write-Host "  -Artifacts        Directory containing built artifacts (expected dist/ at minimum)"
    Write-Host "  -DashboardPath   Dashboard JSON folder to link"
    Write-Host ""
    Write-Host "Optional:"
    Write-Host "  -DashboardName   Name under dist/ (default: basename(dashboard-path))"
    Write-Host "  -ModelsPath      External models directory to symlink (default: none)"
    Write-Host "  -Keep             How many releases to keep (default: 5)"
    Write-Host "  -NoCurrent        Do not update current symlink"
    exit 1
}

if ($Help) {
    Show-Usage
}

if ([string]::IsNullOrEmpty($Target) -or [string]::IsNullOrEmpty($Artifacts) -or [string]::IsNullOrEmpty($DashboardPath)) {
    Write-Host "❌ Missing required args." -ForegroundColor Red
    Show-Usage
}

# Validate models path if provided
if (-not [string]::IsNullOrEmpty($ModelsPath)) {
    if (-not (Test-Path $ModelsPath)) {
        Write-Host "❌ Models directory not found: $ModelsPath" -ForegroundColor Red
        exit 1
    }
    Write-Host "ℹ️  Using external models directory: $ModelsPath" -ForegroundColor Yellow
}

if (-not (Test-Path $Artifacts)) {
    Write-Host "❌ Artifacts directory not found: $Artifacts" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $DashboardPath)) {
    Write-Host "❌ Dashboard directory not found: $DashboardPath" -ForegroundColor Red
    exit 1
}

if ([string]::IsNullOrEmpty($DashboardName)) {
    $DashboardName = Split-Path $DashboardPath -Leaf
}

# Create target directory if it doesn't exist
if (-not (Test-Path $Target)) {
    Write-Host "ℹ️  Creating target directory: $Target" -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $Target -Force | Out-Null
    if (-not $?) {
        Write-Host "❌ Failed to create target directory: $Target" -ForegroundColor Red
        exit 1
    }
}

$Timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$ReleasesDir = Join-Path $Target "releases"
$ReleaseDir = Join-Path $ReleasesDir $Timestamp
$SharedDir = Join-Path $Target "shared"

New-Item -ItemType Directory -Path $ReleaseDir -Force | Out-Null
New-Item -ItemType Directory -Path $ReleasesDir -Force | Out-Null
New-Item -ItemType Directory -Path $SharedDir -Force | Out-Null

# Copy dist folder
$DistSource = Join-Path $Artifacts "dist"
if (Test-Path $DistSource) {
    $DistDest = Join-Path $ReleaseDir "dist"
    New-Item -ItemType Directory -Path $DistDest -Force | Out-Null
    Copy-Item -Path "$DistSource\*" -Destination $DistDest -Recurse -Force
} else {
    Write-Host "❌ Expected dist/ under artifacts directory: $Artifacts" -ForegroundColor Red
    exit 1
}

# Copy public folder if exists
$PublicSource = Join-Path $Artifacts "public"
if (Test-Path $PublicSource) {
    $DistDest = Join-Path $ReleaseDir "dist"
    Copy-Item -Path "$PublicSource\*" -Destination $DistDest -Recurse -Force
} else {
    $DistDest = Join-Path $ReleaseDir "dist"
    New-Item -ItemType Directory -Path $DistDest -Force | Out-Null
}

# Copy server folder if exists
$ServerSource = Join-Path $Artifacts "server"
if (Test-Path $ServerSource) {
    $ServerDest = Join-Path $ReleaseDir "server"
    New-Item -ItemType Directory -Path $ServerDest -Force | Out-Null
    Copy-Item -Path "$ServerSource\*" -Destination $ServerDest -Recurse -Force
}

# Create dashboard symlink
$LinkPath = Join-Path $ReleaseDir "dist" "dashboard-json"

if (Test-Path $LinkPath) {
    if ((Get-Item $LinkPath).LinkType -ne "SymbolicLink") {
        Write-Host "❌ $LinkPath exists but is not a symlink. Refusing to overwrite." -ForegroundColor Red
        exit 1
    } else {
        Remove-Item $LinkPath -Force
    }
}

try {
    New-Item -ItemType SymbolicLink -Path $LinkPath -Value $DashboardPath -Force | Out-Null
} catch {
    Write-Host "❌ Failed to create symlink. Run as Administrator?" -ForegroundColor Red
    exit 1
}

# Create models symlink if models path is provided
if (-not [string]::IsNullOrEmpty($ModelsPath)) {
    $ModelsLinkPath = Join-Path $ReleaseDir "dist" "models"
    
    if (Test-Path $ModelsLinkPath) {
        if ((Get-Item $ModelsLinkPath).LinkType -ne "SymbolicLink") {
            Write-Host "❌ $ModelsLinkPath exists but is not a symlink. Refusing to overwrite." -ForegroundColor Red
            exit 1
        } else {
            Remove-Item $ModelsLinkPath -Force
        }
    }
    
    try {
        New-Item -ItemType SymbolicLink -Path $ModelsLinkPath -Value $ModelsPath -Force | Out-Null
        Write-Host "✅ Created models symlink: $ModelsLinkPath -> $ModelsPath" -ForegroundColor Green
    } catch {
        Write-Host "❌ Failed to create models symlink. Run as Administrator?" -ForegroundColor Red
        exit 1
    }
}

# Update current symlink
if (-not $NoCurrent) {
    $CurrentPath = Join-Path $Target "current"
    if (Test-Path $CurrentPath) {
        Remove-Item $CurrentPath -Force
    }
    try {
        New-Item -ItemType SymbolicLink -Path $CurrentPath -Value $ReleaseDir -Force | Out-Null
    } catch {
        Write-Host "⚠️  Failed to create current symlink" -ForegroundColor Yellow
    }
}

# Clean old releases
if (Test-Path $ReleasesDir) {
    $Releases = Get-ChildItem -Path $ReleasesDir -Directory | Sort-Object CreationTime -Descending
    if ($Releases.Count -gt $Keep) {
        $ToDelete = $Releases | Select-Object -Skip $Keep
        foreach ($Release in $ToDelete) {
            Remove-Item $Release.FullName -Recurse -Force
        }
    }
}

Write-Host "✅ Deployed release: $ReleaseDir" -ForegroundColor Green
if (-not $NoCurrent) {
    Write-Host "✅ current -> $ReleaseDir" -ForegroundColor Green
}
Write-Host "✅ dashboard link: dist/$DashboardName -> $DashboardPath" -ForegroundColor Green
if (-not [string]::IsNullOrEmpty($ModelsPath)) {
    Write-Host "✅ models link: dist/models -> $ModelsPath" -ForegroundColor Green
}
