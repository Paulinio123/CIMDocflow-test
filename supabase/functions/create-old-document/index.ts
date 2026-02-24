import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    const { departmentName, daysAgo = 5 } = await req.json();

    // Get department
    const { data: department } = await supabaseAdmin
      .from('departments')
      .select('id')
      .ilike('name', `%${departmentName}%`)
      .single();

    if (!department) {
      throw new Error(`Department '${departmentName}' not found`);
    }

    // Get workflow and step
    const { data: workflow } = await supabaseAdmin
      .from('workflows')
      .select('id')
      .eq('is_active', true)
      .single();

    if (!workflow) {
      throw new Error('No active workflow found');
    }

    const { data: step } = await supabaseAdmin
      .from('workflow_steps')
      .select('id')
      .eq('department_id', department.id)
      .single();

    if (!step) {
      throw new Error(`No step found for department '${departmentName}'`);
    }

    const oldDate = new Date();
    oldDate.setDate(oldDate.getDate() - daysAgo);

    // Create workflow instance
    const { data: instance, error: instanceError } = await supabaseAdmin
      .from('workflow_instances')
      .insert({
        workflow_id: workflow.id,
        document_data: {
          'Netto bedrag': '450,00',
          'Factuurnummer': `OLD-${Date.now()}`,
          'Leverancier': 'Test Supplier BV'
        },
        status: 'active',
        current_step_id: step.id,
        started_at: oldDate.toISOString(),
        created_at: oldDate.toISOString(),
        updated_at: oldDate.toISOString()
      })
      .select()
      .single();

    if (instanceError) throw instanceError;

    // Create task
    const expiresAt = new Date(oldDate);
    expiresAt.setHours(expiresAt.getHours() + 24);

    const { data: task, error: taskError } = await supabaseAdmin
      .from('workflow_tasks')
      .insert({
        workflow_instance_id: instance.id,
        step_id: step.id,
        assigned_department_id: department.id,
        status: 'pending',
        assigned_at: oldDate.toISOString(),
        created_at: oldDate.toISOString(),
        expires_at: expiresAt.toISOString()
      })
      .select()
      .single();

    if (taskError) throw taskError;

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Old document created successfully',
        instance,
        task
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    );

  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400
      }
    );
  }
});
