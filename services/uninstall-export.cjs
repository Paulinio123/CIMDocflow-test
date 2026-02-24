const Service = require('node-windows').Service;
const path = require('path');

// Create a new service object with the same configuration
const svc = new Service({
  name: 'CIM Docflow Export',
  script: path.join(__dirname, 'export-scheduler.cjs')
});

// Listen for the "uninstall" event
svc.on('uninstall', function(){
  console.log('✅ CIM Docflow Export service uninstalled successfully');
});

svc.on('error', function(err){
  console.error('❌ Service error:', err);
});

// Check if service exists
if (!svc.exists) {
  console.log('⚠️  Service does not exist or is not installed');
  process.exit(1);
}

// Stop and uninstall the service
console.log('🛑 Stopping and uninstalling CIM Docflow Export service...');
svc.uninstall();