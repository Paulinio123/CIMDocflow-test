@echo off
echo =====================================
echo  CIM Docflow - Simple Service Install
echo =====================================
echo.

cd /d "%~dp0"
echo 📁 Working directory: %CD%

REM Check Administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ Must run as Administrator
    pause
    exit /b 1
)

echo ✅ Running as Administrator

REM Install node-windows
echo 📦 Installing node-windows...
npm install node-windows

echo.
echo 📦 Installing File Monitor service...
node services\install-file-monitor.cjs

echo.
echo 📦 Installing Export service...
node services\install-export.cjs

echo.
echo 🔍 Checking installed services...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

echo.
echo =====================================
echo Installation completed!
echo =====================================
pause