@echo off
setlocal enabledelayedexpansion

if "%1"=="--help" goto :usage
if "%1"=="-h" goto :usage

set "TARGET="
set "ARTIFACTS="
set "DASHBOARD_PATH="
set "DASHBOARD_NAME="
set "MODELS_PATH="
set "KEEP=5"
set "NO_CURRENT=false"

:parse_args
if "%1"=="" goto :validate_args
if "%1"=="--target" (
    set "TARGET=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--artifacts" (
    set "ARTIFACTS=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--dashboard-path" (
    set "DASHBOARD_PATH=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--dashboard-name" (
    set "DASHBOARD_NAME=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--models-path" (
    set "MODELS_PATH=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--keep" (
    set "KEEP=%2"
    shift
    shift
    goto :parse_args
)
if "%1"=="--no-current" (
    set "NO_CURRENT=true"
    shift
    goto :parse_args
)
echo ❌ Unknown option: %1
goto :usage

:validate_args
if not defined TARGET (
    echo ❌ Missing target directory.
    goto :usage
)
if not defined ARTIFACTS (
    echo ❌ Missing artifacts directory.
    goto :usage
)
if not defined DASHBOARD_PATH (
    echo ❌ Missing dashboard path.
    goto :usage
)

rem Validate models path if provided
if defined MODELS_PATH (
    if not exist "%MODELS_PATH%" (
        echo ❌ Models directory not found: %MODELS_PATH%
        exit /b 1
    )
    echo ℹ️  Using external models directory: %MODELS_PATH%
)

if not exist "%ARTIFACTS%" (
    echo ❌ Artifacts directory not found: %ARTIFACTS%
    exit /b 1
)

if not exist "%DASHBOARD_PATH%" (
    echo ❌ Dashboard directory not found: %DASHBOARD_PATH%
    exit /b 1
)

if not defined DASHBOARD_NAME (
    for %%i in ("%DASHBOARD_PATH%") do set "DASHBOARD_NAME=%%~nxi"
)

rem Create target directory if it doesn't exist
if not exist "%TARGET%" (
    echo ℹ️  Creating target directory: %TARGET%
    mkdir "%TARGET%" || (
        echo ❌ Failed to create target directory: %TARGET%
        exit /b 1
    )
)

rem Get timestamp
for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "TIMESTAMP=%dt:~0,8%-%dt:~8,6%"

set "RELEASES_DIR=%TARGET%\releases"
set "RELEASE_DIR=%RELEASES_DIR%\%TIMESTAMP%"
set "SHARED_DIR=%TARGET%\shared"

mkdir "%RELEASE_DIR%" 2>nul
mkdir "%RELEASES_DIR%" 2>nul
mkdir "%SHARED_DIR%" 2>nul

rem Copy dist folder
if exist "%ARTIFACTS%\dist" (
    mkdir "%RELEASE_DIR%\dist" 2>nul
    xcopy /E /I /Y "%ARTIFACTS%\dist\*" "%RELEASE_DIR%\dist\" >nul
) else (
    echo ❌ Expected dist\ under artifacts directory: %ARTIFACTS%
    exit /b 1
)

rem Copy public folder if exists
if exist "%ARTIFACTS%\public" (
    mkdir "%RELEASE_DIR%\dist" 2>nul
    xcopy /E /I /Y "%ARTIFACTS%\public\*" "%RELEASE_DIR%\dist\" >nul
) else (
    mkdir "%RELEASE_DIR%\dist" 2>nul
)

rem Copy server folder if exists
if exist "%ARTIFACTS%\server" (
    mkdir "%RELEASE_DIR%\server" 2>nul
    xcopy /E /I /Y "%ARTIFACTS%\server\*" "%RELEASE_DIR%\server\" >nul
)

rem Create dashboard symlink
set "LINK_PATH=%RELEASE_DIR%\dist\dashboard-json"

if exist "%LINK_PATH%" (
    if exist "%LINK_PATH%\" (
        echo ❌ %LINK_PATH% exists but is not a symlink. Refusing to overwrite.
        exit /b 1
    ) else (
        del "%LINK_PATH%" >nul 2>&1
    )
)

mklink /D "%LINK_PATH%" "%DASHBOARD_PATH%" >nul 2>&1
if errorlevel 1 (
    echo ❌ Failed to create dashboard symlink. Run as Administrator?
    exit /b 1
)

rem Create models symlink if models path is provided
if defined MODELS_PATH (
    set "MODELS_LINK_PATH=%RELEASE_DIR%\dist\models"
    
    if exist "%MODELS_LINK_PATH%" (
        if exist "%MODELS_LINK_PATH%\" (
            echo ❌ %MODELS_LINK_PATH% exists but is not a symlink. Refusing to overwrite.
            exit /b 1
        ) else (
            del "%MODELS_LINK_PATH%" >nul 2>&1
        )
    )
    
    mklink /D "%MODELS_LINK_PATH%" "%MODELS_PATH%" >nul 2>&1
    if errorlevel 1 (
        echo ❌ Failed to create models symlink. Run as Administrator?
        exit /b 1
    ) else (
        echo ✅ Created models symlink: %MODELS_LINK_PATH% -> %MODELS_PATH%
    )
)

rem Update current symlink
if "%NO_CURRENT%"=="false" (
    if exist "%TARGET%\current" del "%TARGET%\current" >nul 2>&1
    mklink /D "%TARGET%\current" "%RELEASE_DIR%" >nul 2>&1
)

rem Clean old releases (keep only KEEP number)
set /a COUNT=0
for /f %%i in ('dir /b /ad "%RELEASES_DIR%" 2^>nul ^| find /c /v ""') do set COUNT=%%i

if %COUNT% gtr %KEEP% (
    set /a TO_DELETE=%COUNT% - %KEEP%
    for /f "skip=%KEEP% delims=" %%d in ('dir /b /ad /o-d "%RELEASES_DIR%" 2^>nul') do (
        rmdir /s /q "%RELEASES_DIR%\%%d" >nul 2>&1
        set /a TO_DELETE-=1
        if !TO_DELETE! leq 0 goto :cleanup_done
    )
    :cleanup_done
)

echo ✅ Deployed release: %RELEASE_DIR%
if "%NO_CURRENT%"=="false" (
    echo ✅ current -> %RELEASE_DIR%
)
echo ✅ dashboard link: dist\%DASHBOARD_NAME% -> %DASHBOARD_PATH%
if defined MODELS_PATH (
    echo ✅ models link: dist\models -> %MODELS_PATH%
)
goto :end

:usage
echo Usage:
echo   %0 --target C:\dataviva --artifacts C:\path\to\build --dashboard-path C:\path\to\dashboard-json [--dashboard-name foo] [--models-path C:\models] [--keep 5]
echo.
echo Required:
echo   --target           Deployment root directory on this machine
echo   --artifacts        Directory containing built artifacts (expected dist\ at minimum)
echo   --dashboard-path   Dashboard JSON folder to link
echo.
echo Optional:
echo   --dashboard-name   Name under dist\ (default: basename(dashboard-path))
echo   --models-path      External models directory to symlink (default: none)
echo   --keep             How many releases to keep (default: 5)
echo   --no-current        Do not update current symlink
exit /b 1

:end
