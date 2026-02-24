const fs = require('fs');
const path = require('path');

class Logger {
  constructor(logDir, prefix = 'export-service', options = {}) {
    this.logDir = logDir;
    this.prefix = prefix;
    this.stream = null;
    this.currentDate = null;
    this._originalConsoleLog = console.log;
    this._originalConsoleError = console.error;
    this._originalConsoleWarn = console.warn;

    // Safeguards against runaway log files
    this.maxFileSizeBytes = options.maxFileSizeBytes || 50 * 1024 * 1024; // 50MB default
    this.maxLogAgeDays = options.maxLogAgeDays || 7;
    this._lastErrors = new Map(); // key -> timestamp for deduplication
    this._dedupeWindowMs = options.dedupeWindowMs || 60_000; // 1 minute
    this._currentFileSize = 0;

    // Ensure log directory exists
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    this._openStream();
    this._cleanupOldLogs();
  }

  _getLogFileName() {
    const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    return path.join(this.logDir, `${this.prefix}_${date}.log`);
  }

  _openStream() {
    const today = new Date().toISOString().split('T')[0];
    
    // Rotate if date changed
    if (this.stream && this.currentDate !== today) {
      this.stream.end();
      this.stream = null;
    }

    if (!this.stream) {
      this.currentDate = today;
      const logFile = this._getLogFileName();
      this.stream = fs.createWriteStream(logFile, { flags: 'a' });
      // Track current file size
      try {
        const stats = fs.statSync(logFile);
        this._currentFileSize = stats.size;
      } catch {
        this._currentFileSize = 0;
      }
    }
  }

  _isDuplicate(key) {
    const now = Date.now();
    const lastSeen = this._lastErrors.get(key);
    if (lastSeen && (now - lastSeen) < this._dedupeWindowMs) {
      return true;
    }
    this._lastErrors.set(key, now);
    // Prevent the dedup map from growing forever
    if (this._lastErrors.size > 500) {
      const cutoff = now - this._dedupeWindowMs;
      for (const [k, t] of this._lastErrors) {
        if (t < cutoff) this._lastErrors.delete(k);
      }
    }
    return false;
  }

  _cleanupOldLogs() {
    try {
      const files = fs.readdirSync(this.logDir);
      const cutoff = Date.now() - (this.maxLogAgeDays * 24 * 60 * 60 * 1000);
      for (const file of files) {
        if (!file.startsWith(this.prefix) || !file.endsWith('.log')) continue;
        const filePath = path.join(this.logDir, file);
        try {
          const stats = fs.statSync(filePath);
          if (stats.mtimeMs < cutoff) {
            fs.unlinkSync(filePath);
          }
        } catch { /* ignore */ }
      }
    } catch { /* ignore */ }
  }

  _formatMessage(level, args) {
    const timestamp = new Date().toISOString();
    const message = args.map(a => 
      typeof a === 'object' ? JSON.stringify(a) : String(a)
    ).join(' ');
    return `[${timestamp}] [${level}] ${message}`;
  }

  _write(level, args) {
    this._openStream(); // Handle date rotation
    
    // Skip if file is already too large
    if (this._currentFileSize >= this.maxFileSizeBytes) {
      return;
    }

    const formatted = this._formatMessage(level, args);
    const bytes = Buffer.byteLength(formatted + '\n', 'utf8');
    this.stream.write(formatted + '\n');
    this._currentFileSize += bytes;

    // Log a warning once when approaching the limit
    if (this._currentFileSize >= this.maxFileSizeBytes) {
      const warning = `[${new Date().toISOString()}] [WARN] Log file size limit reached (${this.maxFileSizeBytes} bytes). Further writes suppressed until next day.\n`;
      this.stream.write(warning);
    }
  }

  /**
   * Write an export event to the log file.
   * Use this for successful exports and important export errors only.
   */
  logExport(documentName, status, details = '') {
    const detailStr = details ? ` - ${details}` : '';
    this._write('EXPORT', [`${status}: ${documentName}${detailStr}`]);
  }

  /**
   * Intercept console output but ONLY write errors and fatals to the log file.
   * Regular console.log output goes to stdout only (not to file).
   * This keeps log files small and focused on exports + errors.
   */
  interceptConsole() {
    const self = this;

    // Safe write to stdout/stderr - ignore EPIPE errors (broken pipe in Windows services)
    function safeConsoleWrite(fn, args) {
      try {
        fn.apply(console, args);
      } catch (e) {
        // Ignore EPIPE - stdout/stderr pipe doesn't exist in Windows service context
      }
    }

    // console.log -> stdout only, NOT written to file
    console.log = function (...args) {
      safeConsoleWrite(self._originalConsoleLog, args);
    };

    // console.error -> stdout + file (with deduplication)
    console.error = function (...args) {
      safeConsoleWrite(self._originalConsoleError, args);
      const key = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ').substring(0, 200);
      if (!self._isDuplicate(key)) {
        self._write('ERROR', args);
      }
    };

    // console.warn -> stdout only, NOT written to file
    console.warn = function (...args) {
      safeConsoleWrite(self._originalConsoleWarn, args);
    };

    // Handle uncaught errors (with deduplication)
    process.on('uncaughtException', (err) => {
      // Ignore EPIPE errors entirely - they're caused by broken stdout/stderr in Windows services
      if (err.code === 'EPIPE') return;
      
      const key = `uncaught:${err.message}`;
      if (!self._isDuplicate(key)) {
        self._write('FATAL', [`Uncaught Exception: ${err.message}`, err.stack]);
      }
      safeConsoleWrite(self._originalConsoleError, ['FATAL Uncaught Exception:', err]);
    });

    process.on('unhandledRejection', (reason) => {
      const key = `rejection:${reason}`;
      if (!self._isDuplicate(key)) {
        self._write('FATAL', [`Unhandled Rejection: ${reason}`]);
      }
      safeConsoleWrite(self._originalConsoleError, ['FATAL Unhandled Rejection:', reason]);
    });

    // Log service start
    this._write('INFO', ['Service started']);
    this._originalConsoleLog.call(console, `[Logger] Logging exports to: ${this._getLogFileName()}`);
  }

  close() {
    if (this.stream) {
      this.stream.end();
      this.stream = null;
    }
    // Restore originals
    console.log = this._originalConsoleLog;
    console.error = this._originalConsoleError;
    console.warn = this._originalConsoleWarn;
  }
}

module.exports = Logger;
