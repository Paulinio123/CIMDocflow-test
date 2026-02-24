const fs = require('fs');
const path = require('path');
const sql = require('mssql');

class DirectoryWatcher {
  constructor(config) {
    this.config = config;
    this.isRunning = false;
    this.watchDir = config.directoryWatcher?.inputDirectory || 'E:\\KCN_Share\\Docflowin';
    this.processedCount = 0;
    this.errorCount = 0;
    this.lastError = null;
    this.watcher = null;
  }

  // Start watching the directory
  start() {
    if (this.isRunning) {
      console.log('[DirectoryWatcher] Already running');
      return;
    }

    // Ensure directory exists
    if (!fs.existsSync(this.watchDir)) {
      fs.mkdirSync(this.watchDir, { recursive: true });
      console.log(`[DirectoryWatcher] Created watch directory: ${this.watchDir}`);
    }

    this.isRunning = true;
    console.log(`[DirectoryWatcher] Starting to watch: ${this.watchDir}`);

    // Process any existing files first
    this.processExistingFiles();

    // Watch for new files
    this.watcher = fs.watch(this.watchDir, (eventType, filename) => {
      if (eventType === 'rename' && filename) {
        const filePath = path.join(this.watchDir, filename);
        
        // Small delay to ensure file is fully written
        setTimeout(() => {
          if (fs.existsSync(filePath)) {
            this.processFile(filePath);
          }
        }, 1000);
      }
    });

    console.log('[DirectoryWatcher] Started successfully');
  }

  // Stop watching
  stop() {
    if (!this.isRunning) return;

    this.isRunning = false;
    if (this.watcher) {
      this.watcher.close();
      this.watcher = null;
    }
    console.log('[DirectoryWatcher] Stopped');
  }

  // Process existing files in the directory
  async processExistingFiles() {
    try {
      const files = fs.readdirSync(this.watchDir);
      const jsonFiles = files.filter(f => f.endsWith('.json'));
      
      console.log(`[DirectoryWatcher] Found ${jsonFiles.length} existing JSON files`);
      
      for (const file of jsonFiles) {
        await this.processFile(path.join(this.watchDir, file));
      }
    } catch (error) {
      console.error('[DirectoryWatcher] Error processing existing files:', error.message);
    }
  }

  // Process a single file
  async processFile(filePath) {
    if (!filePath.endsWith('.json')) {
      return; // Only process JSON files
    }

    console.log(`[DirectoryWatcher] Processing file: ${filePath}`);

    try {
      // Read and parse JSON file
      const content = fs.readFileSync(filePath, 'utf8');
      const doc = JSON.parse(content);

      // Write associated files and insert to Glyder
      const result = await this.processDocument(doc);

      // Move processed file to archive
      await this.archiveFile(filePath);

      this.processedCount++;
      console.log(`[DirectoryWatcher] Successfully processed: ${path.basename(filePath)}`);

    } catch (error) {
      this.lastError = error.message;
      this.errorCount++;
      console.error(`[DirectoryWatcher] Error processing ${filePath}:`, error.message);

      // Move to error folder
      await this.moveToErrorFolder(filePath, error.message);
    }
  }

  // Process a document object
  async processDocument(doc) {
    const exportDir = this.config.export?.directory || 'E:\\KCN_Share\\Docflowuit';
    const dateFolder = new Date().toISOString().split('T')[0];
    const outputDir = path.join(exportDir, dateFolder);

    // Ensure output directory exists
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const baseName = doc.documentName || doc.id || `export-${Date.now()}`;
    const sanitizedName = baseName.replace(/[^a-zA-Z0-9_-]/g, '_');

    let pdfPath = null;

    // Write PDF if present
    if (doc.pdfContent) {
      pdfPath = path.join(outputDir, `${sanitizedName}.pdf`);
      const pdfBuffer = Buffer.from(doc.pdfContent, 'base64');
      fs.writeFileSync(pdfPath, pdfBuffer);
      console.log(`[DirectoryWatcher] Written PDF: ${pdfPath}`);
    }

    // Write XML if present
    if (doc.xmlContent) {
      const xmlPath = path.join(outputDir, `${sanitizedName}.xml`);
      fs.writeFileSync(xmlPath, doc.xmlContent, 'utf8');
      console.log(`[DirectoryWatcher] Written XML: ${xmlPath}`);
    }

    // Insert into GlyderInvoices
    await this.insertToGlyder(doc, pdfPath);

    return { success: true };
  }

