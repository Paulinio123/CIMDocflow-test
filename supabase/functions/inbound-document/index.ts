import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { evaluateCompoundConditions } from '../_shared/evaluateCompoundConditions.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { 
      workflow_id, 
      document_data, 
      external_reference,
      callback_url,
      api_key 
    } = await req.json()

    console.log('Received document insertion request:', { 
      workflow_id, 
      external_reference,
      has_callback_url: !!callback_url 
    })

    // Validate required fields
    if (!workflow_id || !document_data) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: workflow_id, document_data' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verify workflow exists and is active
    const { data: workflow, error: workflowError } = await supabase
      .from('workflows')
      .select('*')
      .eq('id', workflow_id)
      .eq('is_active', true)
      .single()

    if (workflowError || !workflow) {
      console.error('Workflow not found:', workflowError)
      return new Response(
        JSON.stringify({ error: 'Workflow not found or inactive' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get the start step for this workflow
    const { data: startStep, error: stepError } = await supabase
      .from('workflow_steps')
      .select('*')
      .eq('workflow_id', workflow_id)
      .eq('is_start_step', true)
      .single()

    if (stepError || !startStep) {
      console.error('Start step not found:', stepError)
      return new Response(
        JSON.stringify({ error: 'No start step found for workflow' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create workflow instance with external reference and callback info
    const instanceData: any = {
      workflow_id,
      document_data,
      current_step_id: startStep.id,
      started_by: 'api', // System user for API-initiated workflows
      status: 'active'
    }

    // Store external integration data in document_data
    if (external_reference || callback_url || api_key) {
      instanceData.document_data = {
        ...document_data,
        _external_integration: {
          external_reference,
          callback_url,
          api_key // Store securely for callback authentication
        }
      }
    }

    const { data: instance, error: instanceError } = await supabase
      .from('workflow_instances')
      .insert(instanceData)
      .select()
      .single()

    if (instanceError) {
      console.error('Error creating workflow instance:', instanceError)
      return new Response(
        JSON.stringify({ error: 'Failed to create workflow instance' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Workflow instance created:', instance.id)

    // If start step is a decision step, process it immediately
    if (startStep.step_type === 'decision') {
      console.log('Processing decision step immediately:', startStep.name)
      await processDecisionStep(supabase, instance.id, startStep, document_data)
      
      // Return here since decision processing will handle the routing
      return new Response(
        JSON.stringify({
          success: true,
          workflow_instance_id: instance.id,
          workflow_name: workflow.name,
          current_step: 'Processed via decision rules',
          message: 'Document successfully processed through workflow decision logic'
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Process the first step (create tasks if it's a department step)
    if (startStep.step_type === 'department' && startStep.department_id) {
      console.log('Processing department step:', startStep.name)
      
      // Get users in the department
      const { data: userDepartments, error: usersError } = await supabase
        .from('user_departments')
        .select('user_id')
        .eq('department_id', startStep.department_id)

      if (!usersError && userDepartments && userDepartments.length > 0) {
        // Calculate expiration time
        const now = new Date()
        let expirationTime: Date

        switch (startStep.sla_time_unit) {
          case 'hours':
            expirationTime = new Date(now.getTime() + (startStep.sla_duration * 60 * 60 * 1000))
            break
          case 'days':
            expirationTime = new Date(now.getTime() + (startStep.sla_duration * 24 * 60 * 60 * 1000))
            break
          case 'months':
            expirationTime = new Date(now)
            expirationTime.setMonth(now.getMonth() + startStep.sla_duration)
            break
          default:
            expirationTime = new Date(now.getTime() + (startStep.sla_duration * 60 * 60 * 1000))
        }

        // Create tasks for each user
        const tasks = userDepartments.map(ud => ({
          workflow_instance_id: instance.id,
          step_id: startStep.id,
          assigned_user_id: ud.user_id,
          assigned_department_id: startStep.department_id,
          expires_at: expirationTime.toISOString(),
          status: 'pending'
        }))

        const { error: tasksError } = await supabase
          .from('workflow_tasks')
          .insert(tasks)

        if (tasksError) {
          console.error('Error creating tasks:', tasksError)
        } else {
          console.log(`Created ${tasks.length} tasks for users`)
        }
      } else {
        // No users in department - route to fallback step
        console.log(`Start step department ${startStep.department_id} has no users. Checking for fallback step.`)
        
        const { data: fallbackStepId } = await supabase
          .rpc('get_workflow_fallback_step', { workflow_id: workflow_id });

        if (fallbackStepId) {
          console.log('Routing to fallback step:', fallbackStepId)
          
          // Get fallback step details
          const { data: fallbackStep } = await supabase
            .from('workflow_steps')
            .select('*')
            .eq('id', fallbackStepId)
            .single();

          if (fallbackStep) {
            // Update workflow instance to fallback step
            await supabase
              .from('workflow_instances')
              .update({ current_step_id: fallbackStepId })
              .eq('id', instance.id);

            // Create fallback task
            const fallbackTask = {
              workflow_instance_id: instance.id,
              step_id: fallbackStepId,
              assigned_user_id: null,
              assigned_department_id: fallbackStep.department_id,
              status: 'pending',
              expires_at: '2099-12-31 23:59:59+00',
              comments: `Document was routed here because start step "${startStep.name}" department had no users assigned.`
            };

            const { error: fallbackTaskError } = await supabase
              .from('workflow_tasks')
              .insert([fallbackTask]);

            if (fallbackTaskError) {
              console.error('Error creating fallback task:', fallbackTaskError)
            } else {
              console.log('Successfully created fallback task')
            }
          }
        } else {
          console.error('No fallback step configured for this workflow and no users in start department')
        }
      }
    }

    // Return success response with instance details
    return new Response(
      JSON.stringify({
        success: true,
        workflow_instance_id: instance.id,
        workflow_name: workflow.name,
        current_step: startStep.name,
        message: 'Document successfully inserted into workflow'
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error in inbound-document function:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// Helper function to process decision steps
async function processDecisionStep(supabase: any, instanceId: string, decisionStep: any, documentData: any) {
  console.log(`Processing decision step: ${decisionStep.name}`);
  
  // Get step rules for this decision step
  const { data: stepRules, error: rulesError } = await supabase
    .from('step_rules')
    .select('*')
    .eq('step_id', decisionStep.id)
    .order('rule_order');

  if (rulesError) {
    console.error('Error fetching step rules:', rulesError);
    return;
  }

  if (!stepRules || stepRules.length === 0) {
    console.log('No rules found for decision step - routing to fallback');
    await routeToFallback(supabase, instanceId);
    return;
  }

  console.log(`Found ${stepRules.length} rules for decision step ${decisionStep.name}`);
  
  let ruleMatched = false;
  
  // Evaluate each rule to find the next step
  for (const rule of stepRules) {
    let conditionMet = false;
    
    if (rule.rule_type === 'xml_field' && documentData) {
      // Check if rule has compound conditions
      if (rule.compound_conditions && rule.compound_conditions.conditions) {
        console.log(`Evaluating compound conditions with individual operators`);
        conditionMet = evaluateCompoundConditions(rule.compound_conditions, documentData);
        console.log(`Compound conditions result: ${conditionMet}`);
      } else {
        // Legacy single condition evaluation for backward compatibility
        let fieldValue = '';
        if (rule.condition_xpath.includes('@Name=')) {
          const nameMatch = rule.condition_xpath.match(/@Name="([^"]+)"/);
          if (nameMatch && documentData.fields) {
            const fieldName = nameMatch[1];
            const field = documentData.fields.find((f: any) => f.name === fieldName);
            fieldValue = field?.value || '';
          }
        }
        
        // Check condition
        const operator = rule.condition_operator || '=';
        if (operator === '=' && fieldValue === rule.condition_value) {
          conditionMet = true;
        } else if (operator === '!=' && fieldValue !== rule.condition_value) {
          conditionMet = true;
        }
        console.log(`XML condition (legacy): ${fieldValue} ${operator} ${rule.condition_value} = ${conditionMet}`);
      }
    }
    
    if (conditionMet && rule.target_step_id) {
      ruleMatched = true;
      
      // Get the target step details
      const { data: targetStep, error: stepError } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('id', rule.target_step_id)
        .single();

      if (!stepError && targetStep) {
        console.log(`Moving workflow to step: ${targetStep.name}`);
        
        // Update workflow instance current step
        const { error: instanceError } = await supabase
          .from('workflow_instances')
          .update({
            current_step_id: targetStep.id,
            updated_at: new Date().toISOString()
          })
          .eq('id', instanceId);

        if (instanceError) {
          console.error('Error updating workflow instance:', instanceError);
        } else {
          // Handle the target step based on its type
          if (targetStep.step_type === 'end') {
            await supabase
              .from('workflow_instances')
              .update({
                status: 'completed',
                completed_at: new Date().toISOString()
              })
              .eq('id', instanceId);
            
            console.log('Workflow marked as completed');
          } else if (targetStep.step_type === 'department' && targetStep.department_id) {
            // Create department-level task
            await createDepartmentTask(supabase, instanceId, targetStep);
          } else if (targetStep.step_type === 'fallback' && targetStep.department_id) {
            // Create fallback task
            await createFallbackTask(supabase, instanceId, targetStep);
          } else if (targetStep.step_type === 'decision') {
            // Recursively process another decision step
            await processDecisionStep(supabase, instanceId, targetStep, documentData);
          }
        }
      }
      break; // Stop at first matching rule
    }
  }
  
  // If no rules matched, route to fallback step
  if (!ruleMatched) {
    console.log('No rules matched - routing to fallback step');
    await routeToFallback(supabase, instanceId);
  }
}

// Helper function to route to fallback when no rules match
async function routeToFallback(supabase: any, instanceId: string) {
  console.log('Routing to fallback step due to no matching rules');
  
  // Get the workflow instance to find the fallback step
  const { data: workflowInstance, error: instanceError } = await supabase
    .from('workflow_instances')
    .select(`
      *,
      workflows!inner(fallback_step_id)
    `)
    .eq('id', instanceId)
    .single();

  if (instanceError || !workflowInstance?.workflows?.fallback_step_id) {
    console.error('No fallback step configured for this workflow:', instanceError);
    return;
  }

  // Get the fallback step details
  const { data: fallbackStep, error: stepError } = await supabase
    .from('workflow_steps')
    .select('*')
    .eq('id', workflowInstance.workflows.fallback_step_id)
    .single();

  if (stepError || !fallbackStep) {
    console.error('Error fetching fallback step:', stepError);
    return;
  }

  console.log(`Moving workflow to fallback step: ${fallbackStep.name}`);
  
  // Update workflow instance to the fallback step
  const { error: updateError } = await supabase
    .from('workflow_instances')
    .update({
      current_step_id: fallbackStep.id,
      updated_at: new Date().toISOString()
    })
    .eq('id', instanceId);

  if (updateError) {
    console.error('Error updating workflow instance to fallback step:', updateError);
    return;
  }

  // Create a task for the fallback step
  await createFallbackTask(supabase, instanceId, fallbackStep, 'No rules matched in decision step');
}

// Helper function to create department tasks
async function createDepartmentTask(supabase: any, instanceId: string, step: any) {
  console.log(`Creating department task for step: ${step.name}`);
  
  const newTask = {
    workflow_instance_id: instanceId,
    step_id: step.id,
    assigned_user_id: null,
    assigned_department_id: step.department_id,
    status: 'pending',
    expires_at: '2099-12-31 23:59:59+00'
  };

  const { error: tasksError } = await supabase
    .from('workflow_tasks')
    .insert([newTask]);

  if (tasksError) {
    console.error('Error creating department task:', tasksError);
  } else {
    console.log(`Created department task for ${step.name}`);
  }
}

// Helper function to create fallback tasks
async function createFallbackTask(supabase: any, instanceId: string, step: any, reason = 'Document routed to fallback step') {
  console.log(`Creating fallback task for step: ${step.name}`);
  
  const newTask = {
    workflow_instance_id: instanceId,
    step_id: step.id,
    assigned_user_id: null,
    assigned_department_id: step.department_id,
    status: 'pending',
    expires_at: '2099-12-31 23:59:59+00',
    comments: reason
  };

  const { error: tasksError } = await supabase
    .from('workflow_tasks')
    .insert([newTask]);

  if (tasksError) {
    console.error('Error creating fallback task:', tasksError);
  } else {
    console.log(`Created fallback task for ${step.name}`);
  }
}