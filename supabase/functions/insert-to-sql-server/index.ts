import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { workflowInstanceId } = await req.json()
    
    if (!workflowInstanceId) {
      throw new Error('workflowInstanceId is required')
    }

    console.log(`Processing SQL Server insert for workflow instance: ${workflowInstanceId}`)

    // Get SQL Server configuration
    const { data: sqlConfig, error: configError } = await supabase
      .from('sql_server_config')
      .select('*')
      .eq('enabled', true)
      .single()

    if (configError || !sqlConfig) {
      console.log('SQL Server integration not enabled or configured')
      return new Response(
        JSON.stringify({ success: false, message: 'SQL Server integration not enabled' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      )
    }

    // Get workflow instance with workflow details
    const { data: instance, error: instanceError } = await supabase
      .from('workflow_instances')
      .select(`
        *,
        workflows (
          id,
          name
        )
      `)
      .eq('id', workflowInstanceId)
      .single()

    if (instanceError || !instance) {
      throw new Error(`Workflow instance not found: ${instanceError?.message}`)
    }

    // Get process ID mapping for this workflow
    const { data: mapping, error: mappingError } = await supabase
      .from('workflow_process_mappings')
      .select('process_id')
      .eq('workflow_id', instance.workflow_id)
      .single()

    if (mappingError || !mapping) {
      console.log(`No ProcessID mapping found for workflow ${instance.workflow_id}`)
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'No ProcessID mapping configured for this workflow' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      )
    }

    // Extract XML content from document_data
    const documentData = instance.document_data as any
    console.log('Document data structure:', JSON.stringify(documentData, null, 2))
    
    const xmlContent = documentData?.files?.find((f: any) => f.name?.endsWith('.xml'))?.xmlContent || ''
    
    // Get original filename from document data - use fileName field first, then fall back to XML file name
    let originalFileName = documentData?.fileName || 
                           documentData?.fields?.find((f: any) => f.name === 'FileName')?.value ||
                           documentData?.files?.find((f: any) => f.name?.endsWith('.xml'))?.name || ''
    
    // Remove any file extension (.pdf, .xml) to get the base task number
    const taskNumber = originalFileName.replace(/\.(pdf|xml)$/i, '')
    
    console.log('Extracted XML content length:', xmlContent.length)
    console.log('XML content preview:', xmlContent.substring(0, 200))

    // Current date/time for StartDateTime
    const startDateTime = new Date().toISOString().slice(0, 23).replace('T', ' ')

    // Build connection string
    const connectionString = `Server=${sqlConfig.server};Database=${sqlConfig.database_name};User Id=${sqlConfig.username};Password=${sqlConfig.password};TrustServerCertificate=true;`
    
    console.log(`Connecting to SQL Server: ${sqlConfig.server}/${sqlConfig.database_name}`)
    
    try {
      // IMPORTANT: This edge function requires a REST API middleware to handle SQL Server connections
      // Use host.docker.internal for local development (edge functions run in Docker)
      // Example endpoint: POST http://host.docker.internal:8080/api/glyder-invoice
      
      const apiUrl = `http://host.docker.internal:8080/api/glyder-invoice`
      
      const payload = {
        server: sqlConfig.server,
        database: sqlConfig.database_name,
        username: sqlConfig.username,
        password: sqlConfig.password,
        State: 6,
        ProcessID: mapping.process_id,
        XML: xmlContent,
        StartDateTime: startDateTime,
        Done: 0,
        TaskNumber: taskNumber
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`SQL Server API error: ${response.status} - ${errorText}`)
      }

      const result = await response.json()
      
      console.log(`Successfully inserted record for TaskNumber: ${taskNumber}`)

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'Record inserted successfully',
          taskNumber,
          processId: mapping.process_id
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      )
    } catch (insertError) {
      console.error('Error inserting to SQL Server:', insertError)
      throw insertError
    }
  } catch (error) {
    console.error('Error in insert-to-sql-server function:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const errorDetails = error instanceof Error ? error.toString() : String(error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: errorMessage,
        details: errorDetails
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})
