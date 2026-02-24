@echo off
echo =====================================
echo  CIM Docflow - Service Diagnostic
echo =====================================
echo.

echo 🔍 Checking if services are installed...
sc query "CIM Docflow File Monitor" 2>nul
if errorlevel 1 (
    echo ❌ File Monitor service NOT installed
) else (
    echo ✅ File Monitor service found
)

sc query "CIM Docflow Export" 2>nul
if errorlevel 1 (
    echo ❌ Export service NOT installed
) else (
    echo ✅ Export service found
)

echo.
echo 🔍 Checking node-windows installation...
node -e "console.log('node-windows version:', require('node-windows/package.json').version)" 2>nul
if errorlevel 1 (
    echo ❌ node-windows not installed
    echo Installing node-windows...
    npm install node-windows
) else (
    echo ✅ node-windows is installed
)

echo.
echo 🔍 Checking service files...
if exist "services\file-monitor-service.cjs" (
    echo ✅ File monitor service script exists
) else (
    echo ❌ File monitor service script missing
)

if exist "services\export-service.cjs" (
    echo ✅ Export service script exists
) else (
    echo ❌ Export service script missing
)

echo.
echo 🔍 Testing service installation manually...
echo Installing File Monitor service...
node services\file-monitor-service.cjs
echo.
echo Installing Export service...
node services\export-service.cjs

echo.
echo 🔍 Final service check...
sc query "CIM Docflow File Monitor"
echo.
sc query "CIM Docflow Export"

pause