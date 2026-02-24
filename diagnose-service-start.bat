@echo off
echo =====================================
echo  CIM Docflow - Service Start Diagnosis
echo =====================================
echo.

echo Checking service status...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

echo.
echo Checking Windows Event Log for service errors...
wevtutil qe System /c:10 /rd:true /f:text /q:"*[System[Provider[@Name='Service Control Manager'] and (EventID=7000 or EventID=7001 or EventID=7023 or EventID=7024)]]" | findstr /i "CIM"

echo.
echo Trying to start services manually...
echo Starting File Monitor...
sc start "CIM Docflow File Monitor"
echo Start result: %errorlevel%

echo.
echo Starting Export service...
sc start "CIM Docflow Export"
echo Start result: %errorlevel%

echo.
echo Testing if Node.js can run the scripts directly...
echo Testing file-monitor.cjs...
node scripts\file-monitor.cjs &
timeout /t 3 /nobreak >nul
taskkill /f /im node.exe >nul 2>&1

echo.
echo Testing export-scheduler.cjs...
node services\export-scheduler.cjs &
timeout /t 3 /nobreak >nul
taskkill /f /im node.exe >nul 2>&1

echo.
echo Diagnosis complete.
pause