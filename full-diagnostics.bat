@echo off
echo =====================================
echo  CIM Docflow - Detailed Diagnostics
echo =====================================
echo.

cd /d "%~dp0"
echo 📁 Working directory: %CD%

echo.
echo 🔍 Step 1: Check Administrator privileges
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ❌ NOT running as Administrator
    pause
    exit /b 1
) else (
    echo ✅ Running as Administrator
)

echo.
echo 🔍 Step 2: Check Node.js
node --version
if errorlevel 1 (
    echo ❌ Node.js not found
    pause
    exit /b 1
) else (
    echo ✅ Node.js found
)

echo.
echo 🔍 Step 3: Check npm
npm --version
if errorlevel 1 (
    echo ❌ npm not found
    pause
    exit /b 1
) else (
    echo ✅ npm found
)

echo.
echo 🔍 Step 4: Install node-windows
npm install node-windows
echo Exit code: %errorlevel%

echo.
echo 🔍 Step 5: Test node-windows import
node -e "try { const Service = require('node-windows').Service; console.log('✅ node-windows loaded successfully'); } catch(e) { console.log('❌ Error loading node-windows:', e.message); process.exit(1); }"
echo Exit code: %errorlevel%

echo.
echo 🔍 Step 6: Check service files exist
if exist "scripts\file-monitor.cjs" (
    echo ✅ file-monitor.cjs exists
) else (
    echo ❌ file-monitor.cjs NOT found
)

if exist "services\export-scheduler.cjs" (
    echo ✅ export-scheduler.cjs exists
) else (
    echo ❌ export-scheduler.cjs NOT found
)

echo.
echo 🔍 Step 7: Test simple service creation
node -e "
const Service = require('node-windows').Service;
const path = require('path');
console.log('Creating service object...');
const svc = new Service({
  name: 'Test CIM Service',
  description: 'Test service',
  script: path.join(__dirname, 'scripts', 'file-monitor.cjs')
});
console.log('Service object created successfully');
console.log('Service exists:', svc.exists);
"
echo Exit code: %errorlevel%

echo.
echo 🔍 Step 8: Check existing services
sc query "CIM Docflow File Monitor" 2>nul
if errorlevel 1 (
    echo ❌ File Monitor service not found
) else (
    echo ✅ File Monitor service exists
)

sc query "CIM Docflow Export" 2>nul
if errorlevel 1 (
    echo ❌ Export service not found
) else (
    echo ✅ Export service exists
)

echo.
echo =====================================
echo Diagnostics completed!
echo =====================================
pause