  // Insert record into GlyderInvoices
  async insertToGlyder(doc, pdfPath) {
    const config = {
      server: this.config.sqlServer.server,
      database: this.config.sqlServer.database,
      user: this.config.sqlServer.username,
      password: this.config.sqlServer.password,
      options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
      }
    };

    const pool = await sql.connect(config);

    try {
      // Use documentName as TaskNumber (filename without extension) if numeric
      let taskNumber = doc.taskNumber;
      if (!taskNumber && doc.documentName) {
        const baseName = doc.documentName.replace(/\.(pdf|xml)$/i, '');
        if (/^\d+$/.test(baseName)) {
          taskNumber = parseInt(baseName, 10);
        }
      }
      if (!taskNumber) {
        taskNumber = Date.now();
      }

      const result = await pool.request()
        .input('State', sql.Int, 6)
        .input('ProcessID', sql.Int, this.config.processId || 1)
        .input('XML', sql.NVarChar(sql.MAX), doc.xmlContent || '')
        .input('PDFPath', sql.NVarChar(500), pdfPath)
        .input('StartDateTime', sql.DateTime, new Date())
        .input('Done', sql.Bit, 0)
        .input('Success', sql.Bit, 0)
        .input('TaskNumber', sql.BigInt, parseInt(taskNumber))
        .query(`
          INSERT INTO [dbo].[GlyderInvoices] 
          (State, ProcessID, XML, PDFPath, StartDateTime, Done, Success, TaskNumber)
          VALUES 
          (@State, @ProcessID, @XML, @PDFPath, @StartDateTime, @Done, @Success, @TaskNumber);
          SELECT SCOPE_IDENTITY() as insertedId;
        `);

      console.log(`[DirectoryWatcher] Inserted GlyderInvoice ID: ${result.recordset[0].insertedId}`);

    } finally {
      await pool.close();
    }
  }

  // Archive processed file
  async archiveFile(filePath) {
    const archiveDir = path.join(path.dirname(filePath), 'processed');
    if (!fs.existsSync(archiveDir)) {
      fs.mkdirSync(archiveDir, { recursive: true });
    }

    const fileName = path.basename(filePath);
    const archivePath = path.join(archiveDir, `${Date.now()}_${fileName}`);
    fs.renameSync(filePath, archivePath);
    console.log(`[DirectoryWatcher] Archived: ${archivePath}`);
  }

  // Move file to error folder
  async moveToErrorFolder(filePath, errorMessage) {
    const errorDir = path.join(path.dirname(filePath), 'errors');
    if (!fs.existsSync(errorDir)) {
      fs.mkdirSync(errorDir, { recursive: true });
    }

    const fileName = path.basename(filePath);
    const errorPath = path.join(errorDir, `${Date.now()}_${fileName}`);
    fs.renameSync(filePath, errorPath);

    // Write error log
    const errorLogPath = errorPath + '.error.txt';
    fs.writeFileSync(errorLogPath, `Error: ${errorMessage}\nTimestamp: ${new Date().toISOString()}`);

    console.log(`[DirectoryWatcher] Moved to error folder: ${errorPath}`);
  }

  // Get status
  getStatus() {
    return {
      isRunning: this.isRunning,
      watchDirectory: this.watchDir,
      processedCount: this.processedCount,
      errorCount: this.errorCount,
      lastError: this.lastError
    };
  }
}

module.exports = DirectoryWatcher;
