/**
 * File Monitor Service for Automatic Document Import
 * 
 * This script monitors the import directories and automatically processes files
 * Run this on your server with: node file-monitor.cjs
 * 
 * Prerequisites:
 * - Node.js installed on the server
 * - Access to the file system directories
 * - Network access to your Supabase edge function
 * - A valid Company API Key from the Settings page
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

// Configuration - UPDATE THESE VALUES
const CONFIG = {
  // Your Company API Key (get this from Settings > API Keys)
  apiKey: 'YOUR_API_KEY_HERE',
  
  // Directory paths
  importBasePath: 'C:/DocflowIn',
  exportBasePath: 'C:/DocflowOut', 
  processedPath: 'C:/Processed',
  errorPath: 'C:/Errors',
  
  // API Settings
  supabaseUrl: 'https://zlfrslthrfhvmuletyil.supabase.co',
  
  // Processing settings
  pollInterval: 30000, // 30 seconds
  supportedExtensions: ['.xml', '.pdf', '.jpg', '.jpeg', '.png', '.gif', '.tiff']
};

// Validate configuration
function validateConfig() {
  if (!CONFIG.apiKey || CONFIG.apiKey === 'YOUR_API_KEY_HERE') {
    console.error('ERROR: Please set your API key in the CONFIG section');
    console.error('Get your API key from the application Settings > API Keys');
    process.exit(1);
  }
  console.log(`Using API Key: ${CONFIG.apiKey.substring(0, 10)}...`);
}

// Ensure required directories exist
function ensureDirectories() {
  [CONFIG.importBasePath, CONFIG.processedPath, CONFIG.errorPath].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`Created directory: ${dir}`);
    }
  });
}

// Get workflow directories (subdirectories in import path)
function getWorkflowDirectories() {
  try {
    if (!fs.existsSync(CONFIG.importBasePath)) {
      console.log(`Import directory does not exist: ${CONFIG.importBasePath}`);
      return [];
    }

    return fs.readdirSync(CONFIG.importBasePath, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);
  } catch (error) {
    console.error('Error reading workflow directories:', error);
    return [];
  }
}

// Read file as base64
function readFileAsBase64(filePath) {
  try {
    const fileBuffer = fs.readFileSync(filePath);
    return fileBuffer.toString('base64');
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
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

// Move file to target directory
function moveFile(sourcePath, targetDir, fileName) {
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  
  const targetPath = path.join(targetDir, fileName);
  
  try {
    fs.renameSync(sourcePath, targetPath);
    return true;
  } catch (moveError) {
    console.error(`Error moving file ${fileName}:`, moveError);
    return false;
  }
}

// Call the document-import edge function
function callDocumentImportApi(workflowName, files) {
  return new Promise((resolve) => {
    const data = JSON.stringify({
      workflow_name: workflowName,
      files: files.map(f => ({
        filename: f.name,
        content: f.content,
        mimeType: f.type
      }))
    });

    const url = new URL('/functions/v1/document-import', CONFIG.supabaseUrl);
    
    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': CONFIG.apiKey,
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(responseData);
          
          if (res.statusCode === 200 || res.statusCode === 201) {
            console.log(`✓ Import successful for workflow: ${workflowName}`);
            console.log(`  Message: ${response.message}`);
            
            if (response.results) {
              response.results.forEach(result => {
                if (result.success) {
                  console.log(`  ✓ ${result.filename} - Instance ID: ${result.instanceId}`);
                } else {
                  console.log(`  ✗ ${result.filename} - Error: ${result.error}`);
                }
              });
            }
            
            resolve({ success: true, results: response.results || [] });
          } else {
            console.error(`✗ Import failed for workflow: ${workflowName}`);
            console.error(`  Status: ${res.statusCode}`);
            console.error(`  Error: ${response.error || 'Unknown error'}`);
            resolve({ success: false, results: [] });
          }
        } catch (parseError) {
          console.error('Error parsing response:', parseError);
          console.error('Raw response:', responseData);
          resolve({ success: false, results: [] });
        }
      });
    });

    req.on('error', (error) => {
      console.error(`Request error for ${workflowName}:`, error.message);
      resolve({ success: false, results: [] });
    });

    req.setTimeout(120000, () => {
      console.error(`Request timeout for ${workflowName}`);
      req.destroy();
      resolve({ success: false, results: [] });
    });

    req.write(data);
    req.end();
  });
}

// Process files in a workflow directory
async function processWorkflowDirectory(workflowName) {
  const workflowPath = path.join(CONFIG.importBasePath, workflowName);
  
  try {
    if (!fs.existsSync(workflowPath)) {
      return;
    }

    const files = fs.readdirSync(workflowPath);
    const validFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return CONFIG.supportedExtensions.includes(ext);
    });

    if (validFiles.length === 0) {
      return;
    }

    console.log(`\nFound ${validFiles.length} files in workflow: ${workflowName}`);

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
      return;
    }

    // Call the API
    const { success, results } = await callDocumentImportApi(workflowName, fileData);
    
    // Move files based on individual results or overall success
    for (const fileName of validFiles) {
      const sourcePath = path.join(workflowPath, fileName);
      
      // Check if this specific file succeeded
      const fileResult = results.find(r => r.filename === fileName);
      const fileSuccess = fileResult ? fileResult.success : success;
      
      const targetDir = fileSuccess ? 
        path.join(CONFIG.processedPath, workflowName) : 
        path.join(CONFIG.errorPath, workflowName);
      
      if (moveFile(sourcePath, targetDir, fileName)) {
        console.log(`  Moved ${fileName} to ${fileSuccess ? 'processed' : 'error'} folder`);
      }
    }

  } catch (error) {
    console.error(`Error processing workflow directory ${workflowName}:`, error);
  }
}

// Main monitoring loop
async function monitorDirectories() {
  const workflows = getWorkflowDirectories();
  
  if (workflows.length === 0) {
    return;
  }

  console.log(`\n[${new Date().toISOString()}] Scanning workflows: ${workflows.join(', ')}`);

  for (const workflow of workflows) {
    await processWorkflowDirectory(workflow);
  }
}

// Initialize and start monitoring
function startMonitoring() {
  console.log('========================================');
  console.log('  CIM Document Workflow - File Monitor');
  console.log('========================================');
  console.log(`Import path: ${CONFIG.importBasePath}`);
  console.log(`Processed path: ${CONFIG.processedPath}`);
  console.log(`Error path: ${CONFIG.errorPath}`);
  console.log(`Poll interval: ${CONFIG.pollInterval}ms`);
  console.log('');
  
  validateConfig();
  ensureDirectories();
  
  console.log('Configuration validated. Starting monitoring...');
  console.log('');
  console.log('Directory structure:');
  console.log(`  ${CONFIG.importBasePath}/`);
  console.log('    └── [workflow-name]/  <- Place files here');
  console.log('        ├── document.xml');
  console.log('        └── document.pdf');
  console.log('');
  
  // Initial scan
  monitorDirectories();
  
  // Set up periodic scanning
  setInterval(() => {
    monitorDirectories();
  }, CONFIG.pollInterval);
  
  console.log('File monitoring active. Press Ctrl+C to stop.');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down file monitor service...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down file monitor service...');
  process.exit(0);
});

// Start the service
startMonitoring();