const express = require('express');
const sql = require('mssql');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const ExportProcessor = require('./export-processor');
const DirectoryWatcher = require('./directory-watcher');
const Logger = require('./logger');

const app = express();
const PORT = process.env.PORT || 5000;

// Kill any existing process on the port (Windows)
function killProcessOnPort(port) {
  try {
    const result = execSync(`netstat -ano | findstr :${port} | findstr LISTENING`, { encoding: 'utf8' });
    const lines = result.trim().split('\n');
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && pid !== '0' && pid !== String(process.pid)) {
        console.log(`[Cleanup] Killing old process on port ${port} (PID: ${pid})...`);
        try {
          execSync(`taskkill /PID ${pid} /F`, { encoding: 'utf8' });
          console.log(`[Cleanup] ✅ Process ${pid} terminated`);
        } catch (e) {
          console.warn(`[Cleanup] Could not kill PID ${pid}: ${e.message}`);
        }
      }
    }
  } catch (e) {
    // No process found on port — that's fine
  }
}

// Load configuration
let config = {};
const configPath = path.join(__dirname, 'config.json');
if (fs.existsSync(configPath)) {
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  console.log('Configuration loaded from config.json');
} else {
  console.warn('config.json not found, using defaults');
  config = {
    supabase: {
      url: 'https://zlfrslthrfhvmuletyil.supabase.co',
      anonKey: ''
    },
    export: {
      directory: 'E:\\KCN_Share\\Docflowuit',
      pollIntervalMs: 60000,
      enabled: true
    },
    sqlServer: {
      server: 'localhost\\SQLEXPRESS',
      database: 'Glyder',
      username: '',
      password: ''
    }
  };
}

// Initialize logger - writes to logs subfolder in export directory
const logDir = path.join(config.export?.directory || '.', 'logs');
const logger = new Logger(logDir, 'cim-export');
logger.interceptConsole();

// Global error handlers to prevent service crashes
// NOTE: console.error is already intercepted by logger, so do NOT also call logger.logExport
// (that caused double-writes and was a major contributor to 400GB log files)
process.on('uncaughtException', (err) => {
  console.error('[FATAL] Uncaught Exception - service will continue:', err.message);
});

process.on('unhandledRejection', (reason) => {
  console.error('[FATAL] Unhandled Rejection - service will continue:', reason);
});

// Initialize processors
let exportProcessor = null;
let directoryWatcher = null;

app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increase limit for large XML/PDF content

// ================== Original Endpoints ==================

