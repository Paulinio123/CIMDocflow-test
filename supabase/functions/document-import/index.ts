import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createNormalizedDocumentData, type ParsedField } from "../_shared/fieldMapper.ts";
import { evaluateCompoundConditions } from "../_shared/evaluateCompoundConditions.ts";
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
};

interface DocumentFile {
  filename: string;
  content: string; // base64 encoded
  mimeType: string;
}

interface ImportRequest {
  workflow_name: string;
  files: DocumentFile[];
}

// ParsedField is now imported from _shared/fieldMapper.ts

// Parse custom XML format: <Field Name="..."><Value>...</Value></Field>
function parseCustomXML(xmlContent: string): ParsedField[] {
  const fields: ParsedField[] = [];
  
  // Match all <Field Name="fieldname" ...><Value>value</Value></Field> patterns
  const fieldRegex = /<Field\s+Name="([^"]+)"[^>]*>\s*<Value>([^<]*)<\/Value>\s*<\/Field>/gi;
  let match;
  
  while ((match = fieldRegex.exec(xmlContent)) !== null) {
    const fieldName = match[1].trim();
    const fieldValue = match[2].trim();
    
    // Decode HTML entities
    const decodedValue = fieldValue
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    
    fields.push({ name: fieldName, value: decodedValue });
  }
  
  console.log(`Parsed ${fields.length} fields from custom XML format`);
  return fields;
}

