@echo off
echo =====================================
echo  CIM Docflow - Fixed Service Install
echo =====================================
echo.

cd /d "%~dp0"

REM Check administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: Must run as Administrator
    pause
    exit /b 1
)

echo Running as Administrator
echo.

REM Stop and delete existing services
echo Cleaning up existing services...
sc stop "CIM Docflow File Monitor" >nul 2>&1
sc stop "CIM Docflow Export" >nul 2>&1
sc delete "CIM Docflow File Monitor" >nul 2>&1
sc delete "CIM Docflow Export" >nul 2>&1

echo.
echo Finding Node.js path...
where node.exe
for /f "tokens=*" %%i in ('where node.exe') do set NODEJS_PATH=%%i
echo Node.js found at: %NODEJS_PATH%

echo.
echo Creating File Monitor service with corrected settings...
sc create "CIM Docflow File Monitor" ^
binPath= "\"%NODEJS_PATH%\" \"%CD%\scripts\file-monitor.cjs\"" ^
start= auto ^
DisplayName= "CIM Docflow File Monitor" ^
type= own ^
obj= "NT AUTHORITY\LocalService"

echo File Monitor service creation result: %errorlevel%

echo.
echo Creating Export service with corrected settings...
sc create "CIM Docflow Export" ^
binPath= "\"%NODEJS_PATH%\" \"%CD%\services\export-scheduler.cjs\"" ^
start= auto ^
DisplayName= "CIM Docflow Export" ^
type= own ^
obj= "NT AUTHORITY\LocalService"

echo Export service creation result: %errorlevel%

echo.
echo Configuring service recovery options...
sc failure "CIM Docflow File Monitor" reset= 0 actions= restart/60000/restart/60000/restart/60000
sc failure "CIM Docflow Export" reset= 0 actions= restart/60000/restart/60000/restart/60000

echo.
echo Starting services...
sc start "CIM Docflow File Monitor"
echo File Monitor start result: %errorlevel%

timeout /t 2 /nobreak >nul

sc start "CIM Docflow Export"
echo Export start result: %errorlevel%

echo.
echo Final service status...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

pause