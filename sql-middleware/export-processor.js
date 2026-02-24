const fs = require('fs').promises;
const fsSync = require('fs'); // Alleen voor sync checks bij start
const path = require('path');
const sql = require('mssql');

class ExportProcessor {
  constructor(config, logger = null) {
    this.config = config;
    this.isRunning = false;
    this.isPolling = false; // Lock om dubbele polls te voorkomen
    
    // Stats & State
    this.lastPollTime = null;
    this.processedCount = 0;
    this.errorCount = 0;
    this.lastError = null;
    
    // SQL Pool cache
    this.pool = null;
    this._columnCache = {};
    this.logger = logger;
    
    // SQL reconnect backoff
    this._sqlRetryCount = 0;
    this._maxSqlRetries = 5;
    this._sqlBackoffMs = 60000; // Start at 1 min, doubles each failure
    
    // Adaptive Polling
    this.minInterval = config.export.pollIntervalMs || 30000;
    this.maxInterval = 300000; // Max 5 min wachten
    this.currentInterval = this.minInterval;
    this.consecutiveEmptyScans = 0;
  }

  // ==========================================
  // LIFECYCLE MANAGEMENT
  // ==========================================

  async start() {
    if (this.isRunning) {
      console.log('[ExportProcessor] Already running');
      return;
    }

    this.isRunning = true;
    console.log('[ExportProcessor] Starting optimized export processor...');
    console.log(`[ExportProcessor] Export directory: ${this.config.export.directory}`);

    await this.ensureDirectoryExists(this.config.export.directory);
    
    // 1. Start SQL Connection Pool (Persistent)
    await this.connectSql();

    // 2. Start Recursive Polling Loop
    this.runLoop();
  }

  async stop() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    console.log('[ExportProcessor] Stopping...');
    
