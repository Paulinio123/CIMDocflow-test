/**
 * Install File Monitor as Windows Service
 * 
 * This script installs file-monitor-api.cjs as a Windows service using node-windows.
 * 
 * Prerequisites:
 * - Node.js installed
 * - Run as Administrator
 * 
 * Usage:
 *   node install-file-monitor-service.cjs install    - Install the service
 *   node install-file-monitor-service.cjs uninstall  - Uninstall the service
 *   node install-file-monitor-service.cjs status     - Check service status
 */

const path = require('path');
const Service = require('node-windows').Service;

// Service configuration
const serviceName = 'CIMDocflow Import';
const serviceDescription = 'Monitors directories for document files and imports them into CIMDocflow via API';
const scriptPath = path.join(__dirname, 'file-monitor-api.cjs');

// Create service object
const svc = new Service({
  name: serviceName,
  description: serviceDescription,
  script: scriptPath,
  nodeOptions: [],
  workingDirectory: __dirname,
  allowServiceLogon: true
});

// Get command from arguments
const command = process.argv[2] || 'install';

// Event handlers
svc.on('install', () => {
  console.log('✅ Service installed successfully!');
  console.log(`   Service Name: ${serviceName}`);
  console.log(`   Script: ${scriptPath}`);
  console.log('');
  console.log('Starting service...');
  svc.start();
});

svc.on('alreadyinstalled', () => {
  console.log('⚠️  Service is already installed.');
  console.log('   Use "node install-file-monitor-service.cjs uninstall" to remove it first.');
});

svc.on('start', () => {
  console.log('✅ Service started successfully!');
  console.log('');
  console.log('You can manage the service using:');
  console.log('   - Windows Services (services.msc)');
  console.log('   - Command: net start/stop "CIMDocflow Import"');
  console.log('');
  console.log('View logs in Windows Event Viewer under "Applications"');
});

svc.on('stop', () => {
  console.log('✅ Service stopped.');
});

svc.on('uninstall', () => {
  console.log('✅ Service uninstalled successfully!');
});

svc.on('alreadyuninstalled', () => {
  console.log('⚠️  Service is not installed.');
});

svc.on('error', (err) => {
  console.error('❌ Service error:', err);
});

svc.on('invalidinstallation', () => {
  console.error('❌ Invalid installation detected.');
});

// Execute command
switch (command.toLowerCase()) {
  case 'install':
    console.log('=====================================');
    console.log('  CIMDocflow Import - Installer');
    console.log('=====================================');
    console.log('');
    console.log('Installing Windows service...');
    console.log(`   Name: ${serviceName}`);
    console.log(`   Script: ${scriptPath}`);
    console.log('');
    
    // Check if script exists
    const fs = require('fs');
    if (!fs.existsSync(scriptPath)) {
      console.error(`❌ Script not found: ${scriptPath}`);
      console.error('   Make sure file-monitor-api.cjs is in the same directory.');
      process.exit(1);
    }
    
    // Check if config exists
    const configPath = path.join(__dirname, 'config.json');
    if (!fs.existsSync(configPath)) {
      console.warn('⚠️  config.json not found. A default config will be created on first run.');
      console.warn('   Make sure to configure your API key before the service starts.');
    }
    
    svc.install();
    break;
    
  case 'uninstall':
    console.log('Uninstalling Windows service...');
    svc.uninstall();
    break;
    
  case 'start':
    console.log('Starting service...');
    svc.start();
    break;
    
  case 'stop':
    console.log('Stopping service...');
    svc.stop();
    break;
    
  case 'restart':
    console.log('Restarting service...');
    svc.stop();
    setTimeout(() => svc.start(), 2000);
    break;
    
  case 'status':
    console.log('Checking service status...');
    console.log(`   Service exists: ${svc.exists}`);
    break;
    
  default:
    console.log('Usage: node install-file-monitor-service.cjs [command]');
    console.log('');
    console.log('Commands:');
    console.log('   install     Install the service');
    console.log('   uninstall   Uninstall the service');
    console.log('   start       Start the service');
    console.log('   stop        Stop the service');
    console.log('   restart     Restart the service');
    console.log('   status      Check service status');
    break;
}
