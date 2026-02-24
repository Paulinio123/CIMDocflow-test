# CIM Docflow Windows Services

This document explains how to install and manage the CIM Docflow services that run automatically in the background on Windows Server.

## Overview

The CIM Docflow system includes two Windows services:

1. **CIM Docflow File Monitor** - Continuously monitors import directories for new files
2. **CIM Docflow Export** - Periodically exports completed documents (every 5 minutes)

## Installation

### Prerequisites

- Windows Server with Administrator privileges
- Node.js installed and available in PATH
- All project files in the correct directory structure

### Install Services

1. **Open Command Prompt as Administrator**
   - Right-click on Command Prompt and select "Run as administrator"

2. **Navigate to the project directory**
   ```cmd
   cd C:\path\to\your\project
   ```

3. **Run the installation script**
   ```cmd
   install-services.bat
   ```

The script will:
- Verify Administrator privileges
- Check Node.js installation
- Install both services
- Start the services automatically

## Service Management

### Using Windows Services Manager

1. Open Services Manager:
   - Press `Win + R`, type `services.msc`, press Enter
   - Or search for "Services" in the Start menu

2. Look for these services:
   - **CIM Docflow File Monitor**
   - **CIM Docflow Export**

3. You can:
   - Start/Stop services
   - Change startup type (Automatic/Manual/Disabled)
   - View service properties and logs

### Using Command Line

```cmd
# Start services
net start "CIM Docflow File Monitor"
net start "CIM Docflow Export"

# Stop services
net stop "CIM Docflow File Monitor"
net stop "CIM Docflow Export"

# Check service status
sc query "CIM Docflow File Monitor"
sc query "CIM Docflow Export"
```

## Uninstallation

To remove the services:

1. **Open Command Prompt as Administrator**
2. **Navigate to the project directory**
3. **Run the uninstallation script**
   ```cmd
   uninstall-services.bat
   ```

## Service Details

### File Monitor Service

- **Name**: CIM Docflow File Monitor
- **Description**: Monitors file directories for CIM Document Workflow import processing
- **Script**: `scripts/file-monitor.cjs`
- **Function**: Continuously watches import directories and processes new files

### Export Service

- **Name**: CIM Docflow Export
- **Description**: Exports completed documents from CIM Document Workflow to Docflowuit
- **Script**: `services/export-scheduler.js`
- **Function**: Runs export process every 5 minutes
- **Timeout**: 30 minutes per export operation

## Troubleshooting

### Service Won't Start

1. Check Windows Event Viewer:
   - Open Event Viewer
   - Navigate to Windows Logs > Application
   - Look for errors from the service

2. Verify file paths:
   - Ensure all script files exist
   - Check that Node.js is in the system PATH

3. Check permissions:
   - Services run under the Local System account
   - Ensure the service has access to required directories

### Export Service Issues

1. Check export configuration:
   - Verify `export-settings.json` exists and is valid
   - Check API endpoints are accessible

2. Monitor export logs:
   - Service logs are available in Windows Event Viewer
   - Check for export errors or timeouts

### File Monitor Issues

1. Check directory permissions:
   - Ensure service can read from import directories
   - Verify write access to processed/error directories

2. Check Supabase connection:
   - Verify API credentials in the file monitor script
   - Test network connectivity to Supabase

## Configuration

### Changing Export Interval

To change how often exports run:

1. Edit `services/export-scheduler.js`
2. Modify the `EXPORT_INTERVAL` constant (in milliseconds)
3. Uninstall and reinstall the export service

### Changing File Monitor Settings

1. Edit `scripts/file-monitor.cjs`
2. Modify the `CONFIG` object as needed
3. Restart the File Monitor service

## Logs and Monitoring

- Service logs are available in Windows Event Viewer
- Application logs show service start/stop events
- Error logs show detailed error information
- Use Performance Monitor to track service resource usage

## Security Considerations

- Services run under the Local System account
- Ensure sensitive configuration files have appropriate permissions
- Regularly monitor service logs for security events
- Keep Node.js and dependencies updated