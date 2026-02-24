# CIM Docflow - Windows Services Installation Guide

This guide explains how to install the CIM Docflow import and export services on a new customer server.

---

## Prerequisites

Before installation, ensure the following:

1. **Windows Server** (2016 or newer recommended)
2. **Administrator access** to the server
3. **Node.js** installed (version 18 or newer)
   - Download from: https://nodejs.org/
   - During installation, check "Add to PATH"
4. **Internet connection** (for downloading dependencies)

### Verify Node.js Installation

Open Command Prompt and run:
```cmd
node --version
npm --version
```
Both commands should return version numbers.

---

## Installation Steps

### Step 1: Copy Project Files

Copy the entire CIM Docflow project folder to the customer server, for example:
```
C:\CIMDocflow\
```

### Step 2: Run Setup Script

1. Open the project folder in File Explorer
2. **Right-click** on `setup-new-server.bat`
3. Select **"Run as Administrator"**
4. Wait for the installation to complete (this may take several minutes)

The script will:
- Install all dependencies
- Create the configuration file
- Build the frontend
- Create the export folder (`C:\DocflowOut`)
- Install and start the Windows service

### Step 3: Verify Installation

1. Press `Win + R`
2. Type `services.msc` and press Enter
3. Look for **"CIM Docflow Export"** in the list
4. Status should show **"Running"**

---

## Configuration

### Export Settings

Edit `export-settings.json` in the project root:

```json
{
  "exportFolder": "C:\\DocflowOut",
  "supabase": {
    "url": "https://zlfrslthrfhvmuletyil.supabase.co",
    "anonKey": "your-anon-key-here"
  },
  "exportApiUrl": "https://zlfrslthrfhvmuletyil.supabase.co/functions/v1/export-completed-documents"
}
```

| Setting | Description |
|---------|-------------|
| `exportFolder` | Local folder where exported documents are saved |
| `supabase.url` | Supabase project URL (do not change) |
| `supabase.anonKey` | Supabase anonymous key (do not change) |
| `exportApiUrl` | Export API endpoint (do not change) |

### Export Interval

Default: Every 5 minutes

To change the interval, edit `services/export-scheduler.cjs` line 8:
```javascript
const EXPORT_INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds
```

Examples:
- 1 minute: `1 * 60 * 1000`
- 10 minutes: `10 * 60 * 1000`
- 30 minutes: `30 * 60 * 1000`

After changing, restart the service (see Service Management below).

---

## Service Management

### Using Windows Services Manager

1. Press `Win + R` → type `services.msc` → Enter
2. Find **"CIM Docflow Export"**
3. Right-click for options:
   - **Start** - Start the service
   - **Stop** - Stop the service
   - **Restart** - Restart after configuration changes

### Using Command Line (as Administrator)

```cmd
# Check service status
sc query "CIM Docflow Export"

# Start service
net start "CIM Docflow Export"

# Stop service
net stop "CIM Docflow Export"

# Restart service
net stop "CIM Docflow Export" && net start "CIM Docflow Export"
```

---

## Export Folder Structure

After documents are exported, they appear in:

```
C:\DocflowOut\
├── [DocumentName]\
│   ├── document.xml
│   └── document.pdf
├── Processed\
│   └── [completed exports]
└── Errors\
    └── [failed exports]
```

---

## Manual Export

To run a one-time export without waiting for the scheduled interval:

1. Double-click `export-documents.bat` in the project folder
2. A command window will show the export progress

---

## Uninstallation

To remove the service:

1. **Right-click** on `uninstall-service.bat`
2. Select **"Run as Administrator"**
3. The service will be stopped and removed

---

## Troubleshooting

### Service Won't Start

1. **Check Node.js**: Run `node --version` in Command Prompt
2. **Check configuration**: Ensure `export-settings.json` exists and is valid JSON
3. **Check permissions**: Run installation as Administrator
4. **Check logs**: See Windows Event Viewer (below)

### Exports Not Working

1. **Check network**: Verify internet connection
2. **Check folder permissions**: Ensure the export folder is writable
3. **Test manually**: Run `export-documents.bat` to see error messages
4. **Check Supabase**: Verify the API URL is accessible

### Viewing Logs

1. Press `Win + R` → type `eventvwr.msc` → Enter
2. Navigate to: **Windows Logs → Application**
3. Filter by Source: **"CIM Docflow Export"**

### Common Errors

| Error | Solution |
|-------|----------|
| "Node.js not found" | Install Node.js and restart |
| "Access denied" | Run as Administrator |
| "Network error" | Check internet connection |
| "Invalid JSON" | Fix syntax in `export-settings.json` |

---

## Support

For technical support, contact your CIM Docflow administrator.

---

## Quick Reference

| Action | Command/File |
|--------|--------------|
| Install everything | `setup-new-server.bat` (Run as Admin) |
| Manual export | `export-documents.bat` |
| Uninstall service | `uninstall-service.bat` (Run as Admin) |
| Configuration | `export-settings.json` |
| Export folder | `C:\DocflowOut` |
| Service name | "CIM Docflow Export" |
