@echo off
echo =====================================
echo  CIM Docflow - Alternative Service Setup
echo =====================================
echo.

cd /d "%~dp0"

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Must run as Administrator
    pause
    exit /b 1
)

echo Running as Administrator
echo.

echo Creating Windows service using SC command directly...
echo.

REM Create File Monitor Service using SC command
echo Creating File Monitor service...
sc create "CIM Docflow File Monitor" ^
binPath= "node \"%CD%\scripts\file-monitor.cjs\"" ^
start= auto ^
DisplayName= "CIM Docflow File Monitor" ^
depend= ""

if errorlevel 1 (
    echo ERROR: Failed to create File Monitor service
) else (
    echo SUCCESS: File Monitor service created
)
pause

REM Create Export Service using SC command  
echo Creating Export service...
sc create "CIM Docflow Export" ^
binPath= "node \"%CD%\services\export-scheduler.cjs\"" ^
start= auto ^
DisplayName= "CIM Docflow Export" ^
depend= ""

if errorlevel 1 (
    echo ERROR: Failed to create Export service
) else (
    echo SUCCESS: Export service created
)
pause

echo.
echo Starting services...
sc start "CIM Docflow File Monitor"
sc start "CIM Docflow Export"

echo.
echo Checking service status...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

pause