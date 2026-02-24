import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

// Load configuration from settings file
let config;
try {
  const configData = fs.readFileSync('./export-settings.json', 'utf8');
  config = JSON.parse(configData);
  console.log('✅ Configuration loaded from export-settings.json');
} catch (error) {
  console.error('❌ Failed to load export-settings.json:', error.message);
  console.error('Please ensure export-settings.json exists and is properly formatted.');
  process.exit(1);
}

// Configuration from settings file
const EXPORT_API_URL = config.exportApiUrl;
const BASE_EXPORT_PATH = config.exportFolder;
const SUPABASE_URL = config.supabase.url;
const SUPABASE_ANON_KEY = config.supabase.anonKey;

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

async function exportToDocflowuit() {
  try {
    console.log('🚀 Starting automatic export to Docflowuit...');
    
    // Build export URL with auto format
    const exportUrl = `${EXPORT_API_URL}?format=auto`;
    
    console.log('📡 Fetching export data...');
    
    // Fetch export data from API
    const response = await fetch(exportUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Export API failed: ${response.status} ${response.statusText}`);
    }

    const exportData = await response.json();
    console.log(`📊 Found ${exportData.total_documents} completed documents`);

    if (!exportData.export_results || exportData.export_results.length === 0) {
      console.log('❌ No documents found for export');
      return;
    }

    let successCount = 0;
    let errorCount = 0;

    // Process each document
    for (const doc of exportData.export_results) {
      try {
        console.log(`\n📄 Processing: ${doc.document_name}`);
        
        // Use actual workflow name for export directory
        const workflowFolder = doc.workflow;
        const customExportDir = path.join(BASE_EXPORT_PATH, workflowFolder);
        
        // Ensure export directory exists
        ensureDirectoryExists(customExportDir);
        
        // Write XML file with custom path
        if (doc.files.xml && doc.files.xml.content) {
          const customXmlPath = path.join(customExportDir, doc.files.xml.fileName);
          fs.writeFileSync(customXmlPath, doc.files.xml.content, 'utf8');
          console.log(`  ✅ XML: ${doc.files.xml.fileName} → ${customXmlPath}`);
        }
        
        // Download and save PDF file with custom path
        if (doc.files.pdf && doc.files.pdf.url) {
          const customPdfPath = path.join(customExportDir, doc.files.pdf.fileName);
          await downloadFile(doc.files.pdf.url, customPdfPath);
          console.log(`  ✅ PDF: ${doc.files.pdf.fileName} → ${customPdfPath}`);
        }
        
        successCount++;
        
      } catch (error) {
        console.error(`  ❌ Error processing ${doc.document_name}:`, error.message);
        errorCount++;
      }
    }

    console.log(`\n🎉 Export completed!`);
    console.log(`✅ Successfully exported: ${successCount} documents`);
    if (errorCount > 0) {
      console.log(`❌ Errors: ${errorCount} documents`);
    }
    console.log(`📁 Files exported to: ${BASE_EXPORT_PATH}`);
    
  } catch (error) {
    console.error('💥 Export failed:', error.message);
    process.exit(1);
  }
}

// Run the export
exportToDocflowuit();