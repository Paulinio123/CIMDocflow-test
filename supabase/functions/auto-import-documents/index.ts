import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { evaluateCompoundConditions } from '../_shared/evaluateCompoundConditions.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ImportRequest {
  workflowName: string
  files: {
    name: string
    content: string // base64 encoded file content
    type: string
  }[]
}

Deno.serve(async (req) => {
  console.log('🚀 ===== AUTO-IMPORT EDGE FUNCTION INVOKED =====');
  console.log('📋 Method:', req.method);
  console.log('📋 URL:', req.url);
  console.log('📋 Headers:', JSON.stringify(Object.fromEntries(req.headers.entries()), null, 2));
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('✓ CORS preflight request - responding 200');
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    console.log('✗ Method not allowed:', req.method);
    return new Response('Method not allowed', { 
      status: 405, 
      headers: corsHeaders 
    })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { workflowName, files }: ImportRequest = await req.json()

    console.log('✅ Request body parsed successfully');
    console.log(`📦 Processing auto-import for workflow: ${workflowName}, files count: ${files.length}`);

    // Find the workflow by name
    const { data: workflow, error: workflowError } = await supabase
      .from('workflows')
      .select('id, name, fallback_step_id, fallback_department_id')
      .eq('name', workflowName)
      .eq('is_active', true)
      .single()

    if (workflowError || !workflow) {
      console.error('Workflow not found:', workflowName, workflowError)
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: `Workflow "${workflowName}" not found or inactive` 
        }), 
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const results = []
    
    // Group files by base name (without extension) to handle XML+PDF pairs
    const fileGroups = new Map<string, typeof files>()
    
    for (const file of files) {
      const baseName = file.name.replace(/\.(xml|pdf)$/i, '')
      if (!fileGroups.has(baseName)) {
        fileGroups.set(baseName, [])
      }
      fileGroups.get(baseName)!.push(file)
    }
    
    console.log(`Grouped ${files.length} files into ${fileGroups.size} document groups`)

    // Process each file group (creating one workflow instance per group)
    for (const [baseName, groupFiles] of fileGroups) {
      try {
        console.log(`Processing document group: ${baseName} with ${groupFiles.length} files`)
        
        // IMPROVED DUPLICATE PREVENTION:
        // 1. Check for ANY existing instance with this fileName in this workflow (no time limit)
        // 2. This prevents duplicates even if files are re-imported days later
        const { data: existingInstances, error: checkError } = await supabase
          .from('workflow_instances')
          .select('id, created_at, document_data, status')
          .eq('workflow_id', workflow.id)
          .order('created_at', { ascending: false })
          .limit(500) // Check last 500 instances

        if (checkError) {
          console.error('Error checking for existing instances:', checkError)
        }

        // Check if any existing instance has the same fileName (base name)
        // Also check for fileName with .pdf extension for backwards compatibility
        const existingInstance = existingInstances?.find(instance => {
          const docFileName = instance.document_data?.fileName
          if (!docFileName) return false
          
          // Match exact baseName or baseName.pdf
          return docFileName === baseName || 
                 docFileName === `${baseName}.pdf` ||
                 docFileName.replace(/\.pdf$/i, '') === baseName
        })

        if (existingInstance) {
          console.log(`⚠️ DUPLICATE DETECTED: Workflow instance already exists for ${baseName}`)
          console.log(`   Existing ID: ${existingInstance.id}`)
          console.log(`   Created at: ${existingInstance.created_at}`)
          console.log(`   Status: ${existingInstance.status}`)
          
          // Don't merge files, just skip and report as duplicate
          results.push({
            fileName: baseName,
            success: false,
            workflowInstanceId: existingInstance.id,
            filesProcessed: 0,
            skipped: true,
            reason: `Document already exists (instance ${existingInstance.id} from ${existingInstance.created_at})`
          })
          continue
        }

        console.log(`✅ No duplicates found for ${baseName}, proceeding with creation`)
        
        let documentData: any = {
          fileName: baseName, // Use base name for the document
          importedAt: new Date().toISOString(),
          autoImported: true,
          fields: [
            { name: 'FileName', value: baseName }
          ],
          metadata: {
            submittedBy: 'auto-import',
            description: `Auto-imported document: ${baseName}`
          },
          files: []
        }
        
        // Process each file in the group
        for (const file of groupFiles) {
          try {
            console.log(`Processing file: ${file.name}`)

            // Decode base64 content
            const fileContent = atob(file.content)
            
            // Upload file to Supabase storage
            const fileName = `${Date.now()}-${file.name}`
            const { data: uploadData, error: uploadError } = await supabase.storage
              .from('documents')
              .upload(fileName, new Uint8Array([...fileContent].map(c => c.charCodeAt(0))), {
                contentType: file.type,
                upsert: false
              })

            if (uploadError) {
              console.error('Error uploading file:', uploadError)
              continue
            }

            // Get the public URL for the uploaded file
            const { data: urlData } = supabase.storage.from('documents').getPublicUrl(fileName)
            const fileUrl = urlData.publicUrl
            
            // Add file info to document data
            const fileInfo = {
              name: file.name,
              type: file.type,
              url: fileUrl,
              storagePath: fileName
            }
            documentData.files.push(fileInfo)
            
            // Add file-specific fields
            documentData.fields.push(
              { name: `${file.type.includes('xml') ? 'XML' : 'PDF'}_FileName`, value: file.name },
              { name: `${file.type.includes('xml') ? 'XML' : 'PDF'}_FileType`, value: file.type },
              { name: `${file.type.includes('xml') ? 'XML' : 'PDF'}_FileUrl`, value: fileUrl }
            )
            
            // Set primary file URL (prefer PDF for viewing)
            if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
              documentData.fileUrl = fileUrl
              documentData.fileType = file.type
            } else if (!documentData.fileUrl) {
              documentData.fileUrl = fileUrl
              documentData.fileType = file.type
            }

            // Parse XML files if applicable
            if (file.type === 'text/xml' || file.name.endsWith('.xml')) {
              try {
                const xmlData: { [key: string]: string } = {}
                let xmlFormat = 'unknown'
                
                // Detect XML format
                if (fileContent.includes('<Fields') || fileContent.includes('<Field Name=')) {
                  // Legacy format with Field elements
                  xmlFormat = 'legacy'
                  const fieldRegex = /<Field\s+Name="([^"]+)"[^>]*>\s*<Value>([^<]*)<\/Value>\s*<\/Field>/g
                  let match
                  
                  while ((match = fieldRegex.exec(fileContent)) !== null) {
                    const fieldName = match[1].trim()
                    const fieldValue = match[2].trim()
                    
                    // Only set if not already set (take first occurrence for duplicate fields)
                    if (fieldName && !xmlData[fieldName]) {
                      xmlData[fieldName] = fieldValue
                    }
                  }
                  
                  // Also extract any simple elements as fallback
                  const elementRegex = /<([^>\s\/]+)>([^<]+)<\/\1>/g
                  while ((match = elementRegex.exec(fileContent)) !== null) {
                    const tagName = match[1]
                    const textContent = match[2].trim()
                    
                    if (textContent && !tagName.includes(' ') && !xmlData[tagName]) {
                      xmlData[tagName] = textContent
                    }
                  }
                } else if (fileContent.includes('<AGP>') || fileContent.includes('<Glyder>') || fileContent.includes('<GrootBoekRegels>')) {
                  // AGP/Glyder format (Dutch invoice system)
                  xmlFormat = 'agp'
                  
                  const extractTag = (tagName: string, content: string, fieldName?: string) => {
                    const regex = new RegExp(`<${tagName}>([^<]*)</${tagName}>`, 'i')
                    const match = content.match(regex)
                    if (match && match[1].trim()) {
                      xmlData[fieldName || tagName] = match[1].trim()
                    }
                  }
                  
                  // Extract Header fields
                  extractTag('Factuurnummer', fileContent, 'invoice_number')
                  extractTag('CrediteurNummer', fileContent, 'creditor_number')
                  extractTag('FactuurDatum', fileContent, 'invoice_date')
                  extractTag('VervalDatum', fileContent, 'due_date')
                  extractTag('Omschrijving', fileContent, 'description')
                  extractTag('BetaalKenmerk', fileContent, 'payment_reference')
                  extractTag('ValutaCode', fileContent, 'currency')
                  extractTag('TotaalFactuurbedrag', fileContent, 'total_amount')
                  extractTag('Soort', fileContent, 'type')
                  extractTag('Leveranciernummer', fileContent, 'supplier_number')
                  extractTag('UniqueID', fileContent, 'unique_id')
                  extractTag('URL', fileContent, 'source_url')
                  
                  // Extract Glyder section fields
                  const glyderMatch = fileContent.match(/<Glyder>([\s\S]*?)<\/Glyder>/i)
                  if (glyderMatch) {
                    const glyderContent = glyderMatch[1]
                    extractTag('Archive', glyderContent, 'archive')
                    extractTag('SubArchive', glyderContent, 'sub_archive')
                    extractTag('Administratie', glyderContent, 'administration')
                    extractTag('InvoiceID', glyderContent, 'glyder_invoice_id')
                    
                    // Extract all MetaData fields (01-16)
                    for (let i = 1; i <= 16; i++) {
                      const num = i.toString().padStart(2, '0')
                      extractTag(`MetaData${num}`, glyderContent, `MetaData${num}`)
                    }
                  }
                  
                  // Extract BTW (VAT) rules
                  const btwSection = fileContent.match(/<Btw>([\s\S]*?)<\/Btw>/i)
                  if (btwSection) {
                    const btwRegels = btwSection[1].matchAll(/<Regel>([\s\S]*?)<\/Regel>/gi)
                    let btwIndex = 0
                    for (const regel of btwRegels) {
                      const regelContent = regel[1]
                      const suffix = btwIndex === 0 ? '' : `_${btwIndex + 1}`
                      
                      const percentMatch = regelContent.match(/<Percentage>([^<]*)<\/Percentage>/i)
                      const btwBedragMatch = regelContent.match(/<BTWBedrag>([^<]*)<\/BTWBedrag>/i)
                      const grondSlagMatch = regelContent.match(/<GrondSlag>([^<]*)<\/GrondSlag>/i)
                      
                      if (percentMatch) xmlData[`tax_percentage${suffix}`] = percentMatch[1].trim()
                      if (btwBedragMatch) xmlData[`tax_amount${suffix}`] = btwBedragMatch[1].trim()
                      if (grondSlagMatch) xmlData[`tax_base${suffix}`] = grondSlagMatch[1].trim()
                      
                      btwIndex++
                    }
                  }
                  
                  // Extract GrootBoekRegels (General Ledger lines) including WFOmschrijving
                  const glSection = fileContent.match(/<GrootBoekRegels>([\s\S]*?)<\/GrootBoekRegels>/i)
                  if (glSection) {
                    const glRegels = glSection[1].matchAll(/<Regel>([\s\S]*?)<\/Regel>/gi)
                    let glIndex = 0
                    for (const regel of glRegels) {
                      const regelContent = regel[1]
                      const suffix = glIndex === 0 ? '' : `_${glIndex + 1}`
                      
                      const grootboekMatch = regelContent.match(/<GrootboekNummer>([^<]*)<\/GrootboekNummer>/i)
                      const bedragMatch = regelContent.match(/<Bedrag>([^<]*)<\/Bedrag>/i)
                      const dcMatch = regelContent.match(/<DebetCredit>([^<]*)<\/DebetCredit>/i)
                      const omschrijvingMatch = regelContent.match(/<Omschrijving>([^<]*)<\/Omschrijving>/i)
                      const filiaalMatch = regelContent.match(/<FiliaalCode>([^<]*)<\/FiliaalCode>/i)
                      const wfOmschrijvingMatch = regelContent.match(/<WFOmschrijving>([^<]*)<\/WFOmschrijving>/i)
                      
                      if (grootboekMatch) xmlData[`gl_account${suffix}`] = grootboekMatch[1].trim()
                      if (bedragMatch) xmlData[`gl_amount${suffix}`] = bedragMatch[1].trim()
                      if (dcMatch) xmlData[`gl_debit_credit${suffix}`] = dcMatch[1].trim()
                      if (omschrijvingMatch) xmlData[`gl_description${suffix}`] = omschrijvingMatch[1].trim()
                      if (filiaalMatch) xmlData[`gl_branch${suffix}`] = filiaalMatch[1].trim()
                      if (wfOmschrijvingMatch) xmlData[`gl_workflow_description${suffix}`] = wfOmschrijvingMatch[1].trim()
                      
                      glIndex++
                    }
                  }
                  
                  console.log('AGP XML parsed, extracted fields:', Object.keys(xmlData))
                } else if (fileContent.includes('urn:oasis:names:specification:ubl') || fileContent.includes('<Invoice')) {
                  // PEPPOL UBL format
                  xmlFormat = 'peppol'
                  
                  // Extract common invoice fields from PEPPOL format
                  const peppolFields = [
                    { name: 'InvoiceNumber', regex: /<cbc:ID[^>]*>([^<]+)<\/cbc:ID>/, firstOnly: true },
                    { name: 'IssueDate', regex: /<cbc:IssueDate[^>]*>([^<]+)<\/cbc:IssueDate>/ },
                    { name: 'DueDate', regex: /<cbc:DueDate[^>]*>([^<]+)<\/cbc:DueDate>/ },
                    { name: 'InvoiceTypeCode', regex: /<cbc:InvoiceTypeCode[^>]*>([^<]+)<\/cbc:InvoiceTypeCode>/ },
                    { name: 'DocumentCurrencyCode', regex: /<cbc:DocumentCurrencyCode[^>]*>([^<]+)<\/cbc:DocumentCurrencyCode>/ },
                    { name: 'OrderReference', regex: /<cac:OrderReference>[\s\S]*?<cbc:ID[^>]*>([^<]+)<\/cbc:ID>/ },
                    { name: 'SupplierName', regex: /<cac:AccountingSupplierParty>[\s\S]*?<cac:PartyName>[\s\S]*?<cbc:Name[^>]*>([^<]+)<\/cbc:Name>/ },
                    { name: 'SupplierVAT', regex: /<cac:AccountingSupplierParty>[\s\S]*?<cac:PartyTaxScheme>[\s\S]*?<cbc:CompanyID[^>]*>([^<]+)<\/cbc:CompanyID>/ },
                    { name: 'SupplierStreet', regex: /<cac:AccountingSupplierParty>[\s\S]*?<cbc:StreetName[^>]*>([^<]+)<\/cbc:StreetName>/ },
                    { name: 'SupplierCity', regex: /<cac:AccountingSupplierParty>[\s\S]*?<cbc:CityName[^>]*>([^<]+)<\/cbc:CityName>/ },
                    { name: 'SupplierPostalCode', regex: /<cac:AccountingSupplierParty>[\s\S]*?<cbc:PostalZone[^>]*>([^<]+)<\/cbc:PostalZone>/ },
                    { name: 'CustomerName', regex: /<cac:AccountingCustomerParty>[\s\S]*?<cac:PartyName>[\s\S]*?<cbc:Name[^>]*>([^<]+)<\/cbc:Name>/ },
                    { name: 'CustomerVAT', regex: /<cac:AccountingCustomerParty>[\s\S]*?<cac:PartyTaxScheme>[\s\S]*?<cbc:CompanyID[^>]*>([^<]+)<\/cbc:CompanyID>/ },
                    { name: 'CustomerStreet', regex: /<cac:AccountingCustomerParty>[\s\S]*?<cbc:StreetName[^>]*>([^<]+)<\/cbc:StreetName>/ },
                    { name: 'CustomerCity', regex: /<cac:AccountingCustomerParty>[\s\S]*?<cbc:CityName[^>]*>([^<]+)<\/cbc:CityName>/ },
                    { name: 'CustomerPostalCode', regex: /<cac:AccountingCustomerParty>[\s\S]*?<cbc:PostalZone[^>]*>([^<]+)<\/cbc:PostalZone>/ },
                    { name: 'TaxAmount', regex: /<cac:TaxTotal>[\s\S]*?<cbc:TaxAmount[^>]*>([^<]+)<\/cbc:TaxAmount>/ },
                    { name: 'TaxExclusiveAmount', regex: /<cbc:TaxExclusiveAmount[^>]*>([^<]+)<\/cbc:TaxExclusiveAmount>/ },
                    { name: 'TaxInclusiveAmount', regex: /<cbc:TaxInclusiveAmount[^>]*>([^<]+)<\/cbc:TaxInclusiveAmount>/ },
                    { name: 'PayableAmount', regex: /<cbc:PayableAmount[^>]*>([^<]+)<\/cbc:PayableAmount>/ },
                  ]
                  
                  let firstIdProcessed = false
                  for (const field of peppolFields) {
                    if (field.firstOnly && firstIdProcessed && field.name === 'InvoiceNumber') {
                      continue
                    }
                    
                    const match = field.regex.exec(fileContent)
                    if (match && match[1]) {
                      xmlData[field.name] = match[1].trim()
                      if (field.firstOnly) firstIdProcessed = true
                    }
                  }
                  
                  console.log('PEPPOL XML parsed, extracted fields:', xmlData)
                }
                
                // Normalize field names to match UI expectations (case-insensitive aliases)
                const findKeyCI = (key: string) => Object.keys(xmlData).find(k => k.toLowerCase() === key.toLowerCase());
                const setCanonical = (canonicalKey: string, aliases: string[]) => {
                  if (xmlData[canonicalKey] !== undefined) return;
                  for (const alias of aliases) {
                    const found = findKeyCI(alias);
                    if (found) {
                      xmlData[canonicalKey] = xmlData[found];
                      break;
                    }
                  }
                };

                // Ensure canonical keys used by the UI always exist
                setCanonical('BTW bedrag', ['BTW Bedrag', 'BTW']);
                setCanonical('Netto bedrag', ['Netto Bedrag', 'Netto']);

                documentData.xmlData = xmlData
                documentData.xmlFormat = xmlFormat
                
                // Add XML fields to the existing fields array
                const xmlFields = Object.entries(xmlData).map(([name, value]) => ({
                  name,
                  value
                }))
                documentData.fields = [...documentData.fields, ...xmlFields]
                
                console.log(`Extracted XML data from ${file.name} (${xmlFormat} format) with ${Object.keys(xmlData).length} fields:`, Object.keys(xmlData))
              } catch (xmlError) {
                console.error('Error parsing XML:', xmlError)
                documentData.xmlParseError = String(xmlError)
              }
            }
          } catch (fileError) {
            console.error(`Error processing file ${file.name}:`, fileError)
          }
        } // End of file processing loop

        // Create workflow instance (one per file group)
        const { data: instance, error: instanceError } = await supabase
          .from('workflow_instances')
          .insert({
            workflow_id: workflow.id,
            document_data: documentData,
            started_by: '00000000-0000-0000-0000-000000000000', // System user
            status: 'active'
          })
          .select()
          .single()

        if (instanceError) {
          // Check if this is a unique constraint violation (race condition duplicate)
          if (instanceError.code === '23505' || instanceError.message?.includes('unique') || instanceError.message?.includes('duplicate')) {
            console.log(`⚠️ DUPLICATE PREVENTED BY DB CONSTRAINT: ${baseName} already exists in workflow`)
            results.push({
              fileName: baseName,
              success: false,
              skipped: true,
              reason: `Duplicate prevented by database constraint`
            })
          } else {
            console.error('Error creating workflow instance:', instanceError)
            results.push({
              fileName: baseName,
              success: false,
              error: instanceError.message
            })
          }
          continue
        }

        console.log(`✅ ========================================`)
        console.log(`📄 WORKFLOW INSTANCE CREATED`)
        console.log(`   Instance ID: ${instance.id}`)
        console.log(`   Document: ${baseName}`)
        console.log(`   Workflow: ${workflow.name} (${workflow.id})`)
        console.log(`   Status: ${instance.status}`)
        console.log(`   Files: ${documentData.files?.length || 0}`)
        console.log(`========================================`)

        // Get workflow start step and handle different step types
        const { data: startStep } = await supabase
          .from('workflow_steps')
          .select('*')
          .eq('workflow_id', workflow.id)
          .eq('is_start_step', true)
          .single()

        if (startStep) {
          console.log(`🎯 START STEP FOUND: ${startStep.name} (${startStep.step_type} type)`)
          
          if (startStep.step_type === 'department' && startStep.department_id) {
            console.log(`📌 Department step - Department ID: ${startStep.department_id}`)
            
            // Handle department steps - create tasks for department users
            const { data: departmentUsers } = await supabase
              .from('user_departments')
              .select('user_id')
              .eq('department_id', startStep.department_id)

            console.log(`   Found ${departmentUsers?.length || 0} users in department`)

            if (departmentUsers && departmentUsers.length > 0) {
              // Calculate expiration time
              const expiresAt = new Date()
              const duration = startStep.sla_duration || 24
              const timeUnit = startStep.sla_time_unit || 'hours'
              
              if (timeUnit === 'hours') {
                expiresAt.setHours(expiresAt.getHours() + duration)
              } else if (timeUnit === 'days') {
                expiresAt.setDate(expiresAt.getDate() + duration)
              }

              // Create one task for the department (not per user)
              const task = {
                workflow_instance_id: instance.id,
                step_id: startStep.id,
                assigned_user_id: null, // Department-level task
                assigned_department_id: startStep.department_id,
                expires_at: expiresAt.toISOString(),
                status: 'pending'
              }

              const { data: createdTask, error: taskError } = await supabase
                .from('workflow_tasks')
                .insert([task])
                .select()
              
              if (taskError) {
                console.error(`❌ ERROR creating task:`, taskError)
              } else {
                console.log(`✅ ========================================`)
                console.log(`📋 WORKFLOW TASK CREATED`)
                console.log(`   Task ID: ${createdTask?.[0]?.id}`)
                console.log(`   Instance ID: ${instance.id}`)
                console.log(`   Step: ${startStep.name} (${startStep.id})`)
                console.log(`   Department ID: ${startStep.department_id}`)
                console.log(`   Status: pending`)
                console.log(`   Expires: ${expiresAt.toISOString()}`)
                console.log(`   Users in dept: ${departmentUsers.length}`)
                console.log(`========================================`)
              }
            } else {
              console.warn(`⚠️ No users found in department ${startStep.department_id}`)
            }
          } else if (startStep.step_type === 'decision') {
            console.log(`🔀 Decision step - Evaluating rules...`)
            
            // Handle decision steps - evaluate rules to determine next step
            console.log(`Start step is a decision step - evaluating rules for instance ${instance.id}`)
            
            // Get rules for this decision step
            const { data: rules } = await supabase
              .from('step_rules')
              .select('*')
              .eq('step_id', startStep.id)
              .order('rule_order')
            
            console.log(`   Found ${rules?.length || 0} rules to evaluate`)
            
            let targetStepId = null
            
            if (rules && rules.length > 0) {
              // Evaluate rules based on XML data
              for (const rule of rules) {
                if (rule.rule_type === 'xml_field' && documentData.xmlData) {
                  let isMatch = false;
                  
                  // Check if rule has compound conditions
                  if (rule.compound_conditions && rule.compound_conditions.conditions) {
                    console.log(`Evaluating compound conditions with individual operators`);
                    
                    const conditionResults = rule.compound_conditions.conditions.map((condition: any, idx: number) => {
                      const nameMatch = condition.xpath.match(/@Name="([^"]+)"/);
                      if (!nameMatch) return false;
                      
                      const fieldName = nameMatch[1];
                      const fieldValue = documentData.xmlData[fieldName] || '';
                      const operator = condition.operator;
                      const expectedValue = condition.value;
                      
                      let conditionMet = false;
                      
                      if (operator === '=') {
                        conditionMet = fieldValue === expectedValue;
                      } else if (['>', '<', '>=', '<=', '!='].includes(operator)) {
                        const numValue = parseFloat(fieldValue.replace(',', '.'));
                        const numCondition = parseFloat(expectedValue.replace(',', '.'));
                        if (!isNaN(numValue) && !isNaN(numCondition)) {
                          if (operator === '>') conditionMet = numValue > numCondition;
                          else if (operator === '<') conditionMet = numValue < numCondition;
                          else if (operator === '>=') conditionMet = numValue >= numCondition;
                          else if (operator === '<=') conditionMet = numValue <= numCondition;
                          else if (operator === '!=') conditionMet = numValue !== numCondition;
                        }
                      } else if (operator === 'contains') {
                        conditionMet = fieldValue.includes(expectedValue);
                      } else if (operator === 'starts_with') {
                        conditionMet = fieldValue.startsWith(expectedValue);
                      } else if (operator === 'ends_with') {
                        conditionMet = fieldValue.endsWith(expectedValue);
                      }
                      
                      return conditionMet;
                    });
                    
                    // Evaluate with individual operators
                    isMatch = conditionResults[0];
                    for (let i = 0; i < rule.compound_conditions.conditions.length - 1; i++) {
                      const operator = rule.compound_conditions.conditions[i].logic_operator || 'AND';
                      if (operator === 'AND') {
                        isMatch = isMatch && conditionResults[i + 1];
                      } else {
                        isMatch = isMatch || conditionResults[i + 1];
                      }
                    }
                    
                    console.log(`Compound conditions result: ${isMatch}`);
                  } else {
                    // Legacy single condition evaluation
                    const nameMatch = rule.condition_xpath.match(/@Name="([^"]+)"/);
                    if (nameMatch) {
                      const fieldName = nameMatch[1];
                      const fieldValue = documentData.xmlData[fieldName];
                      
                      if (fieldValue) {
                        const operator = rule.condition_operator;
                        
                        if (operator === '=') {
                          isMatch = fieldValue === rule.condition_value;
                        } else if (['>', '<', '>=', '<=', '!='].includes(operator)) {
                          const numValue = parseFloat(fieldValue.replace(',', '.'));
                          const numCondition = parseFloat(rule.condition_value.replace(',', '.'));
                          
                          if (!isNaN(numValue) && !isNaN(numCondition)) {
                            if (operator === '>') isMatch = numValue > numCondition;
                            else if (operator === '<') isMatch = numValue < numCondition;
                            else if (operator === '>=') isMatch = numValue >= numCondition;
                            else if (operator === '<=') isMatch = numValue <= numCondition;
                            else if (operator === '!=') isMatch = numValue !== numCondition;
                          }
                        }
                        
                        if (!isMatch) {
                          console.log(`   Rule not matched: ${fieldName} (${fieldValue}) ${operator} ${rule.condition_value}`);
                        }
                      }
                    }
                  }
                  
                  if (isMatch) {
                    targetStepId = rule.target_step_id;
                    console.log(`✅ Rule matched! Routing to step: ${targetStepId}`);
                    break;
                  }
                }
              }
            }
            
            if (targetStepId) {
              // Get the target step details
              const { data: targetStep } = await supabase
                .from('workflow_steps')
                .select('*')
                .eq('id', targetStepId)
                .single()
              
              if (targetStep && targetStep.step_type === 'end') {
                // End step reached - mark workflow as completed
                console.log(`✅ End step reached, marking workflow instance ${instance.id} as completed`)
                await supabase
                  .from('workflow_instances')
                  .update({ 
                    current_step_id: targetStepId,
                    status: 'completed',
                    completed_at: new Date().toISOString()
                  })
                  .eq('id', instance.id)
              } else if (targetStep && targetStep.step_type === 'department' && targetStep.department_id) {
                // Update current step and create tasks for target department step
                await supabase
                  .from('workflow_instances')
                  .update({ current_step_id: targetStepId })
                  .eq('id', instance.id)
                
                // Get users in the department
                const { data: departmentUsers } = await supabase
                  .from('user_departments')
                  .select('user_id')
                  .eq('department_id', targetStep.department_id)

                if (departmentUsers && departmentUsers.length > 0) {
                  // Calculate expiration time
                  const expiresAt = new Date()
                  const duration = targetStep.sla_duration || 24
                  const timeUnit = targetStep.sla_time_unit || 'hours'
                  
                  if (timeUnit === 'hours') {
                    expiresAt.setHours(expiresAt.getHours() + duration)
                  } else if (timeUnit === 'days') {
                    expiresAt.setDate(expiresAt.getDate() + duration)
                  }

                  // Create one task for the department (not per user)
                  const task = {
                    workflow_instance_id: instance.id,
                    step_id: targetStepId,
                    assigned_user_id: null, // Department-level task
                    assigned_department_id: targetStep.department_id,
                    expires_at: expiresAt.toISOString(),
                    status: 'pending'
                  }

                  await supabase.from('workflow_tasks').insert([task])
                  console.log(`Created 1 task for target step ${targetStepId} in workflow instance ${instance.id}`)
                }
              }
            } else {
              // No matching rule found - route to fallback department
              console.log(`⚠️ No matching rules found for workflow instance ${instance.id}`)
              
              if (workflow.fallback_department_id) {
                console.log(`🔄 Routing to fallback department: ${workflow.fallback_department_id}`)
                
                // Find a department step that matches the fallback department
                const { data: fallbackStep } = await supabase
                  .from('workflow_steps')
                  .select('*')
                  .eq('workflow_id', workflow.id)
                  .eq('step_type', 'department')
                  .eq('department_id', workflow.fallback_department_id)
                  .single()
                
                if (fallbackStep) {
                  console.log(`✅ Found fallback department step: ${fallbackStep.name}`)
                  
                  // Update workflow instance to fallback step
                  await supabase
                    .from('workflow_instances')
                    .update({ current_step_id: fallbackStep.id })
                    .eq('id', instance.id)
                  
                  // Get users in fallback department
                  const { data: fallbackUsers } = await supabase
                    .from('user_departments')
                    .select('user_id')
                    .eq('department_id', fallbackStep.department_id)
                  
                  console.log(`   Found ${fallbackUsers?.length || 0} users in fallback department`)
                  
                  if (fallbackUsers && fallbackUsers.length > 0) {
                    // Calculate expiration time
                    const expiresAt = new Date()
                    const duration = fallbackStep.sla_duration || 24
                    const timeUnit = fallbackStep.sla_time_unit || 'hours'
                    
                    if (timeUnit === 'minutes') expiresAt.setMinutes(expiresAt.getMinutes() + duration)
                    else if (timeUnit === 'hours') expiresAt.setHours(expiresAt.getHours() + duration)
                    else if (timeUnit === 'days') expiresAt.setDate(expiresAt.getDate() + duration)
                    
                    // Create fallback task
                    const fallbackTask = {
                      workflow_instance_id: instance.id,
                      step_id: fallbackStep.id,
                      assigned_department_id: fallbackStep.department_id,
                      assigned_user_id: null,
                      expires_at: expiresAt.toISOString(),
                      status: 'pending'
                    }
                    
                    const { data: createdTask, error: taskError } = await supabase
                      .from('workflow_tasks')
                      .insert([fallbackTask])
                      .select()
                    
                    if (taskError) {
                      console.error(`❌ ERROR creating fallback task:`, taskError)
                    } else {
                      console.log(`✅ Fallback task created for department ${fallbackStep.department_id}`)
                    }
                  } else {
                    console.warn(`⚠️ No users found in fallback department ${fallbackStep.department_id}`)
                  }
                } else {
                  console.warn(`⚠️ Fallback department ${workflow.fallback_department_id} configured but no corresponding department step found`)
                  // Update instance status to indicate routing failure
                  await supabase
                    .from('workflow_instances')
                    .update({ 
                      current_step_id: startStep.id,
                      status: 'failed'
                    })
                    .eq('id', instance.id)
                }
              } else {
                console.warn(`⚠️ No fallback department configured for workflow ${workflow.name}`)
                // Update instance status to indicate routing failure
                await supabase
                  .from('workflow_instances')
                  .update({ 
                    current_step_id: startStep.id,
                    status: 'failed'
                  })
                  .eq('id', instance.id)
              }
            }
          }
        }

        results.push({
          fileName: baseName,
          success: true,
          workflowInstanceId: instance.id,
          filesProcessed: groupFiles.length
        })

      } catch (error) {
        console.error('Error processing document group:', baseName, error)
        results.push({
          fileName: baseName,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    } // End of file group processing

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${files.length} files into ${fileGroups.size} document groups for workflow "${workflowName}"`,
        results
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    const err = error as Error;
    console.error('❌ ===== FATAL ERROR IN AUTO-IMPORT =====');
    console.error('Error type:', err.constructor.name);
    console.error('Error message:', err.message);
    console.error('Error stack:', err.stack);
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Internal server error',
        error: String(error)
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})