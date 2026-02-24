const Service = require('node-windows').Service;
const path = require('path');

// Create a new service object
const svc = new Service({
  name: 'SQL Server Middleware',
  script: path.join(__dirname, 'server.js')
});

// Listen for the "uninstall" event
svc.on('uninstall', function() {
  console.log('Service uninstalled successfully!');
  console.log('The service has been removed.');
});

// Uninstall the service
console.log('Uninstalling SQL Server Middleware service...');
svc.uninstall();
