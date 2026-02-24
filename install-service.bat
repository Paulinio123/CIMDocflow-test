@echo off
echo =====================================
echo  CIM Docflow - Install Windows Service
echo =====================================
echo.

REM Check for admin privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ This script requires administrator privileges
    echo Please run as Administrator
    echo.
    pause
    exit /b 1
)

echo ✅ Running with administrator privileges
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js detected
echo.

echo 🚀 Installing Windows service...
echo.

REM Install the service
node services/install-export.cjs

echo.
echo =====================================
echo Installation completed
echo =====================================
echo.
echo The service is now running in the background
echo Check Windows Services (services.msc) to verify
echo.
pause