// Parse AGP/Glyder XML format (Dutch invoice system)
function parseAGPXML(xmlContent: string): ParsedField[] {
  const fields: ParsedField[] = [];
  
  const decodeHtmlEntities = (value: string) => {
    return value.trim()
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  };
  
  const extractSimpleTag = (tagName: string, xml: string, fieldName?: string) => {
    const regex = new RegExp(`<${tagName}>([^<]*)</${tagName}>`, 'i');
    const match = xml.match(regex);
    if (match && match[1].trim()) {
      const value = decodeHtmlEntities(match[1]);
      fields.push({ name: fieldName || tagName, value });
      return value;
    }
    return null;
  };

  // Extract Header fields
  extractSimpleTag('Factuurnummer', xmlContent, 'invoice_number');
  extractSimpleTag('CrediteurNummer', xmlContent, 'creditor_number');
  extractSimpleTag('FactuurDatum', xmlContent, 'invoice_date');
  extractSimpleTag('VervalDatum', xmlContent, 'due_date');
  extractSimpleTag('Omschrijving', xmlContent, 'description');
  extractSimpleTag('BetaalKenmerk', xmlContent, 'payment_reference');
  extractSimpleTag('ValutaCode', xmlContent, 'currency');
  extractSimpleTag('TotaalFactuurbedrag', xmlContent, 'total_amount');
  extractSimpleTag('Soort', xmlContent, 'type');
  extractSimpleTag('BetaalKortingBedrag', xmlContent, 'payment_discount');
  extractSimpleTag('KredietBeperkingBedrag', xmlContent, 'credit_restriction');
  extractSimpleTag('Leveranciernummer', xmlContent, 'supplier_number');
  extractSimpleTag('UniqueID', xmlContent, 'unique_id');
  extractSimpleTag('URL', xmlContent, 'source_url');

  // Extract Glyder section fields
  const glyderMatch = xmlContent.match(/<Glyder>([\s\S]*?)<\/Glyder>/i);
  if (glyderMatch) {
    const glyderContent = glyderMatch[1];
    extractSimpleTag('Archive', glyderContent, 'archive');
    extractSimpleTag('SubArchive', glyderContent, 'sub_archive');
    extractSimpleTag('Administratie', glyderContent, 'administration');
    extractSimpleTag('InvoiceID', glyderContent, 'glyder_invoice_id');
    
    // Extract all MetaData fields (01-16)
    for (let i = 1; i <= 16; i++) {
      const num = i.toString().padStart(2, '0');
      extractSimpleTag(`MetaData${num}`, glyderContent, `MetaData${num}`);
    }
    
    // Extract workflow function
    extractSimpleTag('Glyder_WFFunction', glyderContent, 'workflow_function');
  }

  // Extract all BTW (VAT) regels
  const btwSection = xmlContent.match(/<Btw>([\s\S]*?)<\/Btw>/i);
  if (btwSection) {
    const btwRegels = btwSection[1].matchAll(/<Regel>([\s\S]*?)<\/Regel>/gi);
    let btwIndex = 0;
    for (const regel of btwRegels) {
      const regelContent = regel[1];
      const suffix = btwIndex === 0 ? '' : `_${btwIndex + 1}`;
      
      const percentMatch = regelContent.match(/<Percentage>([^<]*)<\/Percentage>/i);
      const btwBedragMatch = regelContent.match(/<BTWBedrag>([^<]*)<\/BTWBedrag>/i);
      const grondSlagMatch = regelContent.match(/<GrondSlag>([^<]*)<\/GrondSlag>/i);
      
      if (percentMatch) fields.push({ name: `tax_percentage${suffix}`, value: decodeHtmlEntities(percentMatch[1]) });
      if (btwBedragMatch) fields.push({ name: `tax_amount${suffix}`, value: decodeHtmlEntities(btwBedragMatch[1]) });
      if (grondSlagMatch) fields.push({ name: `tax_base${suffix}`, value: decodeHtmlEntities(grondSlagMatch[1]) });
      
      btwIndex++;
    }
  }

  // Extract all GrootBoekRegels (General Ledger lines)
  const glSection = xmlContent.match(/<GrootBoekRegels>([\s\S]*?)<\/GrootBoekRegels>/i);
  if (glSection) {
    const glRegels = glSection[1].matchAll(/<Regel>([\s\S]*?)<\/Regel>/gi);
    let glIndex = 0;
    for (const regel of glRegels) {
      const regelContent = regel[1];
      const suffix = glIndex === 0 ? '' : `_${glIndex + 1}`;
      
      const grootboekMatch = regelContent.match(/<GrootboekNummer>([^<]*)<\/GrootboekNummer>/i);
      const bedragMatch = regelContent.match(/<Bedrag>([^<]*)<\/Bedrag>/i);
      const dcMatch = regelContent.match(/<DebetCredit>([^<]*)<\/DebetCredit>/i);
      const omschrijvingMatch = regelContent.match(/<Omschrijving>([^<]*)<\/Omschrijving>/i);
      const filiaalMatch = regelContent.match(/<FiliaalCode>([^<]*)<\/FiliaalCode>/i);
      const wfOmschrijvingMatch = regelContent.match(/<WFOmschrijving>([^<]*)<\/WFOmschrijving>/i);
      
      if (grootboekMatch) fields.push({ name: `gl_account${suffix}`, value: decodeHtmlEntities(grootboekMatch[1]) });
      if (bedragMatch) fields.push({ name: `gl_amount${suffix}`, value: decodeHtmlEntities(bedragMatch[1]) });
      if (dcMatch) fields.push({ name: `gl_debit_credit${suffix}`, value: decodeHtmlEntities(dcMatch[1]) });
      if (omschrijvingMatch) fields.push({ name: `gl_description${suffix}`, value: decodeHtmlEntities(omschrijvingMatch[1]) });
      if (filiaalMatch) fields.push({ name: `gl_branch${suffix}`, value: decodeHtmlEntities(filiaalMatch[1]) });
      if (wfOmschrijvingMatch) fields.push({ name: `gl_workflow_description${suffix}`, value: decodeHtmlEntities(wfOmschrijvingMatch[1]) });
      
      glIndex++;
    }
  }

  // Extract all TekstRegels (Text lines)
  const tekstSection = xmlContent.match(/<TekstRegels>([\s\S]*?)<\/TekstRegels>/i);
  if (tekstSection) {
    const tekstRegels = tekstSection[1].matchAll(/<Regel>[\s\S]*?<Tekst>([^<]*)<\/Tekst>[\s\S]*?<\/Regel>/gi);
    const textLines: string[] = [];
    for (const regel of tekstRegels) {
      if (regel[1].trim()) {
        textLines.push(decodeHtmlEntities(regel[1]));
      }
    }
    if (textLines.length > 0) {
      fields.push({ name: 'text_lines', value: textLines.join(' | ') });
    }
  }

  console.log(`Parsed ${fields.length} fields from AGP/Glyder XML format`);
  return fields;
}

