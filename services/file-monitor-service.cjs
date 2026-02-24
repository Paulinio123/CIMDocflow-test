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

// Listen for the "install" event, which indicates the
// process is available as a service.
svc.on('install', function(){
  console.log('✅ CIM Docflow File Monitor service installed successfully');
  console.log('Starting service...');
  svc.start();
});

svc.on('start', function(){
  console.log('✅ CIM Docflow File Monitor service started');
});

svc.on('stop', function(){
  console.log('⏹️  CIM Docflow File Monitor service stopped');
});

svc.on('error', function(err){
  console.error('❌ Service error:', err);
});

// Check if service already exists
if (svc.exists) {
  console.log('⚠️  Service already exists. Uninstall first if you want to reinstall.');
  process.exit(1);
}

// Install the service
console.log('📦 Installing CIM Docflow File Monitor service...');
svc.install();