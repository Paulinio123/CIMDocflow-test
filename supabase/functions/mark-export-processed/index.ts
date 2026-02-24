import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { instanceId, glyderInvoiceId, processedAt, pdfPath, xmlPath, error } = await req.json();

    if (!instanceId) {
      return new Response(
        JSON.stringify({ error: 'instanceId is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Marking instance ${instanceId} as processed`);

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Update workflow instance with export status
    const updateData: any = {
      exported_to_docflowuit: true,
      exported_at: processedAt || new Date().toISOString()
    };

    // Note: glyder_invoice_id is stored in document_data.export_paths below

    // Store file paths if provided (in document_data or separate field)
    if (pdfPath || xmlPath) {
      // Get current document_data
      const { data: currentInstance } = await supabase
        .from('workflow_instances')
        .select('document_data')
        .eq('id', instanceId)
        .single();

      if (currentInstance) {
        updateData.document_data = {
          ...currentInstance.document_data,
          export_paths: {
            pdf: pdfPath,
            xml: xmlPath,
            glyder_invoice_id: glyderInvoiceId
          }
        };
      }
    }

    // If error occurred, mark accordingly
    if (error) {
      updateData.export_error = error;
      updateData.exported_to_docflowuit = false;
    }

    const { data, error: updateError } = await supabase
      .from('workflow_instances')
      .update(updateData)
      .eq('id', instanceId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating instance:', updateError);
      return new Response(
        JSON.stringify({ error: updateError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Successfully marked instance ${instanceId} as processed`);

    return new Response(
      JSON.stringify({
        success: true,
        instanceId,
        glyderInvoiceId,
        updatedAt: updateData.exported_at
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in mark-export-processed:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
