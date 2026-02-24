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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Finding stuck workflow instances...');

    // Find active workflow instances that have no pending tasks
    const { data: stuckInstances, error: instanceError } = await supabase
      .from('workflow_instances')
      .select(`
        id,
        workflow_id,
        current_step_id,
        document_data,
        workflows!inner(
          id,
          name,
          fallback_step_id,
          workflow_steps!workflows_fallback_step_id_fkey(
            id,
            name,
            department_id,
            departments(name)
          )
        )
      `)
      .eq('status', 'active')
      .not('current_step_id', 'is', null);

    if (instanceError) {
      console.error('Error fetching instances:', instanceError);
      throw instanceError;
    }

    console.log(`Found ${stuckInstances?.length || 0} active instances`);

    if (!stuckInstances || stuckInstances.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No stuck workflows found',
          routed: 0 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const routedInstances = [];

    // Check each instance for pending tasks
    for (const instance of stuckInstances) {
      const { data: pendingTasks } = await supabase
        .from('workflow_tasks')
        .select('id')
        .eq('workflow_instance_id', instance.id)
        .eq('status', 'pending')
        .limit(1);

      // If no pending tasks, this is stuck
      if (!pendingTasks || pendingTasks.length === 0) {
        console.log(`Instance ${instance.id} is stuck, routing to fallback...`);
        
        const workflow = instance.workflows as any;
        const fallbackStep = workflow.workflow_steps;
        const fallbackStepId = workflow.fallback_step_id;

        if (!fallbackStepId || !fallbackStep) {
          console.log(`No fallback step for workflow ${workflow.id}, skipping`);
          continue;
        }

        const fallbackDeptId = fallbackStep.department_id;
        const fallbackDeptName = fallbackStep.departments?.name || 'Unknown';

        // Update the workflow instance to the fallback step
        const { error: updateError } = await supabase
          .from('workflow_instances')
          .update({ current_step_id: fallbackStepId })
          .eq('id', instance.id);

        if (updateError) {
          console.error(`Error updating instance ${instance.id}:`, updateError);
          continue;
        }

        // Create a task for the fallback step's department
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

        const { error: taskError } = await supabase
          .from('workflow_tasks')
          .insert({
            workflow_instance_id: instance.id,
            step_id: fallbackStepId,
            assigned_department_id: fallbackDeptId,
            status: 'pending',
            expires_at: expiresAt.toISOString(),
            comments: 'Auto-routed from stuck workflow - no matching rules found'
          });

        if (taskError) {
          console.error(`Error creating task for instance ${instance.id}:`, taskError);
          continue;
        }

        routedInstances.push({
          instanceId: instance.id,
          workflowName: workflow.name,
          fallbackDepartment: fallbackDeptName
        });

        console.log(`Successfully routed instance ${instance.id} to fallback step: ${fallbackStep.name}`);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        message: `Routed ${routedInstances.length} stuck workflows to their fallback departments`,
        routed: routedInstances.length,
        details: routedInstances
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in route-stuck-workflows:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
