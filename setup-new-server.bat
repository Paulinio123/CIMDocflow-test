@echo off
echo =====================================
echo  CIM Docflow - New Server Setup
echo =====================================
echo.
echo This script will set up the complete application on this server
echo.




REM Change to script directory
cd /d "%~dp0"
echo Current directory: %CD%
echo.




REM Check for admin privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ This script requires administrator privileges
    echo Please right-click and select "Run as Administrator"
    echo.
    pause
    exit /b 1
)








REM Install dependencies
echo [Step 2/6] Installing dependencies...
echo This may take a few minutes...
echo.
call npm install
if %errorlevel% neq 0 (
    echo.
    echo ❌ Failed to install dependencies
    echo Error code: %errorlevel%
    echo.
    echo Possible solutions:
    echo - Check internet connection
    echo - Try running: npm cache clean --force
    echo - Delete node_modules folder and try again
    echo.
    pause
    exit /b 1
)
echo.
echo ✅ Dependencies installed
echo.




REM Check configuration
echo [Step 3/6] Checking configuration...
if not exist "export-settings.json" (
    echo ⚠️  Warning: export-settings.json not found
    echo Creating production configuration file...
    (
        echo {
        echo   "exportFolder": "C:\\DocflowOut",
        echo   "supabase": {
        echo     "url": "https://zlfrslthrfhvmuletyil.supabase.co",
        echo     "anonKey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsZnJzbHRocmZodm11bGV0eWlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTU2ODIsImV4cCI6MjA2ODIzMTY4Mn0.kFi6JPyGN3zvj7IvEFjD0Z_qoVsySITb2HqFwESt7jE"
        echo   },
        echo   "exportApiUrl": "https://zlfrslthrfhvmuletyil.supabase.co/functions/v1/export-completed-documents"
        echo }
    ) > export-settings.json
    echo ✅ Created export-settings.json with production Supabase settings
) else (
    echo ✅ Configuration file exists
)
echo.




REM Build frontend
echo [Step 4/6] Building frontend...
echo This may take a few minutes...
echo.
call npm run build
if %errorlevel% neq 0 (
    echo.
    echo ❌ Failed to build frontend
    echo Error code: %errorlevel%
    echo.
    echo Check the error messages above for details
    echo.
    pause
    exit /b 1
)
echo.
echo ✅ Frontend built successfully
echo.




REM Create export folder
echo [Step 5/6] Creating export folder...
if not exist "C:\DocflowOut" (
    mkdir "C:\DocflowOut"
    echo ✅ Created export folder: C:\DocflowOut
) else (
    echo ✅ Export folder already exists
)
echo.




REM Install Windows service
echo [Step 6/6] Installing Windows service...
echo.
node services\install-export.cjs
if %errorlevel% neq 0 (
    echo.
    echo ❌ Failed to install Windows service
    echo Error code: %errorlevel%
    echo.
    echo Make sure you ran this script as Administrator
    echo.
    pause
    exit /b 1
)
echo.




echo.




echo =====================================
echo ✅ Setup Complete!
echo =====================================
echo.
echo Next steps:
echo.
echo 1. Frontend built in 'dist' folder - deploy to your web server
echo 2. Windows service "CIM Docflow Export" is running
echo 3. Exports will run every 5 minutes automatically
echo.
echo To verify service:
echo - Press Win + R, type: services.msc
echo - Look for "CIM Docflow Export"
echo.
echo To start frontend in development mode:
echo - Run: npm run dev
echo - Access at: http://localhost:8080
echo.
echo Configuration file: export-settings.json
echo Export folder: C:\DocflowOut
echo.
pause
