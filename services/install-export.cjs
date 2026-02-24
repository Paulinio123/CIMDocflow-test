const Service = require('node-windows').Service;
const path = require('path');

// Create a new service object
const svc = new Service({
  name: 'CIM Docflow Export',
  description: 'Exports completed documents from CIM Document Workflow to Docflowuit',
  script: path.join(__dirname, 'export-scheduler.cjs'),
  nodeOptions: [
    '--max_old_space_size=4096'
  ],
  env: [
    {
      name: "NODE_ENV",
      value: "production"
    }
  ]
});

console.log('📦 Installing CIM Docflow Export service...');

// If service exists, uninstall first
if (svc.exists) {
  console.log('⚠️  Service already exists. Uninstalling first...');
  
  svc.on('uninstall', function(){
    console.log('🗑️  Old service uninstalled. Installing new service...');
    
    // Now install the service
    svc.on('install', function(){
      console.log('✅ CIM Docflow Export service installed successfully');
      console.log('Starting service...');
      svc.start();
    });
    
    svc.on('start', function(){
      console.log('✅ CIM Docflow Export service started');
      process.exit(0);
    });
    
    svc.install();
  });
  
  svc.uninstall();
} else {
  // Service doesn't exist, install directly
  svc.on('install', function(){
    console.log('✅ CIM Docflow Export service installed successfully');
    console.log('Starting service...');
    svc.start();
  });
  
  svc.on('start', function(){
    console.log('✅ CIM Docflow Export service started');
    process.exit(0);
  });
  
  svc.install();
}

svc.on('error', function(err){
  console.error('❌ Service error:', err);
  process.exit(1);
});