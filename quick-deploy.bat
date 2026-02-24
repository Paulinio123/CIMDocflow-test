@echo off
echo =====================================
echo  CIM Docflow - Quick Deploy
echo =====================================
echo.
echo This script rebuilds and restarts everything
echo.

cd /d "%~dp0"

REM Check admin
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Run as Administrator
    pause
    exit /b 1
)

echo ✅ Administrator privileges confirmed
echo.

REM Stop service
echo 🛑 Stopping Windows service...
sc stop "CIM Docflow Export" >nul 2>&1
timeout /t 3 /nobreak >nul

REM Install dependencies
echo 📦 Installing/updating dependencies...
call npm install
if errorlevel 1 (
    echo ❌ Dependency installation failed
    pause
    exit /b 1
)

REM Build frontend
echo 🔨 Building frontend...
call npm run build
if errorlevel 1 (
    echo ❌ Build failed
    pause
    exit /b 1
)

REM Start service
echo ▶️ Starting Windows service...
sc start "CIM Docflow Export"
if errorlevel 1 (
    echo ⚠️  Service start had issues, check services.msc
) else (
    echo ✅ Service started
)

echo.
echo =====================================
echo ✅ Deployment Complete!
echo =====================================
echo.
echo - Frontend rebuilt in 'dist' folder
echo - Windows service restarted
echo - Exports running every 5 minutes
echo.
echo Verify service: services.msc
echo.
pause