// Test connection endpoint
app.post('/api/test-connection', async (req, res) => {
  const { database, username, password } = req.body;
  const server = req.body.server || config.sqlServer.server;
  
  const sqlConfig = {
    server: server,
    database: database,
    user: username,
    password: password,
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true
    }
  };

  try {
    console.log(`Testing connection to ${server}/${database}...`);
    const pool = await sql.connect(sqlConfig);
    const result = await pool.request().query('SELECT @@VERSION as version');
    await pool.close();
    
    res.json({
      success: true,
      message: 'Connection successful',
      version: result.recordset[0].version
    });
  } catch (error) {
    console.error('Connection error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Insert invoice endpoint (original)
app.post('/api/glyder-invoice', async (req, res) => {
  const { 
    server, 
    database, 
    username, 
    password,
    State,
    ProcessID,
    XML,
    StartDateTime,
    Done,
    TaskNumber
  } = req.body;
  
  const sqlConfig = {
    server: server || config.sqlServer.server,
    database: database || config.sqlServer.database,
    user: username || config.sqlServer.username,
    password: password || config.sqlServer.password,
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true
    }
  };

  try {
    console.log(`Inserting invoice into ${sqlConfig.server}/${sqlConfig.database}...`);
    const pool = await sql.connect(sqlConfig);
    
    const result = await pool.request()
      .input('State', sql.Int, State)
      .input('ProcessID', sql.Int, ProcessID)
      .input('XML', sql.NVarChar(sql.MAX), XML)
      .input('StartDateTime', sql.DateTime, StartDateTime)
      .input('Done', sql.Bit, Done)
      .input('TaskNumber', sql.BigInt, parseInt(TaskNumber))
      .query(`
        INSERT INTO [dbo].[GlyderInvoices] 
        (State, ProcessID, XML, PDFPath, DCNData, ImageName, ImageData, StartDateTime, EndDateTime, Administration, Info, ErrorMessage, Done, Success, TaskNumber, Concept, ReferenceID)
        VALUES 
        (@State, @ProcessID, @XML, NULL, NULL, NULL, NULL, @StartDateTime, NULL, NULL, NULL, NULL, @Done, NULL, @TaskNumber, NULL, NULL);
        SELECT SCOPE_IDENTITY() as insertedId;
      `);
    
    await pool.close();
    
    res.json({
      success: true,
      message: 'Invoice inserted successfully',
      insertedId: result.recordset[0].insertedId
    });
  } catch (error) {
    console.error('Insert error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================== New Export Processing Endpoints ==================

// Process a document export directly (called by Supabase edge function)
app.post('/api/process-export', async (req, res) => {
  const { 
    documentName,
    instanceId,
    taskNumber,
    xmlContent,
    pdfContent,
    workflowName
  } = req.body;

  console.log(`[API] Processing export for document: ${documentName}`);

  try {
    // 1. Ensure export directory exists
    const exportDir = config.export.directory;
    const dateFolder = new Date().toISOString().split('T')[0];
    const outputDir = path.join(exportDir, dateFolder);
    
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // 2. Get base filename (remove extension if present)
    let baseName = documentName || `export-${Date.now()}`;
    baseName = baseName.replace(/\.(pdf|xml)$/i, '');
    const sanitizedName = baseName.replace(/[<>:"/\\|?*]/g, '_');
    
    // Use baseName as taskNumber if numeric, otherwise use provided taskNumber
    let effectiveTaskNumber = taskNumber;
    if (!effectiveTaskNumber && /^\d+$/.test(baseName)) {
      effectiveTaskNumber = baseName;
    }

    // 3. Write PDF file
    let pdfPath = null;
    if (pdfContent) {
      pdfPath = path.join(outputDir, `${sanitizedName}.pdf`);
      const pdfBuffer = Buffer.from(pdfContent, 'base64');
      fs.writeFileSync(pdfPath, pdfBuffer);
      console.log(`[API] Written PDF: ${pdfPath}`);
    }

    // 4. Write XML file
    if (xmlContent) {
      const xmlPath = path.join(outputDir, `${sanitizedName}.xml`);
      fs.writeFileSync(xmlPath, xmlContent, 'utf8');
      console.log(`[API] Written XML: ${xmlPath}`);
    }

    // 5. Insert into GlyderInvoices
    const sqlConfig = {
      server: config.sqlServer.server,
      database: config.sqlServer.database,
      user: config.sqlServer.username,
      password: config.sqlServer.password,
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
      }
    };

    const pool = await sql.connect(sqlConfig);
    
    const result = await pool.request()
      .input('State', sql.Int, 6)
      .input('ProcessID', sql.Int, config.processId || 1)
      .input('XML', sql.NVarChar(sql.MAX), xmlContent || '')
      .input('PDFPath', sql.NVarChar(500), pdfPath)
      .input('StartDateTime', sql.DateTime, new Date())
      .input('Done', sql.Bit, 0)
      .input('Success', sql.Bit, 0)
      .input('TaskNumber', sql.BigInt, parseInt(effectiveTaskNumber || Date.now()))
      .query(`
        INSERT INTO [dbo].[GlyderInvoices] 
        (State, ProcessID, XML, PDFPath, StartDateTime, Done, Success, TaskNumber)
        VALUES 
        (@State, @ProcessID, @XML, @PDFPath, @StartDateTime, @Done, @Success, @TaskNumber);
        SELECT SCOPE_IDENTITY() as insertedId;
      `);
    
    await pool.close();

    const insertedId = result.recordset[0].insertedId;
    console.log(`[API] GlyderInvoice inserted with ID: ${insertedId}`);

    res.json({
      success: true,
      message: 'Export processed successfully',
      insertedId: insertedId,
      pdfPath: pdfPath,
      xmlPath: path.join(outputDir, `${sanitizedName}.xml`)
    });

  } catch (error) {
    console.error('[API] Process export error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================== Export Processor Control Endpoints ==================

// Get export processor status
app.get('/api/export-status', (req, res) => {
  const status = {
    exportProcessor: exportProcessor ? exportProcessor.getStatus() : { isRunning: false },
    directoryWatcher: directoryWatcher ? directoryWatcher.getStatus() : { isRunning: false },
    config: {
      exportDirectory: config.export?.directory,
      pollInterval: config.export?.pollIntervalMs,
      exportEnabled: config.export?.enabled
    }
  };
  res.json(status);
});

// Manually trigger export poll
app.post('/api/trigger-export-poll', async (req, res) => {
  if (!exportProcessor) {
    return res.status(400).json({
      success: false,
      message: 'Export processor not initialized'
    });
  }

  try {
    const status = await exportProcessor.triggerPoll();
    res.json({
      success: true,
      message: 'Poll triggered',
      status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Start/stop export processor
app.post('/api/export-processor/:action', (req, res) => {
  const { action } = req.params;

  if (action === 'start') {
    if (!exportProcessor) {
      exportProcessor = new ExportProcessor(config, logger);
    }
    exportProcessor.start();
    res.json({ success: true, message: 'Export processor started' });
  } else if (action === 'stop') {
    if (exportProcessor) {
      exportProcessor.stop();
    }
    res.json({ success: true, message: 'Export processor stopped' });
  } else {
    res.status(400).json({ success: false, message: 'Invalid action. Use start or stop.' });
  }
});

// Start/stop directory watcher
app.post('/api/directory-watcher/:action', (req, res) => {
  const { action } = req.params;

  if (action === 'start') {
    if (!directoryWatcher) {
      directoryWatcher = new DirectoryWatcher(config);
    }
    directoryWatcher.start();
    res.json({ success: true, message: 'Directory watcher started' });
  } else if (action === 'stop') {
    if (directoryWatcher) {
      directoryWatcher.stop();
    }
    res.json({ success: true, message: 'Directory watcher stopped' });
  } else {
    res.status(400).json({ success: false, message: 'Invalid action. Use start or stop.' });
  }
});

// ================== Glyder Queue Endpoints ==================

// Get pending Glyder invoices
app.get('/api/glyder-queue', async (req, res) => {
  const sqlConfig = {
    server: config.sqlServer.server,
    database: config.sqlServer.database,
    user: config.sqlServer.username,
    password: config.sqlServer.password,
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true
    }
  };

  try {
    const pool = await sql.connect(sqlConfig);
    
    const result = await pool.request()
      .query(`
        SELECT TOP 100
          ID, State, ProcessID, TaskNumber, PDFPath, 
          StartDateTime, EndDateTime, Done, Success, ErrorMessage
        FROM [dbo].[GlyderInvoices]
        WHERE Done = 0
        ORDER BY StartDateTime DESC
      `);
    
    await pool.close();

    res.json({
      success: true,
      count: result.recordset.length,
      invoices: result.recordset
    });

  } catch (error) {
    console.error('Glyder queue error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get completed Glyder invoices
app.get('/api/glyder-completed', async (req, res) => {
  const { limit = 50 } = req.query;
  
  const sqlConfig = {
    server: config.sqlServer.server,
    database: config.sqlServer.database,
    user: config.sqlServer.username,
    password: config.sqlServer.password,
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true
    }
  };

  try {
    const pool = await sql.connect(sqlConfig);
    
    const result = await pool.request()
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT TOP (@Limit)
          ID, State, ProcessID, TaskNumber, PDFPath, 
          StartDateTime, EndDateTime, Done, Success, ErrorMessage
        FROM [dbo].[GlyderInvoices]
        WHERE Done = 1
        ORDER BY EndDateTime DESC
      `);
    
    await pool.close();

    res.json({
      success: true,
      count: result.recordset.length,
      invoices: result.recordset
    });

  } catch (error) {
    console.error('Glyder completed error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ================== Health Check ==================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    exportProcessor: exportProcessor ? exportProcessor.getStatus() : null,
    directoryWatcher: directoryWatcher ? directoryWatcher.getStatus() : null
  });
});

// ================== Start Server ==================

function startServer() {
  // ALWAYS kill any leftover processes on the port BEFORE trying to listen
  // This fixes the #1 cause of service not starting: stale node processes from previous runs
  console.log(`[Startup] Cleaning up port ${PORT} before starting...`);
  killProcessOnPort(PORT);

  // Small delay to let the OS release the port after killing
  setTimeout(() => {
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log(`\n========================================`);
      console.log(`SQL Server Middleware API`);
      console.log(`========================================`);
      console.log(`Running on: http://0.0.0.0:${PORT}`);
      console.log(`\nEndpoints:`);
      console.log(`  Original:`);
      console.log(`    POST /api/test-connection`);
      console.log(`    POST /api/glyder-invoice`);
      console.log(`  Export Processing:`);
      console.log(`    POST /api/process-export`);
      console.log(`    GET  /api/export-status`);
      console.log(`    POST /api/trigger-export-poll`);
      console.log(`    POST /api/export-processor/:action`);
      console.log(`    POST /api/directory-watcher/:action`);
      console.log(`  Glyder Queue:`);
      console.log(`    GET  /api/glyder-queue`);
      console.log(`    GET  /api/glyder-completed`);
      console.log(`  Health:`);
      console.log(`    GET  /api/health`);
      console.log(`\n========================================\n`);

      // Auto-start export processor if enabled
      const hasApiKey = config.supabase?.companyApiKey || config.supabase?.anonKey;
      if (config.export?.enabled && hasApiKey) {
        console.log('Auto-starting export processor...');
        console.log(`Using API key: ${(config.supabase?.companyApiKey || config.supabase?.anonKey)?.substring(0, 20)}...`);
        exportProcessor = new ExportProcessor(config, logger);
        exportProcessor.start();
      } else {
        console.log('Export processor not auto-started (check config)');
        console.log(`  - export.enabled: ${config.export?.enabled}`);
        console.log(`  - companyApiKey: ${config.supabase?.companyApiKey ? 'set' : 'not set'}`);
        console.log(`  - anonKey: ${config.supabase?.anonKey ? 'set' : 'not set'}`);
      }
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`⚠️ Port ${PORT} still in use after cleanup. Force-killing and retrying in 5s...`);
        killProcessOnPort(PORT);
        setTimeout(() => startServer(), 5000);
      } else {
        console.error('Server error (non-fatal):', err.message);
      }
    });
  }, 1500);
}

startServer();
