/**
 * CIM Docflow File Monitor - API Key Based Import
 * 
 * This script monitors a directory for new files (PDF, XML) and imports them
 * into the CIM Document Workflow system via the secure API endpoint.
 * 
 * The workflow is determined by the subfolder name:
 * - E:\KCN_Share\Docflowin\Kostenfacturen -> workflow "Kostenfacturen"
 * - E:\KCN_Share\Docflowin\Inkoop -> workflow "Inkoop"
 * 
 * Configuration is loaded from config.json in the same directory.
 * 
 * Usage:
 * 1. Copy config.example.json to config.json
 * 2. Configure your API key
 * 3. Run: node file-monitor-api.cjs
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Configuration
const CONFIG_PATH = path.join(__dirname, 'config.json');

// Default configuration
const DEFAULT_CONFIG = {
  // API Configuration
  apiUrl: 'https://zlfrslthrfhvmuletyil.supabase.co/functions/v1/document-import',
  apiKey: 'YOUR_API_KEY_HERE', // Get this from Settings > API Keys in the web interface
  
  // Directory Configuration - subfolders determine workflow name
  importPath: 'E:\\KCN_Share\\Docflowin',
  processedPath: 'E:\\KCN_Share\\Docflowprocessed',
  errorPath: 'E:\\KCN_Share\\Docflowerror',
  logPath: 'E:\\KCN_Share\\Docflowlog',
  
  // Processing Configuration
  pollingIntervalMs: 30000, // 30 seconds
  batchSize: 10, // Max files to process per batch
  
  // Supported file extensions
  supportedExtensions: ['.pdf', '.xml', '.PDF', '.XML']
};

// Load configuration
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const configContent = fs.readFileSync(CONFIG_PATH, 'utf8');
      const userConfig = JSON.parse(configContent);
      // Remove deprecated workflowName if present
      delete userConfig.workflowName;
      return { ...DEFAULT_CONFIG, ...userConfig };
    } else {
      // Create default config file
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2));
      console.log(`📝 Created default config file: ${CONFIG_PATH}`);
      console.log('⚠️  Please edit config.json and set your API key before running again.');
      process.exit(1);
    }
  } catch (error) {
    console.error('❌ Error loading config:', error.message);
    process.exit(1);
  }
}

const config = loadConfig();

// Logging utility
function log(level, message, data = null) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  
  console.log(logMessage);
  if (data) {
    console.log(JSON.stringify(data, null, 2));
  }
  
  // Write to log file
  try {
    const logFile = path.join(config.logPath, `file-monitor-${new Date().toISOString().split('T')[0]}.log`);
    const logEntry = data 
      ? `${logMessage}\n${JSON.stringify(data, null, 2)}\n`
      : `${logMessage}\n`;
    fs.appendFileSync(logFile, logEntry);
  } catch (error) {
    // Ignore logging errors
  }
}

const logger = {
  info: (msg, data) => log('info', msg, data),
  error: (msg, data) => log('error', msg, data),
  warn: (msg, data) => log('warn', msg, data),
  debug: (msg, data) => log('debug', msg, data)
};

// Ensure directories exist
function ensureDirectories() {
  const dirs = [
    config.importPath,
    config.processedPath,
    config.errorPath,
    config.logPath
  ];
  
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      logger.info(`Created directory: ${dir}`);
    }
  }
}

// Get workflow directories (subfolders of importPath)
function getWorkflowDirectories() {
  try {
    const entries = fs.readdirSync(config.importPath, { withFileTypes: true });
    return entries
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name);
  } catch (error) {
    logger.error('Failed to read workflow directories', { error: error.message });
    return [];
  }
}

// Read file as base64
function readFileAsBase64(filePath) {
  const content = fs.readFileSync(filePath);
  return content.toString('base64');
}

// Get MIME type based on file extension
function getMimeType(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.xml': 'application/xml',
    '.txt': 'text/plain',
    '.json': 'application/json'
  };
  return mimeTypes[ext] || 'application/octet-stream';
}

// Move file to a directory (with workflow subfolder)
function moveFile(sourcePath, destBaseDir, workflowName, fileName) {
  const destDir = path.join(destBaseDir, workflowName);
  
  // Ensure workflow subfolder exists
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  
  const destPath = path.join(destDir, fileName);
  
  // Handle duplicate filenames
  let finalPath = destPath;
  let counter = 1;
  while (fs.existsSync(finalPath)) {
    const ext = path.extname(fileName);
    const base = path.basename(fileName, ext);
    finalPath = path.join(destDir, `${base}_${counter}${ext}`);
    counter++;
  }
  
  fs.renameSync(sourcePath, finalPath);
  return finalPath;
}

// Call the document import API
async function callDocumentImportApi(workflowName, files) {
  return new Promise((resolve, reject) => {
    const url = new URL(config.apiUrl);
    const isHttps = url.protocol === 'https:';
    const httpModule = isHttps ? https : http;
    
    const payload = JSON.stringify({
      workflow_name: workflowName,
      files: files
    });
    
    const payloadBuffer = Buffer.from(payload, 'utf8');
    
    logger.debug(`Making API request for workflow "${workflowName}"`);
    logger.debug(`Payload size: ${payloadBuffer.length} bytes`);
    
    const options = {
      hostname: url.hostname,
      port: url.port || (isHttps ? 443 : 80),
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-API-Key': config.apiKey,
        'Content-Length': payloadBuffer.length,
        'Connection': 'keep-alive'
      },
      timeout: 120000 // 2 minute timeout
    };
    
    const req = httpModule.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          
          if (res.statusCode >= 200 && res.statusCode < 300) {
            logger.info(`API response for "${workflowName}"`, response);
            resolve(response);
          } else {
            logger.error(`API error for "${workflowName}" (${res.statusCode})`, response);
            reject(new Error(response.error || `HTTP ${res.statusCode}`));
          }
        } catch (parseError) {
          logger.error('Failed to parse API response', { data, error: parseError.message });
          reject(new Error('Invalid API response'));
        }
      });
    });
    
    req.on('error', (error) => {
      logger.error('API request failed', { error: error.message });
      reject(error);
    });
    
    req.on('timeout', () => {
      logger.error('API request timed out');
      req.destroy();
      reject(new Error('Request timed out'));
    });
    
    // Write the entire payload at once using the buffer
    req.end(payloadBuffer);
  });
}

// Process files in a specific workflow directory
async function processWorkflowDirectory(workflowName) {
  const workflowImportPath = path.join(config.importPath, workflowName);
  
  try {
    const files = fs.readdirSync(workflowImportPath);
    const supportedFiles = files.filter(file => {
      const filePath = path.join(workflowImportPath, file);
      const stat = fs.statSync(filePath);
      return stat.isFile() && config.supportedExtensions.includes(path.extname(file).toLowerCase());
    });
    
    if (supportedFiles.length === 0) {
      return;
    }
    
    logger.info(`[${workflowName}] Found ${supportedFiles.length} files to process`);
    
    // Process in batches
    const batches = [];
    for (let i = 0; i < supportedFiles.length; i += config.batchSize) {
      batches.push(supportedFiles.slice(i, i + config.batchSize));
    }
    
    for (const batch of batches) {
      const fileData = [];
      const filePaths = [];
      
      for (const fileName of batch) {
        const filePath = path.join(workflowImportPath, fileName);
        
        try {
          const content = readFileAsBase64(filePath);
          const mimeType = getMimeType(fileName);
          
          fileData.push({
            filename: fileName,
            content: content,
            mimeType: mimeType
          });
          
          filePaths.push({ fileName, filePath });
          logger.info(`[${workflowName}] Prepared file: ${fileName}`);
        } catch (readError) {
          logger.error(`[${workflowName}] Failed to read file: ${fileName}`, { error: readError.message });
          moveFile(filePath, config.errorPath, workflowName, fileName);
        }
      }
      
      if (fileData.length === 0) continue;
      
      try {
        const response = await callDocumentImportApi(workflowName, fileData);
        
        // Process results
        for (const result of response.results || []) {
          const fileInfo = filePaths.find(f => f.fileName === result.filename);
          if (!fileInfo) continue;
          
          if (result.success) {
            moveFile(fileInfo.filePath, config.processedPath, workflowName, fileInfo.fileName);
            logger.info(`[${workflowName}] ✅ Successfully imported: ${result.filename} (Instance: ${result.instanceId})`);
          } else {
            moveFile(fileInfo.filePath, config.errorPath, workflowName, fileInfo.fileName);
            logger.error(`[${workflowName}] ❌ Failed to import: ${result.filename}`, { error: result.error });
          }
        }
      } catch (apiError) {
        // Move all files in batch to error folder
        for (const { fileName, filePath } of filePaths) {
          if (fs.existsSync(filePath)) {
            moveFile(filePath, config.errorPath, workflowName, fileName);
          }
        }
        logger.error(`[${workflowName}] Batch import failed`, { error: apiError.message });
      }
    }
  } catch (error) {
    logger.error(`[${workflowName}] Error processing directory`, { error: error.message });
  }
}

// Process all workflow directories
async function processAllWorkflows() {
  const workflowDirs = getWorkflowDirectories();
  
  if (workflowDirs.length === 0) {
    return;
  }
  
  for (const workflowName of workflowDirs) {
    await processWorkflowDirectory(workflowName);
  }
}

// Main monitoring loop
async function startMonitoring() {
  logger.info('='.repeat(60));
  logger.info('CIM Docflow File Monitor - API Mode (Multi-Workflow)');
  logger.info('='.repeat(60));
  logger.info('Configuration:', {
    apiUrl: config.apiUrl,
    importPath: config.importPath,
    processedPath: config.processedPath,
    errorPath: config.errorPath,
    pollingInterval: `${config.pollingIntervalMs / 1000}s`
  });
  logger.info('');
  logger.info('Workflow folders are determined by subfolders in the import path.');
  logger.info('Example: Place files in ImportPath/Kostenfacturen/ to import to workflow "Kostenfacturen"');
  logger.info('');
  
  // Validate API key
  if (config.apiKey === 'YOUR_API_KEY_HERE' || !config.apiKey) {
    logger.error('API key not configured! Please edit config.json and set your API key.');
    process.exit(1);
  }
  
  ensureDirectories();
  
  // Show detected workflows
  const workflows = getWorkflowDirectories();
  if (workflows.length > 0) {
    logger.info(`Detected workflow folders: ${workflows.join(', ')}`);
  } else {
    logger.warn(`No workflow folders found in ${config.importPath}`);
    logger.info('Create subfolders with workflow names to start importing.');
  }
  
  // Initial scan
  logger.info('Starting initial scan...');
  await processAllWorkflows();
  
  // Set up polling interval
  logger.info(`Starting monitoring (polling every ${config.pollingIntervalMs / 1000} seconds)...`);
  setInterval(processAllWorkflows, config.pollingIntervalMs);
}

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down...');
  process.exit(0);
});

// Start the monitor
startMonitoring().catch(error => {
  logger.error('Failed to start monitoring', { error: error.message });
  process.exit(1);
});
