const Service = require('node-windows').Service;
const path = require('path');

const svc = new Service({
  name: 'CIM Export Service',
  script: path.join(__dirname, 'server.js')
});

svc.on('uninstall', function () {
  console.log('✅ CIM Export Service uninstalled');
});

if (!svc.exists) {
  console.log('⚠️  Service is not installed');
  process.exit(1);
}

console.log('🛑 Uninstalling CIM Export Service...');
svc.uninstall();
