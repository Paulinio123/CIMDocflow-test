const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 CIM Docflow Export Scheduler starting...');

// Configuration
const EXPORT_INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds
const EXPORT_SCRIPT_PATH = path.join(__dirname, '..', 'export-documents.bat');

let isRunning = false;
let intervalId = null;

function logMessage(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

async function runExport() {
  if (isRunning) {
    logMessage('⏳ Export already running, skipping...');
    return;
  }

  // Check if export batch file exists
  if (!fs.existsSync(EXPORT_SCRIPT_PATH)) {
    logMessage(`❌ Export batch file not found: ${EXPORT_SCRIPT_PATH}`);
    return;
  }

  isRunning = true;
  logMessage('📤 Starting export process...');

  return new Promise((resolve) => {
    // Run the batch file using cmd
    const exportProcess = spawn('cmd', ['/c', EXPORT_SCRIPT_PATH], {
      cwd: path.dirname(EXPORT_SCRIPT_PATH),
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    exportProcess.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    exportProcess.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    exportProcess.on('close', (code) => {
      isRunning = false;
      
      if (code === 0) {
        logMessage('✅ Export completed successfully');
        if (stdout.trim()) {
          logMessage(`Output: ${stdout.trim()}`);
        }
      } else {
        logMessage(`❌ Export failed with code ${code}`);
        if (stderr.trim()) {
          logMessage(`Error: ${stderr.trim()}`);
        }
      }
      
      resolve();
    });

    exportProcess.on('error', (error) => {
      isRunning = false;
      logMessage(`❌ Export process error: ${error.message}`);
      resolve();
    });

    // Set a timeout for the export process (30 minutes)
    setTimeout(() => {
      if (isRunning) {
        logMessage('⏰ Export process timeout, killing...');
        exportProcess.kill('SIGTERM');
        isRunning = false;
      }
    }, 30 * 60 * 1000);
  });
}

function startScheduler() {
  logMessage(`⏰ Starting export scheduler - running every ${EXPORT_INTERVAL / 1000 / 60} minutes`);
  
  // Run immediately on start
  runExport();
  
  // Then run at intervals
  intervalId = setInterval(runExport, EXPORT_INTERVAL);
}

function stopScheduler() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    logMessage('⏹️  Export scheduler stopped');
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  logMessage('🛑 Received SIGINT, shutting down gracefully...');
  stopScheduler();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logMessage('🛑 Received SIGTERM, shutting down gracefully...');
  stopScheduler();
  process.exit(0);
});

// Start the scheduler
startScheduler();