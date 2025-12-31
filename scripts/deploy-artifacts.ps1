param(
  [Parameter(Mandatory=$true)][string]$Target,
  [Parameter(Mandatory=$true)][string]$Artifacts,
  [Parameter(Mandatory=$true)][string]$DashboardPath,
  [string]$DashboardName = "",
  [int]$Keep = 5,
  [switch]$NoCurrent
)

$ErrorActionPreference = "Stop"

function Ensure-Dir($p) {
  if (-not (Test-Path $p)) { New-Item -ItemType Directory -Path $p | Out-Null }
}

if (-not (Test-Path $Artifacts)) { throw "Artifacts directory not found: $Artifacts" }
if (-not (Test-Path $DashboardPath)) { throw "Dashboard directory not found: $DashboardPath" }

$Artifacts = (Resolve-Path $Artifacts).Path
$DashboardPath = (Resolve-Path $DashboardPath).Path

if ([string]::IsNullOrWhiteSpace($DashboardName)) {
  $DashboardName = Split-Path -Leaf $DashboardPath
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$releasesDir = Join-Path $Target "releases"
$releaseDir = Join-Path $releasesDir $timestamp
$sharedDir = Join-Path $Target "shared"

Ensure-Dir $Target
Ensure-Dir $releasesDir
Ensure-Dir $releaseDir
Ensure-Dir $sharedDir

$distSrc = Join-Path $Artifacts "dist"
if (-not (Test-Path $distSrc)) { throw "Expected dist/ under artifacts directory: $Artifacts" }

$distDst = Join-Path $releaseDir "dist"
Ensure-Dir $distDst

# Copy dist/
robocopy $distSrc $distDst /MIR /NFL /NDL /NJH /NJS | Out-Null

# Copy public/ if present, otherwise create
$publicSrc = Join-Path $Artifacts "public"
$publicDst = Join-Path $releaseDir "dist"
Ensure-Dir $publicDst
if (Test-Path $publicSrc) {
  robocopy $publicSrc $publicDst /MIR /NFL /NDL /NJH /NJS | Out-Null
}

# Copy server/ if present
$serverSrc = Join-Path $Artifacts "server"
$serverDst = Join-Path $releaseDir "server"
if (Test-Path $serverSrc) {
  Ensure-Dir $serverDst
  robocopy $serverSrc $serverDst /MIR /NFL /NDL /NJH /NJS | Out-Null
}

# Create dashboard junction under dist/
$linkPath = Join-Path $distDst $DashboardName
if (Test-Path $linkPath) {
  $item = Get-Item $linkPath -Force
  if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
    Remove-Item $linkPath -Force
  } else {
    throw "$linkPath exists but is not a junction/symlink. Refusing to overwrite."
  }
}

New-Item -ItemType Junction -Path $linkPath -Target $DashboardPath | Out-Null

if (-not $NoCurrent) {
  $currentPath = Join-Path $Target "current"
  if (Test-Path $currentPath) {
    $curItem = Get-Item $currentPath -Force
    if ($curItem.Attributes -band [IO.FileAttributes]::ReparsePoint) {
      Remove-Item $currentPath -Force
    } else {
      throw "$currentPath exists but is not a junction/symlink. Refusing to overwrite."
    }
  }
  New-Item -ItemType Junction -Path $currentPath -Target $releaseDir | Out-Null
}

# Cleanup old releases
$releases = Get-ChildItem $releasesDir | Sort-Object Name -Descending
if ($releases.Count -gt $Keep) {
  $toDelete = $releases | Select-Object -Skip $Keep
  foreach ($d in $toDelete) {
    Remove-Item $d.FullName -Recurse -Force
  }
}

Write-Output "✅ Deployed release: $releaseDir"
if (-not $NoCurrent) { Write-Output "✅ current -> $releaseDir" }
Write-Output "✅ dashboard link: dist\\$DashboardName -> $DashboardPath"
