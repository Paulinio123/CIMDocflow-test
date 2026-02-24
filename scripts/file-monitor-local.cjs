/**
 * File Monitor Service for Automatic Document Import (LOCAL)
 * 
 * This script monitors the import directories and automatically processes files
 * Run this on your server with: node file-monitor-local.js
 * 
 * Prerequisites:
 * - Node.js installed on the server
 * - Access to the file system directories
 * - Network access to your local Supabase instance
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

// Configuration
const CONFIG = {
  importBasePath: 'C:/DocflowIn',
  exportBasePath: 'C:/DocflowOut', 
  processedPath: 'C:/Processed', // Where to move processed files
  errorPath: 'C:/Errors', // Where to move failed files
  logPath: 'C:/Logs', // Where to write log files
  logFile: 'C:/Logs/file-monitor-local.log',
  supabaseUrl: 'http://127.0.0.1:54321',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0',
  pollInterval: 30000, // 30 seconds
  supportedExtensions: ['.xml', '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.tiff']
};

// Logging utility - writes to both console and log file
function log(level, message, data = null) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  
  // Write to console
  if (level === 'error') {
    console.error(logMessage);
    if (data) console.error('Data:', JSON.stringify(data, null, 2));
  } else {
    console.log(logMessage);
    if (data) console.log('Data:', JSON.stringify(data, null, 2));
  }
  
  // Write to log file
  try {
    let fileMessage = logMessage;
    if (data) {
      fileMessage += '\n' + JSON.stringify(data, null, 2);
    }
    fileMessage += '\n';
    
    fs.appendFileSync(CONFIG.logFile, fileMessage);
  } catch (err) {
    console.error('Failed to write to log file:', err);
  }
}

// Helper functions for different log levels
const logger = {
  info: (msg, data) => log('info', msg, data),
  error: (msg, data) => log('error', msg, data),
  warn: (msg, data) => log('warn', msg, data),
  debug: (msg, data) => log('debug', msg, data)
};

// Ensure required directories exist
function ensureDirectories() {
  [CONFIG.processedPath, CONFIG.errorPath, CONFIG.logPath].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      logger.info(`Created directory: ${dir}`);
    }
  });
  
  // Create log file if it doesn't exist
  if (!fs.existsSync(CONFIG.logFile)) {
    fs.writeFileSync(CONFIG.logFile, `=== File Monitor Local Log Started at ${new Date().toISOString()} ===\n`);
  }
}

// Get workflow directories
function getWorkflowDirectories() {
  try {
    if (!fs.existsSync(CONFIG.importBasePath)) {
      logger.warn(`Import directory does not exist: ${CONFIG.importBasePath}`);
      return [];
    }

    const dirs = fs.readdirSync(CONFIG.importBasePath, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);
    
    logger.debug(`Found workflow directories: ${dirs.join(', ')}`);
    return dirs;
  } catch (error) {
    logger.error('Error reading workflow directories', { error: error.message, stack: error.stack });
    return [];
  }
}

// Read file as base64
function readFileAsBase64(filePath) {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    logger.debug(`Read file successfully: ${filePath} (${fileBuffer.length} bytes)`);
    return fileBuffer.toString('base64');
  } catch (error) {
    logger.error(`Error reading file ${filePath}`, { error: error.message });
    return null;
  }
}

// Get file MIME type
function getMimeType(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  const mimeTypes = {
    '.xml': 'text/xml',
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', 
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.tiff': 'image/tiff'
  };
  return mimeTypes[ext] || 'application/octet-stream';
}

// Process files in a workflow directory
async function processWorkflowDirectory(workflowName) {
  const workflowPath = path.join(CONFIG.importBasePath, workflowName);
  
  logger.info(`Processing workflow directory: ${workflowName}`);
  
  try {
    if (!fs.existsSync(workflowPath)) {
      logger.debug(`Workflow path does not exist: ${workflowPath}`);
      return;
    }

    const files = fs.readdirSync(workflowPath);
    const validFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return CONFIG.supportedExtensions.includes(ext);
    });

    if (validFiles.length === 0) {
      logger.debug(`No valid files found in workflow: ${workflowName}`);
      return;
    }

    logger.info(`Found ${validFiles.length} files in workflow: ${workflowName}`, { files: validFiles });

    // Prepare files for upload
    const fileData = [];
    for (const fileName of validFiles) {
      const filePath = path.join(workflowPath, fileName);
      const base64Content = readFileAsBase64(filePath);
      
      if (base64Content) {
        fileData.push({
          name: fileName,
          content: base64Content,
          type: getMimeType(fileName)
        });
      }
    }

    if (fileData.length === 0) {
      logger.warn(`No file data prepared for workflow: ${workflowName}`);
      return;
    }

    logger.info(`Calling auto-import function for workflow: ${workflowName} with ${fileData.length} files`);
    
    // Call the edge function
    const success = await callAutoImportFunction(workflowName, fileData);
    
    logger.info(`Auto-import ${success ? 'SUCCESS' : 'FAILED'} for workflow: ${workflowName}`);
    
    // Move files based on success/failure
    for (const fileName of validFiles) {
      const sourcePath = path.join(workflowPath, fileName);
      const targetDir = success ? 
        path.join(CONFIG.processedPath, workflowName) : 
        path.join(CONFIG.errorPath, workflowName);
      
      // Ensure target directory exists
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      
      const targetPath = path.join(targetDir, fileName);
      
      try {
        fs.renameSync(sourcePath, targetPath);
        logger.info(`Moved ${fileName} to ${success ? 'processed' : 'error'} folder`, {
          source: sourcePath,
          target: targetPath
        });
      } catch (moveError) {
        logger.error(`Error moving file ${fileName}`, { 
          error: moveError.message,
          source: sourcePath,
          target: targetPath
        });
      }
    }

  } catch (error) {
    logger.error(`Error processing workflow directory ${workflowName}`, {
      error: error.message,
      stack: error.stack
    });
  }
}

// Call the Supabase edge function
function callAutoImportFunction(workflowName, files) {
  return new Promise((resolve) => {
    logger.info(`🚀 Making HTTP request to auto-import edge function`, {
      workflow: workflowName,
      fileCount: files.length,
      url: `${CONFIG.supabaseUrl}/functions/v1/auto-import-documents`
    });
    
    const data = JSON.stringify({
      workflowName,
      files
    });

    const options = {
      hostname: '127.0.0.1',
      port: 54321,
      path: '/functions/v1/auto-import-documents',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.supabaseAnonKey}`,
        'apikey': CONFIG.supabaseAnonKey,
        'Content-Length': Buffer.byteLength(data)
      }
    };

    logger.debug('HTTP request options', options);

    const req = http.request(options, (res) => {
      logger.info(`📥 Received response from edge function`, {
        statusCode: res.statusCode,
        statusMessage: res.statusMessage,
        headers: res.headers
      });
      
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        logger.debug(`Response body received (${responseData.length} bytes)`);
        
        try {
          const response = JSON.parse(responseData);
          logger.info(`✅ Auto-import response for ${workflowName}`, {
            message: response.message,
            success: response.success
          });
          
          if (response.results) {
            response.results.forEach(result => {
              if (result.success) {
                logger.info(`✓ ${result.fileName} imported successfully`);
              } else {
                logger.error(`✗ ${result.fileName} failed`, { error: result.error });
              }
            });
          }
          
          resolve(response.success);
        } catch (parseError) {
          logger.error('Error parsing edge function response', {
            error: parseError.message,
            responseData: responseData.substring(0, 500) // First 500 chars
          });
          resolve(false);
        }
      });
    });

    req.on('error', (error) => {
      logger.error(`❌ HTTP request error for ${workflowName}`, {
        error: error.message,
        code: error.code,
        stack: error.stack
      });
      resolve(false);
    });

    // Set timeout
    req.setTimeout(60000, () => {
      logger.error(`⏱️ Request timeout for ${workflowName} (60s)`);
      req.destroy();
      resolve(false);
    });

    logger.debug('Writing request data and sending...');
    req.write(data);
    req.end();
  });
}

// Main monitoring loop
async function monitorDirectories() {
  logger.info('🔍 Starting directory monitoring scan...');
  
  const workflows = getWorkflowDirectories();
  if (workflows.length === 0) {
    logger.info('No workflow directories found');
    return;
  }

  logger.info(`Monitoring ${workflows.length} workflows: ${workflows.join(', ')}`);

  for (const workflow of workflows) {
    await processWorkflowDirectory(workflow);
  }
  
  logger.info('✅ Monitoring scan completed');
}

// Initialize and start monitoring
function startMonitoring() {
  logger.info('═══════════════════════════════════════════════════');
  logger.info('🚀 File Monitor Service Starting (LOCAL)');
  logger.info('═══════════════════════════════════════════════════');
  logger.info(`Import path: ${CONFIG.importBasePath}`);
  logger.info(`Export path: ${CONFIG.exportBasePath}`);
  logger.info(`Processed path: ${CONFIG.processedPath}`);
  logger.info(`Error path: ${CONFIG.errorPath}`);
  logger.info(`Log file: ${CONFIG.logFile}`);
  logger.info(`Poll interval: ${CONFIG.pollInterval}ms (${CONFIG.pollInterval/1000}s)`);
  logger.info(`Supabase URL: ${CONFIG.supabaseUrl}`);
  logger.info(`Supported extensions: ${CONFIG.supportedExtensions.join(', ')}`);
  logger.info('═══════════════════════════════════════════════════');
  
  ensureDirectories();
  
  // Initial scan
  logger.info('Running initial directory scan...');
  monitorDirectories();
  
  // Set up periodic scanning
  setInterval(() => {
    monitorDirectories();
  }, CONFIG.pollInterval);
  
  logger.info('✅ File monitoring started successfully - watching for files...');
  logger.info(`📝 All activity is being logged to: ${CONFIG.logFile}`);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  logger.info('🛑 Received SIGINT - Shutting down file monitor service...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('🛑 Received SIGTERM - Shutting down file monitor service...');
  process.exit(0);
});

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  logger.error('💥 Uncaught Exception', {
    error: error.message,
    stack: error.stack
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('💥 Unhandled Rejection', {
    reason: reason,
    promise: promise
  });
});

// Start the service
startMonitoring();
