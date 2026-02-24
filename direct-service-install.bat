@echo off
echo =====================================
echo  CIM Docflow - Direct Service Install
echo =====================================
echo.

cd /d "%~dp0"

REM Check administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Must run as Administrator
    echo Right-click and select "Run as administrator"
    pause
    exit /b 1
)

echo SUCCESS: Running as Administrator
echo.

REM Delete any existing services
echo Removing any existing services...
sc stop "CIM Docflow File Monitor" >nul 2>&1
sc stop "CIM Docflow Export" >nul 2>&1
sc delete "CIM Docflow File Monitor" >nul 2>&1
sc delete "CIM Docflow Export" >nul 2>&1

echo.
echo Creating File Monitor service...
sc create "CIM Docflow File Monitor" binPath= "\"C:\Program Files\nodejs\node.exe\" \"%CD%\scripts\file-monitor.cjs\"" start= auto DisplayName= "CIM Docflow File Monitor"

if errorlevel 1 (
    echo ERROR: Failed to create File Monitor service
    pause
) else (
    echo SUCCESS: File Monitor service created
)

echo.
echo Creating Export service...
sc create "CIM Docflow Export" binPath= "\"C:\Program Files\nodejs\node.exe\" \"%CD%\services\export-scheduler.cjs\"" start= auto DisplayName= "CIM Docflow Export"

if errorlevel 1 (
    echo ERROR: Failed to create Export service
    pause
) else (
    echo SUCCESS: Export service created
)

echo.
echo Starting services...
sc start "CIM Docflow File Monitor"
echo File Monitor start result: %errorlevel%

sc start "CIM Docflow Export"
echo Export start result: %errorlevel%

echo.
echo Final status check...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

echo.
echo Installation completed!
pause