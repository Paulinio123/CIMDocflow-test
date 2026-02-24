@echo off
setlocal ENABLEDELAYEDEXPANSION

echo =====================================
echo  CIM Docflow - Export to Docflowuit
echo =====================================
echo.

REM Set working dir to the folder of this .bat (important for services)
cd /d "%~dp0"

REM Optional: hard-code Node path if needed
set "NODE_EXE=C:\Program Files\nodejs\node.exe"

REM Verify Node
"%NODE_EXE%" --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js not found at "%NODE_EXE%"
    exit /b 1
)
echo ✅ Node.js detected
echo.

REM Verify export script
if not exist "export-to-docflowuit.js" (
    echo ❌ export-to-docflowuit.js not found in "%cd%"
    exit /b 1
)

echo 🚀 Running export script...
echo.

"%NODE_EXE%" "%cd%\export-to-docflowuit.js"
set "ERR=%ERRORLEVEL%"

echo.
echo =====================================
if "%ERR%"=="0" (
  echo ✅ Export process completed
) else (
  echo ❌ Export process failed with code %ERR%
)
echo =====================================

exit /b %ERR%
