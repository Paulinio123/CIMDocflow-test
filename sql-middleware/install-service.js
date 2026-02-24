const Service = require('node-windows').Service;
const path = require('path');

// Create a new service object
const svc = new Service({
  name: 'SQL Server Middleware',
  description: 'Middleware for Supabase to SQL Server communication with export processing',
  script: path.join(__dirname, 'server.js'),
  nodeOptions: [
    '--harmony',
    '--max_old_space_size=4096'
  ],
  env: [
    {
      name: 'PORT',
      value: '5000'
    },
    {
      name: 'NODE_ENV',
      value: 'production'
    }
  ],
  // Service recovery options
  wait: 2,
  grow: 0.5,
  maxRestarts: 10
});

// Listen for the "install" event
svc.on('install', function() {
  console.log('Service installed successfully!');
  console.log('Starting service...');
  svc.start();
});

svc.on('alreadyinstalled', function() {
  console.log('Service is already installed.');
  console.log('To reinstall, first run: node uninstall-service.js');
});

svc.on('start', function() {
  console.log('\n========================================');
  console.log('Service started successfully!');
  console.log('========================================');
  console.log('SQL Server Middleware is now running in the background.');
  console.log('\nFeatures:');
  console.log('  - SQL Server connection API');
  console.log('  - GlyderInvoices insert API');
  console.log('  - Export processor (auto-polling Supabase)');
  console.log('  - Directory watcher (optional)');
  console.log('\nAPI available at: http://localhost:5000');
  console.log('\nTo check status: http://localhost:5000/api/health');
  console.log('To view export status: http://localhost:5000/api/export-status');
  console.log('========================================\n');
});

svc.on('error', function(err) {
  console.error('Service error:', err);
});

// Install the service
console.log('\n========================================');
console.log('Installing SQL Server Middleware');
console.log('========================================');
console.log('This will install the middleware as a Windows service.');
console.log('The service will automatically start on system boot.\n');
svc.install();
