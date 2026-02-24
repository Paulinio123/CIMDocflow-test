@echo off
echo =====================================
echo  CIM Docflow - Force Install Services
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

echo ✅ Running as Administrator
echo.

REM Force stop and delete any existing services
echo 🛑 Cleaning up any existing services...
sc stop "CIM Docflow File Monitor" >nul 2>&1
sc stop "CIM Docflow Export" >nul 2>&1
sc delete "CIM Docflow File Monitor" >nul 2>&1
sc delete "CIM Docflow Export" >nul 2>&1

echo ⏳ Waiting for cleanup...
timeout /t 3 /nobreak >nul

REM Install node-windows
echo 📦 Installing node-windows...
npm install node-windows
if errorlevel 1 (
    echo ❌ Failed to install node-windows
    pause
    exit /b 1
)

REM Install File Monitor Service
echo 📦 Installing File Monitor service...
node services\file-monitor-service.cjs
if errorlevel 1 (
    echo ❌ Failed to install File Monitor service
    echo Running diagnostics...
    node -e "const Service = require('node-windows').Service; console.log('node-windows loaded successfully');"
    pause
    exit /b 1
)

REM Wait a moment
timeout /t 2 /nobreak >nul

REM Install Export Service
echo 📦 Installing Export service...
node services\export-service.cjs
if errorlevel 1 (
    echo ❌ Failed to install Export service
    pause
    exit /b 1
)

echo.
echo 🔍 Verifying installations...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

echo.
echo =====================================
echo ✅ Service installation completed!
echo =====================================
pause