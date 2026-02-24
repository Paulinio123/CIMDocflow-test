@echo off
echo =====================================
echo  CIM Docflow - Fix and Reinstall Services
echo =====================================
echo.

REM Change to the script directory first
cd /d "%~dp0"

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ This script must be run as Administrator
    echo Right-click and select "Run as administrator"
    pause
    exit /b 1
)

echo ✅ Running as Administrator
echo.

echo 🛑 Stopping any existing services...
sc stop "CIM Docflow File Monitor" >nul 2>&1
sc stop "CIM Docflow Export" >nul 2>&1

echo 🗑️ Uninstalling any existing services...
if exist "services\uninstall-file-monitor.cjs" (
    node services\uninstall-file-monitor.cjs >nul 2>&1
)
if exist "services\uninstall-export.cjs" (
    node services\uninstall-export.cjs >nul 2>&1
)

echo ⏳ Waiting for cleanup...
timeout /t 3 /nobreak >nul

echo 📦 Installing dependencies...
npm install node-windows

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
echo ✅ Services installation completed!
echo.
echo 🔍 Checking service status...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

echo.
echo =====================================
echo ✅ All services installed successfully!
echo =====================================
pause