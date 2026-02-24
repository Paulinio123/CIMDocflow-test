@echo off
echo =====================================
echo  CIM Docflow - Export Service Status
echo =====================================
echo.

echo 🔍 Checking export service status...
sc query "CIM Docflow Export"
echo.

echo 🔍 Checking if export service process is running...
tasklist /FI "IMAGENAME eq node.exe" /FO TABLE | findstr /I "node.exe"
echo.

echo 🔍 Recent Windows Event Log entries for the export service...
wevtutil qe Application /c:10 /rd:true /f:text /q:"*[System[Provider[@Name='CIM Docflow Export']]]"
echo.

echo 🔍 Testing export endpoint manually...
curl -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpsZnJzbHRocmZodm11bGV0eWlsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI2NTU2ODIsImV4cCI6MjA2ODIzMTY4Mn0.kFi6JPyGN3zvj7IvEFjD0Z_qoVsySITb2HqFwESt7jE" "https://localhost:51244/functions/v1/export-completed-documents?format=auto"

pause