// Detect XML format and parse accordingly
function parseXML(xmlContent: string): ParsedField[] {
  // Check if it's AGP/Glyder format (Dutch invoice system)
  if (xmlContent.includes('<AGP>') || xmlContent.includes('<Glyder>')) {
    console.log('Detected AGP/Glyder XML format');
    return parseAGPXML(xmlContent);
  }
  
  // Check if it's custom format with <Field Name="...">
  if (xmlContent.includes('<Field Name="') || xmlContent.includes('<Field name="')) {
    return parseCustomXML(xmlContent);
  }
  
  // Check if it's PEPPOL/UBL format
  if (xmlContent.includes('cbc:') || xmlContent.includes('cac:') || xmlContent.includes('<Invoice')) {
    return parsePeppolXML(xmlContent);
  }
  
  // Try AGP as last fallback if it has Dutch invoice-like tags
  if (xmlContent.includes('<Factuurnummer>') || xmlContent.includes('<FactuurDatum>')) {
    console.log('Detected Dutch invoice format, trying AGP parser');
    return parseAGPXML(xmlContent);
  }
  
  // Try custom format as final fallback
  console.log('Unknown XML format, trying custom parser');
  return parseCustomXML(xmlContent);
}

// Parse PEPPOL UBL Invoice XML
function parsePeppolXML(xmlContent: string): ParsedField[] {
  const fields: ParsedField[] = [];
  
  const extractValue = (tagName: string, xml: string, fieldName: string) => {
    // Handle namespaced tags like cbc:ID, cbc:IssueDate, etc.
    const patterns = [
      new RegExp(`<cbc:${tagName}[^>]*>([^<]+)</cbc:${tagName}>`, 'i'),
      new RegExp(`<${tagName}[^>]*>([^<]+)</${tagName}>`, 'i'),
    ];
    
    for (const pattern of patterns) {
      const match = xml.match(pattern);
      if (match) {
        fields.push({ name: fieldName, value: match[1].trim() });
        return match[1].trim();
      }
    }
    return null;
  };

  // Extract basic invoice info
  extractValue('ID', xmlContent, 'InvoiceNumber');
  extractValue('IssueDate', xmlContent, 'InvoiceDate');
  extractValue('DueDate', xmlContent, 'DueDate');
  extractValue('InvoiceTypeCode', xmlContent, 'InvoiceTypeCode');
  extractValue('DocumentCurrencyCode', xmlContent, 'Currency');

  // Extract amounts from LegalMonetaryTotal
  const monetarySection = xmlContent.match(/<cac:LegalMonetaryTotal>([\s\S]*?)<\/cac:LegalMonetaryTotal>/i);
  if (monetarySection) {
    const section = monetarySection[1];
    const lineExtMatch = section.match(/<cbc:LineExtensionAmount[^>]*>([^<]+)<\/cbc:LineExtensionAmount>/i);
    const taxExclMatch = section.match(/<cbc:TaxExclusiveAmount[^>]*>([^<]+)<\/cbc:TaxExclusiveAmount>/i);
    const taxInclMatch = section.match(/<cbc:TaxInclusiveAmount[^>]*>([^<]+)<\/cbc:TaxInclusiveAmount>/i);
    const payableMatch = section.match(/<cbc:PayableAmount[^>]*>([^<]+)<\/cbc:PayableAmount>/i);
    
    if (lineExtMatch) fields.push({ name: 'LineExtensionAmount', value: lineExtMatch[1].trim() });
    if (taxExclMatch) fields.push({ name: 'TaxExclusiveAmount', value: taxExclMatch[1].trim() });
    if (taxInclMatch) fields.push({ name: 'TaxInclusiveAmount', value: taxInclMatch[1].trim() });
    if (payableMatch) fields.push({ name: 'PayableAmount', value: payableMatch[1].trim() });
  }

  // Extract tax total
  const taxTotalMatch = xmlContent.match(/<cac:TaxTotal>[\s\S]*?<cbc:TaxAmount[^>]*>([^<]+)<\/cbc:TaxAmount>/i);
  if (taxTotalMatch) {
    fields.push({ name: 'TaxAmount', value: taxTotalMatch[1].trim() });
  }

  // Extract supplier info
  const supplierSection = xmlContent.match(/<cac:AccountingSupplierParty>([\s\S]*?)<\/cac:AccountingSupplierParty>/i);
  if (supplierSection) {
    const section = supplierSection[1];
    const nameMatch = section.match(/<cbc:Name>([^<]+)<\/cbc:Name>/i);
    const regNameMatch = section.match(/<cbc:RegistrationName>([^<]+)<\/cbc:RegistrationName>/i);
    const vatMatch = section.match(/<cbc:CompanyID>([^<]+)<\/cbc:CompanyID>/i);
    const streetMatch = section.match(/<cbc:StreetName>([^<]+)<\/cbc:StreetName>/i);
    const cityMatch = section.match(/<cbc:CityName>([^<]+)<\/cbc:CityName>/i);
    const postalMatch = section.match(/<cbc:PostalZone>([^<]+)<\/cbc:PostalZone>/i);
    const countryMatch = section.match(/<cbc:IdentificationCode>([^<]+)<\/cbc:IdentificationCode>/i);
    
    if (nameMatch) fields.push({ name: 'SupplierName', value: nameMatch[1].trim() });
    if (regNameMatch && !nameMatch) fields.push({ name: 'SupplierName', value: regNameMatch[1].trim() });
    if (vatMatch) fields.push({ name: 'SupplierVAT', value: vatMatch[1].trim() });
    if (streetMatch) fields.push({ name: 'SupplierStreet', value: streetMatch[1].trim() });
    if (cityMatch) fields.push({ name: 'SupplierCity', value: cityMatch[1].trim() });
    if (postalMatch) fields.push({ name: 'SupplierPostalCode', value: postalMatch[1].trim() });
    if (countryMatch) fields.push({ name: 'SupplierCountry', value: countryMatch[1].trim() });
  }

  // Extract customer info
  const customerSection = xmlContent.match(/<cac:AccountingCustomerParty>([\s\S]*?)<\/cac:AccountingCustomerParty>/i);
  if (customerSection) {
    const section = customerSection[1];
    const nameMatch = section.match(/<cbc:Name>([^<]+)<\/cbc:Name>/i);
    const regNameMatch = section.match(/<cbc:RegistrationName>([^<]+)<\/cbc:RegistrationName>/i);
    const vatMatch = section.match(/<cbc:CompanyID>([^<]+)<\/cbc:CompanyID>/i);
    
    if (nameMatch) fields.push({ name: 'CustomerName', value: nameMatch[1].trim() });
    if (regNameMatch && !nameMatch) fields.push({ name: 'CustomerName', value: regNameMatch[1].trim() });
    if (vatMatch) fields.push({ name: 'CustomerVAT', value: vatMatch[1].trim() });
  }

  // Extract order reference
  const orderRefMatch = xmlContent.match(/<cac:OrderReference>[\s\S]*?<cbc:ID>([^<]+)<\/cbc:ID>/i);
  if (orderRefMatch) {
    fields.push({ name: 'OrderReference', value: orderRefMatch[1].trim() });
  }

  // Extract delivery date
  const deliveryDateMatch = xmlContent.match(/<cbc:ActualDeliveryDate>([^<]+)<\/cbc:ActualDeliveryDate>/i);
  if (deliveryDateMatch) {
    fields.push({ name: 'DeliveryDate', value: deliveryDateMatch[1].trim() });
  }

  // Extract IBAN
  const ibanMatch = xmlContent.match(/<cac:PayeeFinancialAccount>[\s\S]*?<cbc:ID>([^<]+)<\/cbc:ID>/i);
  if (ibanMatch) {
    fields.push({ name: 'IBAN', value: ibanMatch[1].trim() });
  }

  console.log(`Parsed ${fields.length} fields from PEPPOL XML`);
  return fields;
}

