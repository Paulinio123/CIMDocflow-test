const Service = require('node-windows').Service;
const path = require('path');

const svc = new Service({
  name: 'CIM Export Service',
  description: 'CIM DocFlow Export Processor - exports completed documents to Docflowuit and Glyder',
  script: path.join(__dirname, 'server.js'),
  nodeOptions: ['--max_old_space_size=4096'],
  env: [{ name: "NODE_ENV", value: "production" }],
  // Auto-restart on failure
  maxRestarts: 999,           // Keep restarting (practically unlimited)
  wait: 10,                   // Wait 10 seconds between restarts
  grow: 0.5,                  // Increase wait time by 50% each consecutive failure
  maxRetries: 3,              // Max retries before growing wait time
  abortOnError: false         // Don't abort on error, keep restarting
});

console.log('📦 Installing CIM Export Service...');

if (svc.exists) {
  console.log('⚠️  Service already exists. Uninstalling first...');
  svc.on('uninstall', function () {
    console.log('🗑️  Old service removed. Installing new...');
    svc.on('install', function () {
      console.log('✅ Service installed. Starting...');
      svc.start();
    });
    svc.on('start', function () {
      console.log('✅ Service running!');
      process.exit(0);
    });
    svc.install();
  });
  svc.uninstall();
} else {
  svc.on('install', function () {
    console.log('✅ Service installed. Starting...');
    svc.start();
  });
  svc.on('start', function () {
    console.log('✅ Service running!');
    process.exit(0);
  });
  svc.install();
}

svc.on('error', function (err) {
  console.error('❌ Error:', err);
  process.exit(1);
});
