@echo off
setlocal enabledelayedexpansion

REM Usage:
REM   scripts\deploy-artifacts.bat --target C:\dataviva --artifacts C:\build\dataviva --dashboard-path C:\data\dashboards [--dashboard-name foo] [--keep 5] [--no-current]

set TARGET=
set ARTIFACTS=
set DASHBOARD_PATH=
set DASHBOARD_NAME=
set KEEP=5
set NO_CURRENT=0

:parse
if "%~1"=="" goto after_parse
set ARG=%~1
if "%ARG:~0,2%"=="--" (
  for /f "tokens=1,2 delims==" %%a in ("%ARG%") do (
    set KEY=%%a
    set VAL=%%b
  )
  if /I "!KEY!"=="--target" set TARGET=!VAL!
  if /I "!KEY!"=="--artifacts" set ARTIFACTS=!VAL!
  if /I "!KEY!"=="--dashboard-path" set DASHBOARD_PATH=!VAL!
  if /I "!KEY!"=="--dashboard-name" set DASHBOARD_NAME=!VAL!
  if /I "!KEY!"=="--keep" set KEEP=!VAL!
  if /I "!KEY!"=="--no-current" set NO_CURRENT=1
) else (
  echo ❌ Unknown arg: %ARG%
  goto usage
)
shift
goto parse

:usage
echo Usage:
echo   scripts\deploy-artifacts.bat --target C:\dataviva --artifacts C:\build\dataviva --dashboard-path C:\data\dashboards [--dashboard-name foo] [--keep 5] [--no-current]
exit /b 1

:after_parse
if "%TARGET%"=="" goto usage
if "%ARTIFACTS%"=="" goto usage
if "%DASHBOARD_PATH%"=="" goto usage

if not exist "%ARTIFACTS%" (
  echo ❌ Artifacts directory not found: %ARTIFACTS%
  exit /b 1
)
if not exist "%ARTIFACTS%\dist" (
  echo ❌ Expected dist\ under artifacts directory: %ARTIFACTS%
  exit /b 1
)
if not exist "%DASHBOARD_PATH%" (
  echo ❌ Dashboard directory not found: %DASHBOARD_PATH%
  exit /b 1
)

for /f "tokens=*" %%i in ("%date%") do set _DATE=%%i
for /f "tokens=*" %%i in ("%time%") do set _TIME=%%i
set _TIME=%_TIME: =0%
set TIMESTAMP=%DATE:~0,4%%DATE:~5,2%%DATE:~8,2%-%_TIME:~0,2%%_TIME:~3,2%%_TIME:~6,2%

if "%DASHBOARD_NAME%"=="" (
  for %%F in ("%DASHBOARD_PATH%") do set DASHBOARD_NAME=%%~nxF
)

set RELEASES_DIR=%TARGET%\releases
set RELEASE_DIR=%RELEASES_DIR%\%TIMESTAMP%

if not exist "%TARGET%" mkdir "%TARGET%" >nul
if not exist "%RELEASES_DIR%" mkdir "%RELEASES_DIR%" >nul
mkdir "%RELEASE_DIR%" >nul

REM Copy dist
mkdir "%RELEASE_DIR%\dist" >nul
robocopy "%ARTIFACTS%\dist" "%RELEASE_DIR%\dist" /MIR /NFL /NDL /NJH /NJS >nul

REM Copy public if present
mkdir "%RELEASE_DIR%\dist" >nul
if exist "%ARTIFACTS%\public" (
  robocopy "%ARTIFACTS%\public" "%RELEASE_DIR%\dist" /MIR /NFL /NDL /NJH /NJS >nul
)

REM Copy server if present
if exist "%ARTIFACTS%\server" (
  mkdir "%RELEASE_DIR%\server" >nul
  robocopy "%ARTIFACTS%\server" "%RELEASE_DIR%\server" /MIR /NFL /NDL /NJH /NJS >nul
)

REM Create dashboard junction under dist
set LINK_PATH=%RELEASE_DIR%\dist\%DASHBOARD_NAME%
if exist "%LINK_PATH%" (
  rmdir "%LINK_PATH%" >nul 2>&1
)
mklink /J "%LINK_PATH%" "%DASHBOARD_PATH%" >nul
if errorlevel 1 (
  echo ❌ Failed to create junction: %LINK_PATH% -> %DASHBOARD_PATH%
  echo    Tip: junction requires same drive; otherwise use Developer Mode/admin + symlink.
  exit /b 1
)

REM Update current
if %NO_CURRENT%==0 (
  set CURRENT_PATH=%TARGET%\current
  if exist "%CURRENT_PATH%" (
    rmdir "%CURRENT_PATH%" >nul 2>&1
  )
  mklink /J "%CURRENT_PATH%" "%RELEASE_DIR%" >nul
  if errorlevel 1 (
    echo ❌ Failed to create current junction: %CURRENT_PATH% -> %RELEASE_DIR%
    exit /b 1
  )
)

echo ✅ Deployed release: %RELEASE_DIR%
if %NO_CURRENT%==0 echo ✅ current -> %RELEASE_DIR%
echo ✅ dashboard link: dist\%DASHBOARD_NAME% -> %DASHBOARD_PATH%
endlocal
