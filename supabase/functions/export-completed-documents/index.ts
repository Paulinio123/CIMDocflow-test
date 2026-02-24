import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WorkflowHistory {
  step_name: string;
  department_name: string;
  user_email?: string;
  action_taken?: string;
  comments?: string;
  completed_at?: string;
  status: string;
}

interface CompletedDocument {
  workflow_instance_id: string;
  instance_id: string;
  document_name: string;
  workflow_name: string;
  workflow_id: string;
  process_id: string | null;
  completed_at: string;
  document_data: any;
  history: WorkflowHistory[];
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const workflowId = url.searchParams.get('workflow_id');
    const fromDate = url.searchParams.get('from_date');
    const toDate = url.searchParams.get('to_date');
    const format = url.searchParams.get('format') || 'json'; // json, csv, or zip

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // ========== API KEY VALIDATION ==========
    // Get API key from Authorization header (format: "Bearer dk_xxx" or just "dk_xxx")
    const authHeader = req.headers.get('authorization') || '';
    console.log('Auth header received:', authHeader.substring(0, 30) + '...');
    
    const apiKey = authHeader.replace('Bearer ', '').trim();
    console.log('API key extracted:', apiKey.substring(0, 20) + '...');
    
    let companyId: string | null = null;
    
    // Check if it's a company API key (starts with dk_)
    if (apiKey && apiKey.startsWith('dk_')) {
      console.log('Validating company API key starting with dk_...');
      
      // Validate API key and get associated company
      const { data: apiKeyData, error: apiKeyError } = await supabase
        .from('company_api_keys')
        .select('company_id, is_active, name')
        .eq('api_key', apiKey)
        .eq('is_active', true)
        .maybeSingle();
      
      if (apiKeyError || !apiKeyData) {
        console.error('Invalid or inactive API key:', apiKeyError?.message || 'Key not found');
        return new Response(
          JSON.stringify({ error: 'Invalid or inactive API key' }),
          { 
            status: 401, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
      
      companyId = apiKeyData.company_id;
      console.log(`API key validated for company: ${companyId} (${apiKeyData.name})`);
      
      // Update last_used_at for the API key
      await supabase
        .from('company_api_keys')
        .update({ last_used_at: new Date().toISOString() })
        .eq('api_key', apiKey);
    } else {
      // If no company API key provided, check if using service role or anon key
      // For anon key without company API key, we require explicit company filtering
      console.log('No company API key provided - exports will be filtered by company_id parameter or disabled');
      
      // Allow passing company_id as query parameter for backward compatibility
      const queryCompanyId = url.searchParams.get('company_id');
      if (queryCompanyId) {
        companyId = queryCompanyId;
        console.log(`Using company_id from query parameter: ${companyId}`);
      }
    }

    console.log('Export request:', { workflowId, fromDate, toDate, format, companyId });

    // ========== BATCH SIZE LIMIT to prevent memory overflow ==========
    const BATCH_SIZE = 10; // Process max 10 documents per call to stay within memory limits
    const batchOffset = parseInt(url.searchParams.get('offset') || '0');

    // Build query for completed workflow instances that haven't been exported yet
    let query = supabase
      .from('workflow_instances')
      .select(`
        id,
        workflow_id,
        company_id,
        document_data,
        status,
        completed_at,
        created_at,
        exported_to_docflowuit,
        exported_at,
        workflows!inner(name)
      `)
      .eq('status', 'completed')
      .eq('exported_to_docflowuit', false); // Only get documents that haven't been exported

    // ========== CRITICAL: Filter by company_id ==========
    // This ensures documents from one company are NEVER exported to another
    if (companyId) {
      query = query.eq('company_id', companyId);
      console.log(`Filtering exports for company: ${companyId}`);
    } else {
      // If no company specified, return empty - this prevents accidental cross-company exports
      console.warn('No company_id specified - returning empty results for security');
      return new Response(
        JSON.stringify({
          export_date: new Date().toISOString(),
          total_documents: 0,
          filters: { workflowId, fromDate, toDate },
          documents: [],
          warning: 'No company API key or company_id provided. Please use a valid company API key.'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Add filters
    if (workflowId) {
      query = query.eq('workflow_id', workflowId);
    }
    if (fromDate) {
      query = query.gte('completed_at', fromDate);
    }
    if (toDate) {
      query = query.lte('completed_at', toDate);
    }

    // Apply batch limit and offset
    const { data: completedInstances, error: instancesError } = await query
      .order('completed_at', { ascending: true }) // Process oldest first
      .range(batchOffset, batchOffset + BATCH_SIZE - 1);

    if (instancesError) {
      console.error('Error fetching completed instances:', instancesError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch completed documents' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Found ${completedInstances?.length || 0} completed instances`);

    // Fetch all workflow process mappings for quick lookup
    const workflowIds = [...new Set(completedInstances?.map(i => i.workflow_id) || [])];
    let processMappings: Record<string, string> = {};
    
    if (workflowIds.length > 0) {
      const { data: mappings } = await supabase
        .from('workflow_process_mappings')
        .select('workflow_id, process_name')
        .in('workflow_id', workflowIds);
      
      if (mappings) {
        processMappings = mappings.reduce((acc: Record<string, string>, m: any) => {
          acc[m.workflow_id] = m.process_name;
          return acc;
        }, {});
      }
      console.log('Process mappings loaded:', processMappings);
    }

    const exportData: CompletedDocument[] = [];

    // Process each completed instance
    for (const instance of completedInstances || []) {
      console.log(`Processing instance: ${instance.id}`);
      
      // Get workflow history for this instance
      const { data: tasks, error: tasksError } = await supabase
        .from('workflow_tasks')
        .select(`
          *,
          workflow_steps!inner (
            name,
            step_name,
            departments (name)
          )
        `)
        .eq('workflow_instance_id', instance.id)
        .order('created_at');

      if (tasksError) {
        console.error('Error fetching tasks for instance:', instance.id, tasksError);
        continue;
      }

      // Get user emails for the tasks
      const userIds = tasks?.map(t => t.assigned_user_id).filter(Boolean) || [];
      let userProfiles: any[] = [];
      
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, email')
          .in('user_id', userIds);
        
        userProfiles = profiles || [];
      }

      // Build history
      const history: WorkflowHistory[] = (tasks || []).map(task => {
        const userProfile = userProfiles.find(p => p.user_id === task.assigned_user_id);
        
        return {
          step_name: task.workflow_steps?.step_name || task.workflow_steps?.name || 'Unknown Step',
          department_name: task.workflow_steps?.departments?.name || 'Unknown Department',
          user_email: userProfile?.email,
          action_taken: task.action_taken,
          comments: task.comments,
          completed_at: task.completed_at,
          status: task.status
        };
      });

      // Extract document information
      const documentData = instance.document_data;
      const documentName = documentData?.fileName || documentData?.fields?.find((f: any) => f.name === 'FileName')?.value || 'Unknown Document';

      // Get process_id from mappings
      const processId = processMappings[instance.workflow_id] || null;

      exportData.push({
        workflow_instance_id: instance.id,
        instance_id: instance.id,
        document_name: documentName,
        workflow_name: (instance.workflows as any)?.name || 'Unknown Workflow',
        workflow_id: instance.workflow_id,
        process_id: processId,
        completed_at: instance.completed_at,
        document_data: documentData,
        history: history
      });
    }

    console.log(`Processed ${exportData.length} documents for export (batch size: ${BATCH_SIZE}, offset: ${batchOffset})`);

    // Check if there are more documents to process
    const hasMore = exportData.length === BATCH_SIZE;
    const nextOffset = hasMore ? batchOffset + BATCH_SIZE : null;

    // Return data based on requested format
    if (format === 'csv') {
      return generateCSVExport(exportData);
    } else if (format === 'zip' || format === 'auto' || format === 'directory') {
      return await generateDirectoryExport(supabase, exportData, hasMore, nextOffset);
    } else {
      // Default JSON format with pagination info
      return new Response(
        JSON.stringify({
          export_date: new Date().toISOString(),
          total_documents: exportData.length,
          batch_size: BATCH_SIZE,
          offset: batchOffset,
          has_more: hasMore,
          next_offset: nextOffset,
          filters: { workflowId, fromDate, toDate },
          documents: exportData
        }, null, 2),
        { 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json',
            'Content-Disposition': `attachment; filename="completed_documents_${new Date().toISOString().split('T')[0]}.json"`
          } 
        }
      );
    }

  } catch (error) {
    console.error('Error in export function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function generateCSVExport(documents: CompletedDocument[]): Response {
  console.log('Generating CSV export');
  
  const csvHeaders = [
    'Document Name',
    'Workflow Name',
    'Completed Date',
    'Total Steps',
    'Final Action',
    'File Type',
    'Invoice Number',
    'Total Amount',
    'History Summary'
  ];

  const csvRows = documents.map(doc => {
    const finalAction = doc.history
      .filter(h => h.completed_at)
      .sort((a, b) => new Date(b.completed_at!).getTime() - new Date(a.completed_at!).getTime())[0]?.action_taken || 'Unknown';
    
    const invoiceNumber = doc.document_data?.fields?.find((f: any) => f.name === 'Factuurnummer')?.value || '';
    const totalAmount = doc.document_data?.fields?.find((f: any) => f.name === 'Factuurbedrag')?.value || '';
    
    const historySummary = doc.history
      .filter(h => h.action_taken)
      .map(h => `${h.step_name}: ${h.action_taken}`)
      .join('; ');

    return [
      doc.document_name,
      doc.workflow_name,
      doc.completed_at,
      doc.history.length.toString(),
      finalAction,
      doc.document_data?.fileType || '',
      invoiceNumber,
      totalAmount,
      historySummary
    ].map(field => `"${field.replace(/"/g, '""')}"`).join(',');
  });

  const csvContent = [csvHeaders.join(','), ...csvRows].join('\n');

  return new Response(csvContent, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="completed_documents_${new Date().toISOString().split('T')[0]}.csv"`
    }
  });
}

// ZIP Export with proper XML format and folder structure for local directories
async function generateZipExport(supabase: any, documents: CompletedDocument[]): Promise<Response> {
  console.log('Generating ZIP export with proper XML format and folder structure...');
  
  const processedDocuments = await Promise.all(
    documents.map(async (doc) => {
      // Generate XML in the specified format
      const xmlContent = await generateDocumentXML(doc);
      
      // Get workflow name for folder structure (clean for folder name)
      const workflowName = (doc.workflow_name || 'unknown').toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
      const folderPath = `E:\\KCN_Share\\Docflowuit\\${workflowName}`;
      
      // Get PDF file URL
      let pdfUrl = null;
      if (doc.document_data?.original_file_url) {
        pdfUrl = doc.document_data.original_file_url;
      } else if (doc.document_data?.fileName) {
        // Try to find PDF in storage
        const { data: storageFiles } = await supabase.storage
          .from('documents')
          .list('', { limit: 1000 });
        
        const pdfFile = storageFiles?.find((file: any) => 
          file.name.includes(doc.document_data.fileName) && file.name.endsWith('.pdf')
        );
        
        if (pdfFile) {
          const { data: publicUrlData } = supabase.storage
            .from('documents')
            .getPublicUrl(pdfFile.name);
          pdfUrl = publicUrlData.publicUrl;
        }
      }
      
      // Create filename based on document data
      const timestamp = new Date(doc.completed_at).toISOString().replace(/[:.]/g, '-').split('T')[0];
      const documentName = doc.document_name.replace(/[^a-z0-9]/gi, '_');
      const baseFilename = `${documentName}_${timestamp}`;
      
      return {
        instance_id: doc.instance_id,
        workflow_name: workflowName,
        folder_path: folderPath,
        pdf_url: pdfUrl,
        xml_content: xmlContent,
        pdf_filename: `${baseFilename}.pdf`,
        xml_filename: `${baseFilename}.xml`,
        completed_at: doc.completed_at
      };
    })
  );

  return new Response(JSON.stringify({
    export_type: 'zip_local',
    total_documents: documents.length,
    base_export_path: 'E:\\KCN_Share\\Docflowuit',
    folder_structure: {
      'costs flow': 'E:\\KCN_Share\\Docflowuit\\costs flow',
      'handels': 'E:\\KCN_Share\\Docflowuit\\handels'
    },
    documents: processedDocuments,
    instructions: [
      '1. Create the folder structure: E:\\KCN_Share\\Docflowuit\\{workflow_name}',
      '2. Download PDF files from pdf_url and save as pdf_filename in the respective folder',
      '3. Save xml_content as xml_filename in the respective folder',
      '4. Each workflow gets its own subfolder under E:\\KCN_Share\\Docflowuit'
    ]
  }, null, 2), {
    headers: { 
      ...corsHeaders, 
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="local_export_structure_${new Date().toISOString().split('T')[0]}.json"`
    }
  });
}

// Auto-export to configurable directory with original file names and full history
async function generateDirectoryExport(supabase: any, documents: CompletedDocument[], hasMore: boolean = false, nextOffset: number | null = null): Promise<Response> {
  console.log('Generating automatic directory export to Docflowuit...');
  
  // Use configurable export path from environment or default to Docflowuit
  const baseExportPath = Deno.env.get('EXPORT_BASE_PATH') || 'E:\\KCN_Share\\Docflowuit';
  const exportResults = [];

  for (const doc of documents) {
    try {
      // Determine workflow folder - map 'costs flow' to 'costs flow' and others to 'handels'
      const workflowFolder = doc.workflow_name.toLowerCase().includes('cost') ? 'costs flow' : 'handels';
      const exportDir = `${baseExportPath}\\${workflowFolder}`;
      
      // Get original file name from document data (same as import)
      let fileName = doc.document_data?.fileName || 
                      doc.document_data?.fields?.find((f: any) => f.name === 'FileName')?.value || 
                      doc.document_name;
      
      // Remove file extension if present to avoid double extensions (e.g., "1113.pdf" -> "1113")
      fileName = fileName.replace(/\.(pdf|xml)$/i, '');
      
      // Generate XML with complete workflow history
      const xmlContent = await generateDocumentXMLWithHistory(doc);
      
      // Get PDF and XML URLs from document data
      let pdfResult = null;
      let xmlResult = null;
      
      // Find PDF file
      const pdfUrl = doc.document_data?.fields?.find((f: any) => f.name === 'PDF_FileUrl')?.value ||
                    doc.document_data?.files?.find((f: any) => f.type === 'application/pdf')?.url ||
                    doc.document_data?.fileUrl;
      
      // DON'T download PDF content to save memory - just provide the URL for local download
      if (pdfUrl) {
        pdfResult = {
          fileName: `${fileName}.pdf`,
          path: `${exportDir}\\${fileName}.pdf`,
          status: 'ready',
          url: pdfUrl
          // Note: PDF content NOT included - local service should download from URL
        };
      }

      exportResults.push({
        document_id: doc.workflow_instance_id,
        document_name: fileName,
        workflow: doc.workflow_name,
        workflow_id: doc.workflow_id,
        process_id: doc.process_id,
        export_directory: exportDir,
        files: {
          xml: {
            fileName: `${fileName}.xml`,
            path: `${exportDir}\\${fileName}.xml`,
            content: xmlContent,
            encoding: 'utf-8',
            status: 'ready'
          },
          pdf: pdfResult
        },
        completed_at: doc.completed_at,
        workflow_history: doc.history
      });

    } catch (error) {
      console.error(`Error processing document ${doc.document_name}:`, error);
      exportResults.push({
        document_id: doc.workflow_instance_id,
        document_name: doc.document_name,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // NOTE: Documents are NOT marked as exported here anymore.
  // The local export service must call mark-export-processed AFTER successfully
  // writing files to disk. This prevents documents being marked as exported
  // when the local service fails to write them.
  const successfulExports = exportResults.filter(r => r.files?.xml?.status === 'ready');
  console.log(`Prepared ${successfulExports.length} documents for export (NOT yet marked as exported - local service must confirm)`);

  // Create the response with automatic export instructions
  return new Response(JSON.stringify({
    export_type: 'automatic_directory_export',
    export_timestamp: new Date().toISOString(),
    base_directory: baseExportPath,
    total_documents: documents.length,
    successful_exports: successfulExports.length,
    // Pagination info for batch processing
    has_more: hasMore,
    next_offset: nextOffset,
    instructions: [
      "AUTOMATIC EXPORT TO DOCFLOWUIT DIRECTORY",
      "========================================",
      "1. Files ready for automatic export with original names from import",
      "2. XML files include complete workflow history and step traces",
      "3. PDF files maintain exact original names",
      "4. Directory structure: E:\\KCN_Share\\Docflowuit\\[workflow_folder]\\",
      "5. Use the provided file contents and paths for automatic writing",
      "6. Successfully exported documents are marked as exported to prevent re-export",
      hasMore ? "7. MORE DOCUMENTS AVAILABLE - call again with offset=" + nextOffset : "7. ALL DOCUMENTS PROCESSED"
    ],
    directory_structure: {
      'costs_flow': `${baseExportPath}\\costs flow`,
      'handels': `${baseExportPath}\\handels`
    },
    export_results: exportResults,
    summary: {
      total_files: exportResults.length * 2, // XML + PDF for each document
      xml_files: exportResults.filter(r => r.files?.xml?.status === 'ready').length,
      pdf_files: exportResults.filter(r => r.files?.pdf?.status === 'ready').length,
      errors: exportResults.filter(r => r.status === 'error').length,
      marked_as_exported: successfulExports.length
    }
  }, null, 2), {
    headers: { 
      ...corsHeaders, 
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="docflowuit_export_${new Date().toISOString().split('T')[0]}.json"`
    }
  });
}

// Generate XML with complete workflow history in the exact format required
async function generateDocumentXMLWithHistory(doc: CompletedDocument): Promise<string> {
  const documentData = doc.document_data;
  
  // Build XML with document fields (preserving original structure)
  let xml = `<?xml version="1.0" encoding="utf-8"?>\n<Documents>\n  <Document>\n    <Fields>\n`;
  
  // Helper to find existing field value (case-insensitive)
  const getFieldValue = (fieldName: string): string => {
    if (!documentData.fields) return '';
    const field = documentData.fields.find((f: any) => 
      f.name && f.name.toLowerCase() === fieldName.toLowerCase()
    );
    return field?.value || '';
  };
  
  // Helper to check if field exists
  const hasField = (fieldName: string): boolean => {
    if (!documentData.fields) return false;
    return documentData.fields.some((f: any) => 
      f.name && f.name.toLowerCase() === fieldName.toLowerCase()
    );
  };
  
  // Add all document fields from the original import data
  if (documentData.fields) {
    for (const field of documentData.fields) {
      if (field.name && field.value !== undefined) {
        xml += `      <Field Name="${escapeXml(field.name)}" Multi="No">\n`;
        xml += `        <Value>${escapeXml(String(field.value || ''))}</Value>\n`;
        xml += `      </Field>\n`;
      }
    }
  }
  
  // Add missing legacy format fields with default values if they don't exist
  const legacyFields = [
    { name: 'WF_Functie', defaultValue: getFieldValue('WF_Functie') || '' },
    { name: 'MatchedFactuur', defaultValue: getFieldValue('MatchedFactuur') || 'False' },
    { name: 'Image Capture User', defaultValue: getFieldValue('Image Capture User') || doc.history[0]?.user_email?.split('@')[0] || 'system' }
  ];
  
  for (const legacyField of legacyFields) {
    if (!hasField(legacyField.name)) {
      xml += `      <Field Name="${escapeXml(legacyField.name)}" Multi="No">\n`;
      xml += `        <Value>${escapeXml(legacyField.defaultValue)}</Value>\n`;
      xml += `      </Field>\n`;
    }
  }
  
  xml += `    </Fields>\n  </Document>\n`;
  
  // Add comprehensive workflow result with complete history
  const workflowName = doc.workflow_name || 'Unknown Workflow';
  const lastStep = doc.history[doc.history.length - 1];
  const isApproved = lastStep?.action_taken === 'approve';
  const finalRemark = lastStep?.comments || '';
  const finalTimestamp = lastStep?.completed_at ? 
    new Date(lastStep.completed_at).toLocaleDateString('nl-NL') + ' ' + 
    new Date(lastStep.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
    : new Date(doc.completed_at).toLocaleDateString('nl-NL') + ' ' + 
      new Date(doc.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  const finalUser = lastStep?.user_email?.split('@')[0] || 'system';
  
  xml += `  <WFResult WorkflowName="${escapeXml(workflowName)}" APPROVED="${isApproved}" REMARK="${escapeXml(finalRemark)}" TimeStamp="${finalTimestamp}" BY="${escapeXml(finalUser)}" WFTemplate="168355">\n`;
  
  // Add detailed step traces with complete workflow history
  for (const step of doc.history) {
    const stepTimestamp = step.completed_at ? 
      new Date(step.completed_at).toLocaleDateString('nl-NL') + ' ' + 
      new Date(step.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
      : '';
    const userName = step.user_email?.split('@')[0] || 'system';
    const action = step.action_taken === 'approve' ? 'Approved' : 
                   step.action_taken === 'decline' ? 'Declined' : 'InProgress';
    const remarks = step.comments || '';
    const fromStep = step.step_name || 'Unknown Step';
    const toStep = step.step_name || 'Unknown Step';
    
    xml += `    <StepTrace>TimeStamp=''${stepTimestamp}'' By=''${escapeXml(userName)}'' From Step=''${escapeXml(fromStep)}'' Step To =''${escapeXml(toStep)}'' Action=''${action}'' Remarks=''${escapeXml(remarks)}''</StepTrace>\n`;
  }
  
  xml += `  </WFResult>\n`;
  
  // Add simplified step trace with complete history
  xml += `  <Simplified_Steptrace WorkflowName="${escapeXml(workflowName)}">`;
  const simplifiedTraces = doc.history.map(step => {
    const stepTimestamp = step.completed_at ? 
      new Date(step.completed_at).toLocaleDateString('nl-NL') + ' ' + 
      new Date(step.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
      : '';
    const userName = step.user_email?.split('@')[0] || 'system';
    const remarks = step.comments || '';
    return `${stepTimestamp} ${userName} ${remarks}`;
  }).join(',');
  xml += escapeXml(simplifiedTraces);
  xml += `</Simplified_Steptrace>\n`;
  
  xml += `</Documents>`;
  
  return xml;
}

// Generate XML in the specified format
async function generateDocumentXML(doc: CompletedDocument): Promise<string> {
  const documentData = doc.document_data;
  
  // Build XML with document fields
  let xml = `<?xml version="1.0" encoding="utf-8"?>\n<Documents>\n  <Document>\n    <Fields>\n`;
  
  // Helper to find existing field value (case-insensitive)
  const getFieldValue = (fieldName: string): string => {
    if (!documentData.fields) return '';
    const field = documentData.fields.find((f: any) => 
      f.name && f.name.toLowerCase() === fieldName.toLowerCase()
    );
    return field?.value || '';
  };
  
  // Helper to check if field exists
  const hasField = (fieldName: string): boolean => {
    if (!documentData.fields) return false;
    return documentData.fields.some((f: any) => 
      f.name && f.name.toLowerCase() === fieldName.toLowerCase()
    );
  };
  
  // Add document fields from the original data
  if (documentData.fields) {
    for (const field of documentData.fields) {
      if (field.name && field.value !== undefined) {
        xml += `      <Field Name="${escapeXml(field.name)}" Multi="No">\n`;
        xml += `        <Value>${escapeXml(String(field.value || ''))}</Value>\n`;
        xml += `      </Field>\n`;
      }
    }
  }
  
  // Add missing legacy format fields with default values if they don't exist
  const legacyFields = [
    { name: 'WF_Functie', defaultValue: getFieldValue('WF_Functie') || '' },
    { name: 'MatchedFactuur', defaultValue: getFieldValue('MatchedFactuur') || 'False' },
    { name: 'Image Capture User', defaultValue: getFieldValue('Image Capture User') || doc.history[0]?.user_email?.split('@')[0] || 'system' }
  ];
  
  for (const legacyField of legacyFields) {
    if (!hasField(legacyField.name)) {
      xml += `      <Field Name="${escapeXml(legacyField.name)}" Multi="No">\n`;
      xml += `        <Value>${escapeXml(legacyField.defaultValue)}</Value>\n`;
      xml += `      </Field>\n`;
    }
  }
  
  xml += `    </Fields>\n  </Document>\n`;
  
  // Add workflow result and step trace
  const workflowName = doc.workflow_name || 'Unknown Workflow';
  const lastStep = doc.history[doc.history.length - 1];
  const isApproved = lastStep?.action_taken === 'approve';
  const finalRemark = lastStep?.comments || '';
  const finalTimestamp = lastStep?.completed_at ? 
    new Date(lastStep.completed_at).toLocaleDateString('nl-NL') + ' ' + 
    new Date(lastStep.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
    : new Date(doc.completed_at).toLocaleDateString('nl-NL') + ' ' + 
      new Date(doc.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  const finalUser = lastStep?.user_email?.split('@')[0] || 'system';
  
  xml += `  <WFResult WorkflowName="${escapeXml(workflowName)}" APPROVED="${isApproved}" REMARK="${escapeXml(finalRemark)}" TimeStamp="${finalTimestamp}" BY="${escapeXml(finalUser)}" WFTemplate="168355">\n`;
  
  // Add step traces - process history in chronological order
  for (const step of doc.history) {
    const stepTimestamp = step.completed_at ? 
      new Date(step.completed_at).toLocaleDateString('nl-NL') + ' ' + 
      new Date(step.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
      : '';
    const userName = step.user_email?.split('@')[0] || 'system';
    const action = step.action_taken === 'approve' ? 'Approved' : 
                   step.action_taken === 'decline' ? 'Declined' : 'InProgress';
    const remarks = step.comments || '';
    const fromStep = step.step_name || 'Unknown Step';
    const toStep = step.step_name || 'Unknown Step'; // In most cases, it stays in the same step
    
    xml += `    <StepTrace>TimeStamp=''${stepTimestamp}'' By=''${escapeXml(userName)}'' From Step=''${escapeXml(fromStep)}'' Step To =''${escapeXml(toStep)}'' Action=''${action}'' Remarks=''${escapeXml(remarks)}''</StepTrace>\n`;
  }
  
  xml += `  </WFResult>\n`;
  
  // Add simplified step trace - format: timestamp username remarks
  xml += `  <Simplified_Steptrace WorkflowName="${escapeXml(workflowName)}">`;
  const simplifiedTraces = doc.history.map(step => {
    const stepTimestamp = step.completed_at ? 
      new Date(step.completed_at).toLocaleDateString('nl-NL') + ' ' + 
      new Date(step.completed_at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
      : '';
    const userName = step.user_email?.split('@')[0] || 'system';
    const remarks = step.comments || '';
    return `${stepTimestamp} ${userName} ${remarks}`;
  }).join(',');
  xml += escapeXml(simplifiedTraces);
  xml += `</Simplified_Steptrace>\n`;
  
  xml += `</Documents>`;
  
  return xml;
}

// Helper function to escape XML characters
function escapeXml(text: string): string {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function generateHistoryReport(doc: CompletedDocument): string {
  const report = [
    `WORKFLOW HISTORY REPORT`,
    `========================`,
    `Document: ${doc.document_name}`,
    `Workflow: ${doc.workflow_name}`,
    `Completed: ${doc.completed_at}`,
    `Instance ID: ${doc.workflow_instance_id}`,
    ``,
    `PROCESSING HISTORY:`,
    `------------------`
  ];

  doc.history.forEach((step, index) => {
    report.push(`${index + 1}. ${step.step_name} (${step.department_name})`);
    report.push(`   Status: ${step.status}`);
    if (step.user_email) {
      report.push(`   User: ${step.user_email}`);
    }
    if (step.action_taken) {
      report.push(`   Action: ${step.action_taken}`);
    }
    if (step.comments) {
      report.push(`   Comments: ${step.comments}`);
    }
    if (step.completed_at) {
      report.push(`   Completed: ${step.completed_at}`);
    }
    report.push('');
  });

  // Add document metadata if available
  if (doc.document_data?.fields) {
    report.push(`DOCUMENT METADATA:`);
    report.push(`-----------------`);
    doc.document_data.fields.forEach((field: any) => {
      if (field.value) {
        report.push(`${field.name}: ${field.value}`);
      }
    });
  }

  return report.join('\n');
}