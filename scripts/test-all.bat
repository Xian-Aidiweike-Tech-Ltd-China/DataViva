@echo off
REM Comprehensive Test Suite Runner (Windows)
REM 
REM Runs all test suites for the visualization platform
REM
REM Usage:
REM   scripts\test-all.bat [options]

setlocal enabledelayedexpansion

set RUN_UNIT=1
set RUN_INTEGRATION=1
set RUN_TOOLS=1
set RUN_PLUGINS=1
set RUN_COVERAGE=0

REM Parse arguments
:parse_args
if "%~1"=="" goto :end_parse
if "%~1"=="--unit" (
    set RUN_UNIT=1
    set RUN_INTEGRATION=0
    set RUN_TOOLS=0
    set RUN_PLUGINS=0
    shift
    goto :parse_args
)
if "%~1"=="--tools" (
    set RUN_UNIT=0
    set RUN_INTEGRATION=0
    set RUN_TOOLS=1
    set RUN_PLUGINS=0
    shift
    goto :parse_args
)
if "%~1"=="--plugins" (
    set RUN_UNIT=0
    set RUN_INTEGRATION=0
    set RUN_TOOLS=0
    set RUN_PLUGINS=1
    shift
    goto :parse_args
)
if "%~1"=="--coverage" (
    set RUN_COVERAGE=1
    shift
    goto :parse_args
)
if "%~1"=="--help" (
    echo Usage: %~nx0 [options]
    echo.
    echo Options:
    echo   --unit           Run only unit tests
    echo   --tools          Run only tool tests
    echo   --plugins        Run only plugin tests
    echo   --coverage       Generate coverage report
    echo   --help           Show this help message
    exit /b 0
)
echo Unknown option: %~1
exit /b 1

:end_parse

REM Change to project root
cd /d "%~dp0.."

echo ╔════════════════════════════════════════════════════════════════════════════════╗
echo ║                    COMPREHENSIVE TEST SUITE RUNNER                            ║
echo ╚════════════════════════════════════════════════════════════════════════════════╝
echo.

set TOTAL_TESTS=0
set PASSED_TESTS=0
set FAILED_TESTS=0

REM 1. Type Checking
echo 📋 Step 1: Type Checking
call yarn type-check
if errorlevel 1 (
    set /a FAILED_TESTS+=1
    goto :summary
) else (
    set /a PASSED_TESTS+=1
)
set /a TOTAL_TESTS+=1
echo.

REM 2. Unit Tests
if !RUN_UNIT!==1 (
    echo 📋 Step 2: Unit Tests
    if !RUN_COVERAGE!==1 (
        call yarn test:coverage
    ) else (
        call yarn test
    )
    if errorlevel 1 (
        set /a FAILED_TESTS+=1
    ) else (
        set /a PASSED_TESTS+=1
    )
    set /a TOTAL_TESTS+=1
    echo.
)

REM 3. Plugin Validation
if !RUN_PLUGINS!==1 (
    echo 📋 Step 3: Plugin Validation
    call yarn validate-plugins
    if errorlevel 1 (
        set /a FAILED_TESTS+=1
    ) else (
        set /a PASSED_TESTS+=1
    )
    set /a TOTAL_TESTS+=1
    echo.
)

REM 4. Tool Tests
if !RUN_TOOLS!==1 (
    echo 📋 Step 4: Plugin Management Tools
    call yarn validate-plugins
    if errorlevel 1 set /a FAILED_TESTS+=1
    if not errorlevel 1 set /a PASSED_TESTS+=1
    set /a TOTAL_TESTS+=1
    echo.
)

REM Summary
:summary
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo 📊 TEST SUMMARY
echo ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
echo.
echo Total Test Suites: !TOTAL_TESTS!
echo ✅ Passed: !PASSED_TESTS!
if !FAILED_TESTS! gtr 0 (
    echo ❌ Failed: !FAILED_TESTS!
    exit /b 1
) else (
    echo ✅ All tests passed!
    exit /b 0
)

