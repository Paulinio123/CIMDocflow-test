# CIM Docflow Export - Windows Service

This document explains how to run the export process as a Windows service that runs automatically in the background.

## Installation

1. **Right-click** on `install-service.bat` and select **"Run as Administrator"**
2. The service will be installed and started automatically
3. Exports will run every 5 minutes in the background

## Verification

To verify the service is running:

1. Press `Win + R` and type `services.msc`
2. Look for **"CIM Docflow Export"** in the list
3. Status should show **"Running"**

## Configuration

Edit `export-settings.json` to configure:
- Export folder location
- Supabase connection details
- Export interval (default: 5 minutes)

To change the interval, edit `services/export-scheduler.cjs` line 8:
```javascript
const EXPORT_INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds
```

## Uninstallation

1. **Right-click** on `uninstall-service.bat` and select **"Run as Administrator"**
2. The service will be stopped and removed

## Manual Export

To run a one-time manual export (without the service):
- Double-click `export-documents.bat`

## Logs

Service logs can be viewed in:
- **Windows Event Viewer**: Windows Logs → Application
- Look for events from source **"CIM Docflow Export"**

## Troubleshooting

**Service won't start:**
- Ensure `export-settings.json` exists and is valid
- Check that Node.js is installed system-wide
- Verify file paths in configuration

**Exports not working:**
- Check Supabase connection in `export-settings.json`
- Verify the export folder exists and has write permissions
- Check Event Viewer for error messages

**Need to restart the service:**
1. Open `services.msc`
2. Right-click **"CIM Docflow Export"**
3. Click **"Restart"**
