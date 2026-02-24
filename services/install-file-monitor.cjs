const Service = require('node-windows').Service;
const path = require('path');

// Create a new service object
const svc = new Service({
  name: 'CIM Docflow File Monitor',
  description: 'Monitors file directories for CIM Document Workflow import processing',
  script: path.join(__dirname, '..', 'scripts', 'file-monitor.cjs'),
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

console.log('📦 Installing CIM Docflow File Monitor service...');

// If service exists, uninstall first
if (svc.exists) {
  console.log('⚠️  Service already exists. Uninstalling first...');
  
  svc.on('uninstall', function(){
    console.log('🗑️  Old service uninstalled. Installing new service...');
    
    // Now install the service
    svc.on('install', function(){
      console.log('✅ CIM Docflow File Monitor service installed successfully');
      console.log('Starting service...');
      svc.start();
    });
    
    svc.on('start', function(){
      console.log('✅ CIM Docflow File Monitor service started');
      process.exit(0);
    });
    
    svc.install();
  });
  
  svc.uninstall();
} else {
  // Service doesn't exist, install directly
  svc.on('install', function(){
    console.log('✅ CIM Docflow File Monitor service installed successfully');
    console.log('Starting service...');
    svc.start();
  });
  
  svc.on('start', function(){
    console.log('✅ CIM Docflow File Monitor service started');
    process.exit(0);
  });
  
  svc.install();
}

svc.on('error', function(err){
  console.error('❌ Service error:', err);
  process.exit(1);
});