// evaluateCompoundConditions is now imported from _shared/evaluateCompoundConditions.ts

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiKey = req.headers.get('X-API-Key');
    
    if (!apiKey) {
      console.error('Missing API key');
      return new Response(
        JSON.stringify({ success: false, error: 'Missing API key' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Validate API key
    const { data: apiKeyData, error: apiKeyError } = await supabase
      .from('company_api_keys')
      .select('id, company_id, is_active')
      .eq('api_key', apiKey)
      .single();

    if (apiKeyError || !apiKeyData || !apiKeyData.is_active) {
      console.error('Invalid or inactive API key');
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid API key' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const companyId = apiKeyData.company_id;
    console.log(`Authenticated company: ${companyId}`);

    await supabase
      .from('company_api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', apiKeyData.id);

    // Get content length for debugging
    const contentLength = req.headers.get('content-length');
    console.log(`Request content-length: ${contentLength} bytes`);
    
    // Check if body might be too large (Supabase Edge Functions have ~50MB limit but JSON parsing can be slower)
    if (contentLength && parseInt(contentLength) > 50 * 1024 * 1024) {
      console.error(`Request body too large: ${contentLength} bytes`);
      return new Response(
        JSON.stringify({ success: false, error: 'Request body too large. Maximum size is 50MB.' }),
        { status: 413, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let body: ImportRequest;
    try {
      const rawBody = await req.text();
      console.log(`Received body length: ${rawBody.length} characters`);
      
      if (!rawBody || rawBody.length === 0) {
        console.error('Empty request body received');
        return new Response(
          JSON.stringify({ success: false, error: 'Empty request body' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      body = JSON.parse(rawBody);
    } catch (parseError) {
      const errorMessage = parseError instanceof Error ? parseError.message : String(parseError);
      console.error('JSON parse error:', errorMessage);
      console.error('This usually means the request body was truncated or malformed');
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Invalid JSON in request body. The body may have been truncated. Check file sizes and encoding.',
          details: errorMessage 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    
    const { workflow_name, files } = body;

    if (!workflow_name || !files || files.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing workflow_name or files' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing ${files.length} files for workflow: ${workflow_name}`);
    
    // Log file sizes for debugging
    files.forEach((file, index) => {
      const contentLength = file.content ? file.content.length : 0;
      console.log(`  File ${index + 1}: ${file.filename} - ${contentLength} chars (base64)`);
    });

    // Normalize workflow name for flexible matching (removes trailing punctuation, trims whitespace)
    const normalizeWorkflowName = (name: string) => {
      return name.trim().replace(/[.\s]+$/, '').toLowerCase();
    };
    
    const normalizedInputName = normalizeWorkflowName(workflow_name);
    console.log(`Looking for workflow matching: "${workflow_name}" (normalized: "${normalizedInputName}")`);

    // Find workflow
    let workflowId: string | null = null;
    
    // First try exact match via process mappings
    const { data: mappingData } = await supabase
      .from('workflow_process_mappings')
      .select('workflow_id, workflows!inner(id, company_id)')
      .eq('process_name', workflow_name)
      .eq('workflows.company_id', companyId)
      .single();

    if (mappingData) {
      workflowId = mappingData.workflow_id;
      console.log(`Found workflow via process mapping: ${workflowId}`);
    } else {
      // Try exact name match first
      const { data: exactMatch } = await supabase
        .from('workflows')
        .select('id')
        .eq('name', workflow_name)
        .eq('company_id', companyId)
        .eq('is_active', true)
        .single();

      if (exactMatch) {
        workflowId = exactMatch.id;
        console.log(`Found workflow via exact name match: ${workflowId}`);
      } else {
        // Fallback: fetch all active workflows for company and do flexible matching
        const { data: allWorkflows } = await supabase
          .from('workflows')
          .select('id, name')
          .eq('company_id', companyId)
          .eq('is_active', true);

        if (allWorkflows) {
          const matchingWorkflow = allWorkflows.find(w => 
            normalizeWorkflowName(w.name) === normalizedInputName
          );
          if (matchingWorkflow) {
            workflowId = matchingWorkflow.id;
            console.log(`Found workflow via flexible match: "${matchingWorkflow.name}" -> ${workflowId}`);
          }
        }
      }
    }

    if (!workflowId) {
      return new Response(
        JSON.stringify({ success: false, error: `Workflow '${workflow_name}' not found` }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found workflow: ${workflowId}`);

    // Group files by basename (e.g., "invoice.xml" and "invoice.pdf" -> "invoice")
    const getBasename = (filename: string) => {
      return filename.replace(/\.(xml|pdf)$/i, '').toLowerCase();
    };

    const fileGroups: Map<string, DocumentFile[]> = new Map();
    for (const file of files) {
      const basename = getBasename(file.filename);
      if (!fileGroups.has(basename)) {
        fileGroups.set(basename, []);
      }
      fileGroups.get(basename)!.push(file);
    }

    console.log(`Grouped into ${fileGroups.size} document(s)`);

    const results: Array<{ filename: string; success: boolean; instanceId?: string; error?: string }> = [];

    // Process each document group
    for (const [basename, groupFiles] of fileGroups) {
      try {
        console.log(`Processing document group: ${basename} (${groupFiles.length} files)`);

        const xmlFile = groupFiles.find(f => f.filename.toLowerCase().endsWith('.xml'));
        const pdfFile = groupFiles.find(f => f.filename.toLowerCase().endsWith('.pdf'));

        // Build document data - will be normalized later
        let parsedFields: ParsedField[] = [];
        let xmlContent = '';
        const uploadedFiles: any[] = [];

        // Upload and process XML
        if (xmlFile) {
          const binaryContent = Uint8Array.from(atob(xmlFile.content), c => c.charCodeAt(0));
          const storagePath = `imports/${companyId}/${workflowId}/${Date.now()}_${xmlFile.filename}`;
          
          await supabase.storage.from('documents').upload(storagePath, binaryContent, {
            contentType: xmlFile.mimeType,
            upsert: false
          });

          const { data: urlData } = supabase.storage.from('documents').getPublicUrl(storagePath);
          
          xmlContent = new TextDecoder().decode(binaryContent);
          
          // Parse XML (auto-detects format: PEPPOL or custom)
          parsedFields = parseXML(xmlContent);

          uploadedFiles.push({
            name: xmlFile.filename,
            type: xmlFile.mimeType,
            url: urlData.publicUrl,
            storage_path: storagePath
          });
        }

        // Upload PDF
        let pdfUrl = '';
        if (pdfFile) {
          const binaryContent = Uint8Array.from(atob(pdfFile.content), c => c.charCodeAt(0));
          const storagePath = `imports/${companyId}/${workflowId}/${Date.now()}_${pdfFile.filename}`;
          
          await supabase.storage.from('documents').upload(storagePath, binaryContent, {
            contentType: pdfFile.mimeType,
            upsert: false
          });

          const { data: urlData } = supabase.storage.from('documents').getPublicUrl(storagePath);
          pdfUrl = urlData.publicUrl;
          
          uploadedFiles.push({
            name: pdfFile.filename,
            type: pdfFile.mimeType,
            url: urlData.publicUrl,
            storage_path: storagePath
          });
        }

        // Create normalized document data using the unified field mapper
        const documentData = createNormalizedDocumentData(parsedFields, {
          fileName: pdfFile?.filename || xmlFile?.filename || groupFiles[0].filename,
          fileType: pdfFile?.mimeType,
          fileUrl: pdfUrl,
          files: uploadedFiles,
          xmlContent: xmlContent,
          importSource: 'api'
        });

        // Get start step
        const { data: startStep } = await supabase
          .from('workflow_steps')
          .select('*')
          .eq('workflow_id', workflowId)
          .eq('is_start_step', true)
          .single();

        if (!startStep) {
          throw new Error('No start step configured for workflow');
        }

        // Create workflow instance
        const { data: instance, error: instanceError } = await supabase
          .from('workflow_instances')
          .insert({
            workflow_id: workflowId,
            company_id: companyId,
            document_data: documentData,
            status: 'active',
            current_step_id: startStep.id,
            started_at: new Date().toISOString()
          })
          .select('id')
          .single();

        if (instanceError) {
          throw new Error(`Failed to create instance: ${instanceError.message}`);
        }

        console.log(`Created instance: ${instance.id}`);

        // Handle start step based on type
        if (startStep.step_type === 'decision') {
          await handleDecisionStep(supabase, instance.id, startStep, documentData, workflowId, companyId);
        } else if (startStep.step_type === 'department' && startStep.department_id) {
          await handleDepartmentStep(supabase, instance.id, startStep, companyId);
        }

        // Mark all files in this group as successful
        for (const file of groupFiles) {
          console.log(`Successfully processed ${file.filename}, instance: ${instance.id}`);
          results.push({ filename: file.filename, success: true, instanceId: instance.id });
        }

      } catch (error) {
        console.error(`Error processing ${basename}:`, error);
        for (const file of groupFiles) {
          results.push({ 
            filename: file.filename, 
            success: false, 
            error: error instanceof Error ? error.message : 'Unknown error' 
          });
        }
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;
    console.log(`Import complete: ${successCount} success, ${failCount} failed`);

    return new Response(
      JSON.stringify({
        success: failCount === 0,
        message: `Processed ${files.length} files: ${successCount} successful, ${failCount} failed`,
        results
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Document import error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function handleDepartmentStep(supabase: any, instanceId: string, step: any, companyId: string) {
  const expiresAt = new Date();
  const duration = step.sla_duration || 24;
  const timeUnit = step.sla_time_unit || 'hours';
  
  if (timeUnit === 'minutes') expiresAt.setMinutes(expiresAt.getMinutes() + duration);
  else if (timeUnit === 'hours') expiresAt.setHours(expiresAt.getHours() + duration);
  else if (timeUnit === 'days') expiresAt.setDate(expiresAt.getDate() + duration);

  const { data: taskData, error: taskError } = await supabase.from('workflow_tasks').insert({
    workflow_instance_id: instanceId,
    step_id: step.id,
    assigned_department_id: step.department_id,
    company_id: companyId,
    expires_at: expiresAt.toISOString(),
    status: 'pending'
  }).select('id');

  if (taskError) {
    console.error(`Failed to create task: ${taskError.message}`);
    throw new Error(`Failed to create task: ${taskError.message}`);
  }

  const { error: updateError } = await supabase
    .from('workflow_instances')
    .update({ current_step_id: step.id })
    .eq('id', instanceId);

  if (updateError) {
    console.error(`Failed to update instance: ${updateError.message}`);
  }

  console.log(`Created task ${taskData?.[0]?.id} for department ${step.department_id}`);
}

async function handleDecisionStep(supabase: any, instanceId: string, step: any, documentData: any, workflowId: string, companyId: string) {
  console.log(`Evaluating decision step: ${step.step_name}`);

  // Get rules for this decision step
  const { data: rules } = await supabase
    .from('step_rules')
    .select('*')
    .eq('step_id', step.id)
    .order('rule_order');

  let targetStepId = null;

  if (rules && rules.length > 0) {
    for (const rule of rules) {
      let conditionMet = false;

      if (rule.rule_type === 'xml_field') {
        if (rule.compound_conditions?.conditions?.length > 0) {
          console.log(`Evaluating compound conditions for rule ${rule.id}`);
          conditionMet = evaluateCompoundConditions(rule.compound_conditions, documentData);
        } else if (documentData.fields) {
          // Legacy single condition
          const xpath = rule.condition_xpath || '';
          let field = documentData.fields.find((f: any) => f.name === xpath);
          
          if (!field && xpath.includes('@Name=')) {
            const nameMatch = xpath.match(/@Name="([^"]+)"/);
            if (nameMatch) {
              field = documentData.fields.find((f: any) => f.name === nameMatch[1]);
            }
          }
          
          const fieldValue = field?.value || '';
          console.log(`Evaluating: ${xpath} ${rule.condition_operator} ${rule.condition_value}, actual: ${fieldValue}`);
          
          if (rule.condition_operator === '=' && fieldValue === rule.condition_value) {
            conditionMet = true;
          }
        }
      }

      if (conditionMet) {
        targetStepId = rule.target_step_id;
        console.log(`Rule matched! Target step: ${targetStepId}`);
        break;
      }
    }
  }

  if (targetStepId) {
    const { data: targetStep } = await supabase
      .from('workflow_steps')
      .select('*')
      .eq('id', targetStepId)
      .single();

    if (targetStep?.step_type === 'department' && targetStep.department_id) {
      await handleDepartmentStep(supabase, instanceId, targetStep, companyId);
    } else if (targetStep?.step_type === 'decision') {
      await handleDecisionStep(supabase, instanceId, targetStep, documentData, workflowId, companyId);
    } else if (targetStep?.step_type === 'end') {
      await supabase
        .from('workflow_instances')
        .update({ 
          current_step_id: targetStepId,
          status: 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('id', instanceId);
      console.log(`Workflow completed (end step)`);
    }
  } else {
    // No matching rule - use fallback
    console.log(`No matching rules, checking fallback`);
    
    const { data: workflow } = await supabase
      .from('workflows')
      .select('fallback_step_id, fallback_department_id')
      .eq('id', workflowId)
      .single();

    // First try fallback_step_id (preferred)
    if (workflow?.fallback_step_id) {
      const { data: fallbackStep } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('id', workflow.fallback_step_id)
        .single();

      if (fallbackStep) {
        console.log(`Routing to fallback step: ${fallbackStep.step_name}`);
        if (fallbackStep.step_type === 'department' && fallbackStep.department_id) {
          await handleDepartmentStep(supabase, instanceId, fallbackStep, companyId);
        } else if (fallbackStep.step_type === 'decision') {
          await handleDecisionStep(supabase, instanceId, fallbackStep, documentData, workflowId, companyId);
        } else {
          // Just update current step
          await supabase
            .from('workflow_instances')
            .update({ current_step_id: fallbackStep.id })
            .eq('id', instanceId);
        }
      }
    } else if (workflow?.fallback_department_id) {
      // Legacy: fallback by department
      const { data: fallbackStep } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('workflow_id', workflowId)
        .eq('department_id', workflow.fallback_department_id)
        .eq('step_type', 'department')
        .single();

      if (fallbackStep) {
        console.log(`Routing to fallback department: ${fallbackStep.step_name}`);
        await handleDepartmentStep(supabase, instanceId, fallbackStep, companyId);
      }
    } else {
      console.log(`No fallback configured, document stays at decision step`);
    }
  }
}
