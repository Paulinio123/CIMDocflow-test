@echo off
echo =====================================
echo  CIM Docflow - Step by Step Check
echo =====================================
echo.

cd /d "%~dp0"
echo Working directory: %CD%
pause

echo.
echo Checking Administrator privileges...
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ERROR: NOT running as Administrator
    echo Right-click this file and select "Run as administrator"
    pause
    exit /b 1
)
echo SUCCESS: Running as Administrator
pause

echo.
echo Checking Node.js...
node --version
if errorlevel 1 (
    echo ERROR: Node.js not found
    pause
    exit /b 1
)
echo SUCCESS: Node.js found
pause

echo.
echo Checking if services directory exists...
if exist "services" (
    echo SUCCESS: services directory exists
) else (
    echo ERROR: services directory NOT found
    echo You must run this from the project root directory
    pause
    exit /b 1
)
pause

echo.
echo Checking if scripts directory exists...
if exist "scripts" (
    echo SUCCESS: scripts directory exists
) else (
    echo ERROR: scripts directory NOT found
    pause
    exit /b 1
)
pause

echo.
echo Installing node-windows...
npm install node-windows
echo npm install exit code: %errorlevel%
pause

echo.
echo Testing node-windows...
node -e "console.log('Testing node-windows...'); const Service = require('node-windows').Service; console.log('SUCCESS: node-windows works');"
echo node test exit code: %errorlevel%
pause

echo.
echo All checks completed!
pause