import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.75.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    const keepWorkflowId = '39566eed-0734-4431-ad0b-fd13af0eb001'; // Ketenstandaard test

    console.log('Starting cleanup, keeping workflow:', keepWorkflowId);

    // Get workflows to delete
    const { data: workflowsToDelete, error: workflowsFetchError } = await supabaseClient
      .from('workflows')
      .select('id, name')
      .neq('id', keepWorkflowId);

    if (workflowsFetchError) throw workflowsFetchError;

    console.log(`Found ${workflowsToDelete?.length || 0} workflows to delete`);

    // Get workflow instance IDs to delete
    const { data: instancesToDelete } = await supabaseClient
      .from('workflow_instances')
      .select('id')
      .neq('workflow_id', keepWorkflowId);

    const instanceIds = instancesToDelete?.map(i => i.id) || [];

    // Delete workflow tasks for instances
    if (instanceIds.length > 0) {
      const { error: tasksError } = await supabaseClient
        .from('workflow_tasks')
        .delete()
        .in('workflow_instance_id', instanceIds);

      if (tasksError) console.error('Tasks deletion error:', tasksError);
    }

    // Delete workflow instances
    const { error: instancesError } = await supabaseClient
      .from('workflow_instances')
      .delete()
      .neq('workflow_id', keepWorkflowId);

    if (instancesError) console.error('Instances deletion error:', instancesError);

    // Delete step rules, transitions, and steps for each workflow
    for (const workflow of workflowsToDelete || []) {
      console.log(`Deleting data for workflow: ${workflow.name} (${workflow.id})`);

      // Get step IDs for this workflow
      const { data: steps } = await supabaseClient
        .from('workflow_steps')
        .select('id')
        .eq('workflow_id', workflow.id);

      const stepIds = steps?.map(s => s.id) || [];

      if (stepIds.length > 0) {
        // Delete step rules
        await supabaseClient
          .from('step_rules')
          .delete()
          .in('step_id', stepIds);

        // Delete workflow transitions
        await supabaseClient
          .from('workflow_transitions')
          .delete()
          .in('from_step_id', stepIds);

        // Delete workflow steps
        await supabaseClient
          .from('workflow_steps')
          .delete()
          .eq('workflow_id', workflow.id);
      }

      // Delete workflow departments
      await supabaseClient
        .from('workflow_departments')
        .delete()
        .eq('workflow_id', workflow.id);

      // Delete the workflow itself
      await supabaseClient
        .from('workflows')
        .delete()
        .eq('id', workflow.id);
    }

    console.log('Cleanup completed successfully');

    return new Response(
      JSON.stringify({
        success: true,
        message: 'All workflows deleted except Ketenstandaard test',
        deletedCount: workflowsToDelete?.length || 0
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Error during cleanup:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    )
  }
})