    // Close SQL Pool
    if (this.pool) {
      try {
        await this.pool.close();
        console.log('[ExportProcessor] SQL Pool closed');
      } catch (err) {
        console.error('[ExportProcessor] Error closing SQL pool:', err);
      }
      this.pool = null;
    }
  }

  // ==========================================
  // SQL CONNECTION POOLING
  // ==========================================
  
  async connectSql() {
    try {
      if (this.pool && this.pool.connected) return; // Already connected

      // Backoff: if we've failed before, wait longer between retries
      if (this._sqlRetryCount > 0) {
        const backoff = Math.min(this._sqlBackoffMs * Math.pow(2, this._sqlRetryCount - 1), 600000); // Max 10 min
        console.log(`[ExportProcessor] SQL reconnect attempt ${this._sqlRetryCount}/${this._maxSqlRetries} (backoff: ${Math.round(backoff/1000)}s)`);
      }

      // Close stale pool if exists
      if (this.pool) {
        try { await this.pool.close(); } catch { /* ignore */ }
        this.pool = null;
      }

      const sqlConfig = {
        server: this.config.sqlServer.server,
        database: this.config.sqlServer.database,
        user: this.config.sqlServer.username,
        password: this.config.sqlServer.password,
        options: {
          encrypt: false,
          trustServerCertificate: true,
          enableArithAbort: true,
          max: 10,
          min: 0,
          idleTimeoutMillis: 30000,
          connectTimeout: 15000 // 15s timeout instead of hanging
        }
      };

      this.pool = await sql.connect(sqlConfig);
      this._sqlRetryCount = 0; // Reset on success
      console.log('[ExportProcessor] ✅ SQL Connection Pool established');
    } catch (error) {
      this._sqlRetryCount++;
      this.pool = null;
      
      // Only log unique errors (don't flood with "connection refused" every cycle)
      if (this._sqlRetryCount <= 3 || this._sqlRetryCount % 10 === 0) {
        console.error(`[ExportProcessor] ❌ SQL Connection Failed (attempt ${this._sqlRetryCount}):`, error.message);
      }
      this.lastError = `SQL Init Error: ${error.message}`;
    }
  }

  // ==========================================
  // MAIN LOOP (ADAPTIVE POLLING)
  // ==========================================

  async runLoop() {
    if (!this.isRunning) return;

    try {
      await this.poll();
    } catch (error) {
      console.error('[ExportProcessor] Critical Loop Error:', error.message);
    } finally {
      if (this.isRunning) {
        setTimeout(() => this.runLoop(), this.currentInterval);
      }
    }
  }

  async poll() {
    if (!this.config.export.enabled) return;
    if (this.isPolling) return;

    this.isPolling = true;
    this.lastPollTime = new Date();

    try {
      // Reconnect SQL if dropped (with backoff protection)
      if (!this.pool || !this.pool.connected) {
        // If we've failed too many times, skip this cycle and just wait
        if (this._sqlRetryCount >= this._maxSqlRetries) {
          if (this._sqlRetryCount === this._maxSqlRetries || this._sqlRetryCount % 20 === 0) {
            console.log(`[ExportProcessor] SQL unreachable after ${this._sqlRetryCount} attempts. Will keep trying every 20 cycles.`);
          }
          this._sqlRetryCount++;
          // Periodically try to reconnect (every 20 cycles)
          if (this._sqlRetryCount % 20 === 0) {
            await this.connectSql();
          }
          this.isPolling = false;
          return;
        }
        await this.connectSql();
      }

      // Fetch documents
      const documents = await this.fetchPendingExports();

      if (documents && documents.length > 0) {
        console.log(`[ExportProcessor] Processing batch of ${documents.length} documents...`);
        
        // Reset adaptive polling (we found work!)
        this.currentInterval = this.minInterval;
        this.consecutiveEmptyScans = 0;

        // Process in Parallel (chunks of 5)
        const BATCH_SIZE = 5;
        for (let i = 0; i < documents.length; i += BATCH_SIZE) {
          const batch = documents.slice(i, i + BATCH_SIZE);
          await Promise.allSettled(batch.map(doc => this.processDocument(doc)));
        }

      } else {
        // No work found -> fixed interval, no backoff
        this.consecutiveEmptyScans++;
        this.currentInterval = this.minInterval;
        const nextSec = Math.round(this.currentInterval / 1000);
        if (this.consecutiveEmptyScans <= 3 || this.consecutiveEmptyScans % 10 === 0) {
          console.log(`[ExportProcessor] No exports found. Next check in ${nextSec}s`);
        }
      }

    } catch (error) {
      this.lastError = error.message;
      this.errorCount++;
      // Only log every Nth consecutive error to prevent log flooding
      if (this.errorCount <= 3 || this.errorCount % 10 === 0) {
        console.error(`[ExportProcessor] Poll cycle failed (error #${this.errorCount}):`, error.message);
      }
    } finally {
      this.isPolling = false;
    }
  }

  // ==========================================
  // CORE LOGIC
  // ==========================================

  async fetchPendingExports() {
    const apiKey = this.config.supabase.companyApiKey || this.config.supabase.anonKey;
    
    let response;
    try {
      response = await fetch(
        `${this.config.supabase.url}/functions/v1/export-completed-documents?format=directory&pending_only=true`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          signal: AbortSignal.timeout(30000) // 30s timeout to prevent hanging requests
        }
      );
    } catch (fetchError) {
      // Network error (DNS, timeout, connection refused) — return empty, don't throw
      // This prevents the poll loop from logging an error every 60 seconds when Supabase is unreachable
      if (this.consecutiveEmptyScans <= 3 || this.consecutiveEmptyScans % 10 === 0) {
        console.error(`[ExportProcessor] Supabase unreachable: ${fetchError.message}`);
      }
      return [];
    }

    // Non-JSON response (e.g. HTML error page) — return empty instead of throwing
    const contentType = response.headers.get("content-type");
    if (!contentType?.includes("application/json")) {
      if (this.consecutiveEmptyScans <= 3 || this.consecutiveEmptyScans % 10 === 0) {
        console.error(`[ExportProcessor] Expected JSON but got ${contentType} (HTTP ${response.status})`);
      }
      return [];
    }

    if (!response.ok) {
      if (this.consecutiveEmptyScans <= 3 || this.consecutiveEmptyScans % 10 === 0) {
        console.error(`[ExportProcessor] Supabase API error: ${response.status}`);
      }
      return [];
    }

    const data = await response.json();
    return data.export_results || data.documents || [];
  }

  async processDocument(doc) {
    const documentName = doc.document_name || doc.documentName || `doc_${doc.document_id}`;
    const documentId = doc.document_id || doc.id;
    
    try {
      // 1. Write Files (with PDF URL download support)
      const filePaths = await this.writeFilesToDirectory(doc);

      // 2. Verify files actually exist on disk
      if (filePaths.xmlPath) {
        try {
          await fs.access(filePaths.xmlPath);
        } catch {
          throw new Error(`XML file was not written to disk: ${filePaths.xmlPath}`);
        }
      }
      if (filePaths.pdfPath) {
        try {
          await fs.access(filePaths.pdfPath);
        } catch {
          throw new Error(`PDF file was not written to disk: ${filePaths.pdfPath}`);
        }
      }

      // 3. Insert SQL (Using persistent pool)
      const insertedId = await this.insertToGlyder(doc, filePaths.pdfPath);

      // 4. CRITICAL: Mark as exported ONLY after successful file write + SQL insert
      //    This is NOT optional - without this, the document will be re-exported next cycle
      await this.markAsProcessed(documentId, insertedId, filePaths.pdfPath, filePaths.xmlPath);

      this.processedCount++;
      console.log(`[ExportProcessor] ✅ Processed & confirmed: ${documentName}`);
      if (this.logger) {
        this.logger.logExport(documentName, 'SUCCESS', `ID: ${documentId}`);
      }

    } catch (error) {
      console.error(`[ExportProcessor] ❌ Failed ${documentName}:`, error.message);
      this.errorCount++;
      if (this.logger) {
        this.logger.logExport(documentName, 'FAILED', error.message);
      }
      
      // Report error back so the document stays as NOT exported (will retry next cycle)
      await this.reportExportError(documentId, error.message);
    }
  }

  async writeFilesToDirectory(doc) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    let baseName = (doc.document_name || doc.documentName || `export-${timestamp}`).replace(/\.(pdf|xml)$/i, '');
    const sanitizedName = baseName.replace(/[<>:"/\\|?*]/g, '_');

    // Organized by date
    const dateFolder = new Date().toISOString().split('T')[0];
    const exportDir = path.join(this.config.export.directory, dateFolder);
    await this.ensureDirectoryExists(exportDir);

    const result = { pdfPath: null, xmlPath: null };
    const writePromises = [];

    // PDF - check for embedded content first, then download from URL
    const pdfContent = doc.files?.pdf?.content || doc.pdfContent;
    const pdfUrl = doc.files?.pdf?.url || null;
    
    if (pdfContent) {
      // PDF content is embedded (base64 or byte array)
      const pdfPath = path.join(exportDir, `${sanitizedName}.pdf`);
      const buffer = Buffer.isBuffer(pdfContent) ? pdfContent : 
                     Buffer.from(pdfContent, Array.isArray(pdfContent) ? undefined : 'base64');
      
      writePromises.push(fs.writeFile(pdfPath, buffer).then(() => {
        result.pdfPath = pdfPath;
        console.log(`[ExportProcessor] Written PDF (embedded): ${pdfPath} (${buffer.length} bytes)`);
      }));
    } else if (pdfUrl) {
      // PDF must be downloaded from URL
      const pdfPath = path.join(exportDir, `${sanitizedName}.pdf`);
      writePromises.push(
        this.downloadFile(pdfUrl, pdfPath).then(() => {
          result.pdfPath = pdfPath;
        })
      );
    }

    // XML
    const xmlContent = doc.files?.xml?.content || doc.xmlContent;
    if (xmlContent) {
      const xmlPath = path.join(exportDir, `${sanitizedName}.xml`);
      
      writePromises.push(fs.writeFile(xmlPath, xmlContent, 'utf8').then(() => {
        result.xmlPath = xmlPath;
        console.log(`[ExportProcessor] Written XML: ${xmlPath}`);
      }));
    }

    await Promise.all(writePromises);
    return result;
  }

  // Download a file from URL and save to disk
  async downloadFile(url, destPath) {
    console.log(`[ExportProcessor] Downloading file from: ${url.substring(0, 80)}...`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`PDF download failed: HTTP ${response.status} from ${url.substring(0, 60)}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    if (buffer.length < 100) {
      throw new Error(`PDF download too small (${buffer.length} bytes) - likely an error response`);
    }
    
    await fs.writeFile(destPath, buffer);
    console.log(`[ExportProcessor] Written PDF (downloaded): ${destPath} (${buffer.length} bytes)`);
  }

  async insertToGlyder(doc, pdfPath) {
    if (!this.pool) throw new Error("SQL Pool not connected");

    // TaskNumber logic
    let taskNumber = doc.taskNumber;
    const baseName = (doc.document_name || doc.documentName || '').replace(/\.(pdf|xml)$/i, '');
    
    if (!taskNumber && baseName) {
        if (/^\d+$/.test(baseName)) {
            taskNumber = parseInt(baseName, 10);
        } else {
            const match = baseName.match(/(\d+)/);
            if (match) taskNumber = parseInt(match[1], 10);
        }
    }
    if (!taskNumber) taskNumber = Date.now() % 1000000000;

    // Check Columns (Cached)
    const hasAudit = await this.checkColumnExists('AuditTrailUpdated');

    const request = this.pool.request()
        .input('State', sql.Int, 6)
        .input('ProcessID', sql.Int, parseInt(doc.process_id) || this.config.processId || 1)
        .input('XML', sql.NVarChar(sql.MAX), doc.files?.xml?.content || doc.xmlContent || '')
        .input('PDFPath', sql.NVarChar(500), pdfPath || '')
        .input('StartDateTime', sql.DateTime, new Date())
        .input('Done', sql.Bit, 0)
        .input('Success', sql.Bit, 0)
        .input('TaskNumber', sql.Int, taskNumber);

    let query = `
      INSERT INTO [dbo].[GlyderInvoices] 
      (State, ProcessID, XML, PDFPath, StartDateTime, Done, Success, TaskNumber ${hasAudit ? ', AuditTrailUpdated' : ''})
      VALUES 
      (@State, @ProcessID, @XML, @PDFPath, @StartDateTime, @Done, @Success, @TaskNumber ${hasAudit ? ', 0' : ''});
      SELECT SCOPE_IDENTITY() as insertedId;
    `;

    const result = await request.query(query);
    return result.recordset[0].insertedId;
  }

  async checkColumnExists(columnName) {
    if (this._columnCache[columnName] !== undefined) return this._columnCache[columnName];
    if (!this.pool) return false;

    try {
      const result = await this.pool.request()
        .input('col', sql.NVarChar(128), columnName)
        .query(`SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='GlyderInvoices' AND COLUMN_NAME=@col`);
      
      const exists = result.recordset[0].c > 0;
      this._columnCache[columnName] = exists;
      return exists;
    } catch {
      return false;
    }
  }

  // CRITICAL: Mark as exported ONLY after confirmed file write + SQL insert
  async markAsProcessed(instanceId, glyderInvoiceId, pdfPath, xmlPath) {
    if (!instanceId) return;

    const apiKey = this.config.supabase.companyApiKey || this.config.supabase.anonKey;

    try {
      const response = await fetch(`${this.config.supabase.url}/functions/v1/mark-export-processed`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          instanceId,
          glyderInvoiceId,
          pdfPath,
          xmlPath,
          processedAt: new Date().toISOString()
        }),
        signal: AbortSignal.timeout(15000)
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[ExportProcessor] ⚠️ Export confirmation failed for ${instanceId}: ${response.status} - ${errorText.substring(0, 100)}`);
      } else {
        console.log(`[ExportProcessor] ✅ Export confirmed in Supabase: ${instanceId}`);
      }
    } catch (e) {
      // Network error during confirmation — log once, don't throw (document will retry)
      console.error(`[ExportProcessor] ⚠️ Could not confirm export for ${instanceId}: ${e.message}`);
    }
  }

  // Report export error back to Supabase (document stays NOT exported, will retry)
  async reportExportError(instanceId, errorMessage) {
    if (!instanceId) return;

    const apiKey = this.config.supabase.companyApiKey || this.config.supabase.anonKey;

    try {
      await fetch(`${this.config.supabase.url}/functions/v1/mark-export-processed`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          instanceId,
          error: errorMessage,
          processedAt: new Date().toISOString()
        })
      });
    } catch (e) {
      console.error(`[ExportProcessor] Could not report error for ${instanceId}:`, e.message);
    }
  }

  async ensureDirectoryExists(dirPath) {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  }

  getStatus() {
    return {
      isRunning: this.isRunning,
      lastPoll: this.lastPollTime,
      processed: this.processedCount,
      errors: this.errorCount,
      sqlStatus: this.pool && this.pool.connected ? 'Connected' : 'Disconnected'
    };
  }
}

module.exports = ExportProcessor;
