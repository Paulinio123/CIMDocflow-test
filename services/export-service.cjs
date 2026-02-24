const fs = require("fs");
const path = require("path");
const https = require("https");
const http = require("http");

// Load export settings for Supabase connection
const exportSettingsPath = path.join(__dirname, "..", "export-settings.json");
let CONFIG;
try {
  const exportSettings = JSON.parse(fs.readFileSync(exportSettingsPath, 'utf8'));
  
  // Determine export directory from settings
  const exportDir = exportSettings.export?.directory || exportSettings.exportFolder || "C:/DocflowOut";
  
  CONFIG = {
    paths: {
      export: exportDir,
      processed: path.join(exportDir, "Processed"),
      errors: path.join(exportDir, "Errors"),
    },
    supabase: {
      url: exportSettings.supabase?.url || "https://zlfrslthrfhvmuletyil.supabase.co",
      // Use companyApiKey for authentication (this is the correct key for company-specific exports)
      apiKey: exportSettings.supabase?.companyApiKey || exportSettings.supabase?.anonKey,
      exportApiUrl: exportSettings.exportApiUrl || `${exportSettings.supabase?.url}/functions/v1/export-completed-documents`,
    },
    service: {
      pollInterval: exportSettings.export?.pollIntervalMs || 30000,
    },
  };
  console.log("✅ Configuration loaded from export-settings.json");
  console.log(`📁 Export directory: ${CONFIG.paths.export}`);
  console.log(`🔑 API Key: ${CONFIG.supabase.apiKey?.substring(0, 20)}...`);
} catch (error) {
  console.error("Error loading export-settings.json:", error.message);
  console.error("Using default configuration.");
  CONFIG = {
    paths: {
      export: "C:/DocflowOut",
      processed: "C:/DocflowOut/Processed",
      errors: "C:/DocflowOut/Errors",
    },
    supabase: {
      url: "http://127.0.0.1:54321",
      apiKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0",
      exportApiUrl: "http://127.0.0.1:54321/functions/v1/export-completed-documents",
    },
    service: {
      pollInterval: 30000,
    },
  };
}

// Ensure required directories exist
function ensureDirectories() {
  [CONFIG.paths.export, CONFIG.paths.processed, CONFIG.paths.errors].forEach(
    (dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`Created directory: ${dir}`);
      }
    }
  );
}

async function downloadFile(url, filePath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filePath);
    
    // Use http or https based on the URL protocol
    const protocol = url.startsWith('https:') ? https : http;
    
    protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }
      
      response.pipe(file);
      
      file.on('finish', () => {
        file.close();
        resolve();
      });
      
      file.on('error', (err) => {
        fs.unlink(filePath, () => {});
        reject(err);
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`Created directory: ${dirPath}`);
  }
}

// Process export request from Supabase
async function processExport() {
  try {
    console.log('📡 Fetching export data from Supabase...');
    
    // Build export URL with auto format
    const exportUrl = `${CONFIG.supabase.exportApiUrl}?format=auto`;
    
    // Fetch export data from Supabase Edge Function
    const response = await fetch(exportUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${CONFIG.supabase.apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Export API failed: ${response.status} ${response.statusText}`);
    }

    const exportData = await response.json();
    console.log(`📊 Found ${exportData.total_documents} completed documents`);

    if (!exportData.export_results || exportData.export_results.length === 0) {
      console.log('ℹ️  No documents found for export');
      return true;
    }

    let successCount = 0;
    let errorCount = 0;

    // Process each document
    for (const doc of exportData.export_results) {
      try {
        console.log(`\n📄 Processing: ${doc.document_name}`);
        
        // Use actual workflow name for export directory
        const workflowFolder = doc.workflow;
        const customExportDir = path.join(CONFIG.paths.export, workflowFolder);
        
        // Ensure export directory exists
        ensureDirectoryExists(customExportDir);
        
        // Write XML file
        if (doc.files.xml && doc.files.xml.content) {
          const customXmlPath = path.join(customExportDir, doc.files.xml.fileName);
          fs.writeFileSync(customXmlPath, doc.files.xml.content, 'utf8');
          console.log(`  ✅ XML: ${doc.files.xml.fileName} → ${customExportDir}`);
          
          // Save to processed folder if completed
          const processedWorkflowDir = path.join(CONFIG.paths.processed, workflowFolder);
          ensureDirectoryExists(processedWorkflowDir);
          const processedXmlPath = path.join(processedWorkflowDir, doc.files.xml.fileName);
          fs.copyFileSync(customXmlPath, processedXmlPath);
        }
        
        // Download and save PDF file
        if (doc.files.pdf && doc.files.pdf.url) {
          const customPdfPath = path.join(customExportDir, doc.files.pdf.fileName);
          await downloadFile(doc.files.pdf.url, customPdfPath);
          console.log(`  ✅ PDF: ${doc.files.pdf.fileName} → ${customExportDir}`);
          
          // Save to processed folder
          const processedWorkflowDir = path.join(CONFIG.paths.processed, workflowFolder);
          ensureDirectoryExists(processedWorkflowDir);
          const processedPdfPath = path.join(processedWorkflowDir, doc.files.pdf.fileName);
          fs.copyFileSync(customPdfPath, processedPdfPath);
        }
        
        successCount++;
        
      } catch (error) {
        console.error(`  ❌ Error processing ${doc.document_name}:`, error.message);
        errorCount++;
      }
    }

    console.log(`\n🎉 Export batch completed!`);
    console.log(`✅ Successfully exported: ${successCount} documents`);
    if (errorCount > 0) {
      console.log(`❌ Errors: ${errorCount} documents`);
    }

    return errorCount === 0;
  } catch (error) {
    console.error("Error processing export:", error);
    return false;
  }
}

// Monitoring exports
async function monitorExports() {
  try {
    await processExport();
  } catch (error) {
    console.error("Error in export monitoring:", error);
  }
}

// Initialize monitoring
function startMonitoring() {
  console.log("Export Service Starting...");
  console.log(`Export path: ${CONFIG.paths.export}`);
  console.log(`Supabase URL: ${CONFIG.supabase.url}`);
  console.log(`Poll interval: ${CONFIG.service.pollInterval}ms`);

  ensureDirectories();
  monitorExports();
  setInterval(() => monitorExports(), CONFIG.service.pollInterval);

  console.log("Export monitoring started successfully");
}

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\nShutting down export service...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\nShutting down export service...");
  process.exit(0);
});

startMonitoring();
