@echo off
echo =====================================
echo  CIM Docflow - Service Installation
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

REM Check if services directory exists
if not exist "services" (
    echo ❌ Services directory not found in current location
    echo Please run this script from the project root directory
    echo Current directory: %CD%
    pause
    exit /b 1
)

REM Install node-windows dependency
echo 📦 Installing node-windows dependency...
npm install node-windows
if errorlevel 1 (
    echo ❌ Failed to install node-windows
    pause
    exit /b 1
)

REM Check if required service files exist
if not exist "services\file-monitor-service.cjs" (
    echo ❌ File monitor service script not found
    echo Expected: %CD%\services\file-monitor-service.cjs
    pause
    exit /b 1
)

if not exist "services\export-service.cjs" (
    echo ❌ Export service script not found
    echo Expected: %CD%\services\export-service.cjs
    pause
    exit /b 1
)

echo 📦 Installing CIM Docflow File Monitor service...
node services\file-monitor-service.cjs
if errorlevel 1 (
    echo ❌ Failed to install File Monitor service
    pause
    exit /b 1
)

echo.
echo 📦 Installing CIM Docflow Export service...
node services\export-service.cjs
if errorlevel 1 (
    echo ❌ Failed to install Export service
    pause
    exit /b 1
)

echo.
echo =====================================
echo ✅ All services installed successfully!
echo =====================================
echo.
echo Services installed:
echo   - CIM Docflow File Monitor
echo   - CIM Docflow Export (runs every 5 minutes)
echo.
echo You can manage these services through:
echo   - Windows Services (services.msc)
echo   - Task Manager ^> Services tab
echo.
echo To uninstall services, run: uninstall-services.bat
echo.
pause