@echo off
echo =====================================
echo  CIM Docflow - Manual npm Test
echo =====================================
echo.

cd /d "%~dp0"
echo Working directory: %CD%
pause

echo.
echo Testing npm directly...
npm --version
echo npm version exit code: %errorlevel%
pause

echo.
echo Testing npm install with verbose output...
npm install node-windows --verbose
echo npm install exit code: %errorlevel%
pause

echo.
echo If npm install failed, trying alternative methods...
echo.
echo Method 1: Clear npm cache and retry
npm cache clean --force
npm install node-windows
echo npm install after cache clean exit code: %errorlevel%
pause

echo.
echo Method 2: Install globally then link
npm install -g node-windows
npm link node-windows
echo global install exit code: %errorlevel%
pause

echo.
echo Testing if node-windows is available...
node -e "try { require('node-windows'); console.log('SUCCESS: node-windows found'); } catch(e) { console.log('ERROR: node-windows not found - ' + e.message); }"
pause

echo.
echo Complete!
pause