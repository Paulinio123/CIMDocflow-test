@echo off
echo Starting File Monitor Service for Document Workflow
echo.
echo This service will monitor:
echo   Import: C:\DocflowIn
echo   Export: C:\DocflowOut
echo.
echo Press Ctrl+C to stop the service
echo.

REM Change to the script directory
cd /d "%~dp0"

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Run the file monitor service
node file-monitor.cjs

pause