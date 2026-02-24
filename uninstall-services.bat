@echo off
echo =====================================
echo  CIM Docflow - Service Uninstallation
echo =====================================
echo.

REM Change to the script directory first
cd /d "%~dp0"
echo 📁 Working directory: %CD%

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ This script must be run as Administrator
    echo Right-click and select "Run as administrator"
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Running as Administrator
echo ✅ Node.js detected
echo.

echo 🛑 Uninstalling CIM Docflow File Monitor service...
node services\uninstall-file-monitor.cjs
if errorlevel 1 (
    echo ⚠️  File Monitor service may not have been installed
)

echo.
echo 🛑 Uninstalling CIM Docflow Export service...
node services\uninstall-export.cjs
if errorlevel 1 (
    echo ⚠️  Export service may not have been installed
)

echo.
echo =====================================
echo ✅ Service uninstallation completed!
echo =====================================
echo.
echo All CIM Docflow services have been removed.
echo.
pause