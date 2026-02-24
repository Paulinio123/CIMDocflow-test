@echo off
echo =====================================
echo  CIM Docflow - Uninstall Windows Service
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

echo 🛑 Uninstalling Windows service...
echo.

REM Uninstall the service
node services/uninstall-export.cjs

echo.
echo =====================================
echo Uninstallation completed
echo =====================================
pause
