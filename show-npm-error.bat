@echo off
echo =====================================
echo  CIM Docflow - Show NPM Error
echo =====================================
echo.

cd /d "%~dp0"
echo Working directory: %CD%

echo.
echo Testing npm install with error capture...
npm install node-windows 2>error.log 1>output.log

echo.
echo Exit code: %errorlevel%

echo.
echo === OUTPUT LOG ===
type output.log 2>nul

echo.
echo === ERROR LOG ===
type error.log 2>nul

echo.
echo Log files created: output.log and error.log
echo Press any key to continue...
pause >nul

del output.log 2>nul
del error.log 2>nul