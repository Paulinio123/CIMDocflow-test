import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.51.0'
import { evaluateCompoundConditions } from '../_shared/evaluateCompoundConditions.ts'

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
    const { taskId, action, comments, userId } = await req.json();
    
    if (!taskId || !action) {
      return new Response(
        JSON.stringify({ error: 'taskId and action are required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Processing task completion: ${taskId} with action: ${action} by user: ${userId || 'unknown'}`);

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the task details
    const { data: task, error: taskError } = await supabase
      .from('workflow_tasks')
      .select(`
        *,
        workflow_instance:workflow_instances(*),
        step:workflow_steps(*)
      `)
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      console.error('Error fetching task:', taskError);
      return new Response(
        JSON.stringify({ error: 'Task not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Task found:', { 
      id: task.id, 
      instanceId: task.workflow_instance_id,
      currentStep: task.step?.name,
      assignedDepartmentId: task.assigned_department_id
    });

    // Update the task with completion details including the user who completed it
    const { error: updateError } = await supabase
      .from('workflow_tasks')
      .update({
        status: 'completed',
        action_taken: action,
        comments: comments,
        completed_at: new Date().toISOString(),
        assigned_user_id: userId || null
      })
      .eq('id', taskId);

    if (updateError) {
      console.error('Error updating task:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update task' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Task updated successfully');

    // Now determine the next step based on workflow progression
    let nextStepName = 'Task completed';
    
    console.log('Starting workflow progression logic');
    
    // For department steps, we need to find the first decision step after this department
    if (task.step?.step_type === 'department') {
      console.log(`Current step is a department step: ${task.step.name}`);
      
      // Get the first decision step that comes after this department step
      const { data: nextStep, error: nextStepError } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('workflow_id', task.workflow_instance.workflow_id)
        .eq('step_type', 'decision')
        .gt('step_order', task.step.step_order)
        .order('step_order')
        .limit(1)
        .single();

      if (nextStepError) {
        console.error('Error finding next step:', nextStepError);
      } else if (nextStep) {
        console.log(`Found next step: ${nextStep.name} (${nextStep.step_type})`);
        
        // Handle the next step based on its type
        if (nextStep.step_type === 'decision') {
          // IMPORTANT: Don't set decision step as current_step_id
          // Process decision step rules immediately to find the actual next step
          console.log('Processing decision step immediately (not storing as current step)');
          // Pass the department that completed the task for rule matching
          await processDecisionStep(supabase, task.workflow_instance_id, nextStep, task.workflow_instance.document_data, action, task.assigned_department_id);
          nextStepName = nextStep.name;
        } else if (nextStep.step_type === 'department' && nextStep.department_id) {
          // Update workflow instance to the department step
          const { error: instanceError } = await supabase
            .from('workflow_instances')
            .update({
              current_step_id: nextStep.id,
              updated_at: new Date().toISOString()
            })
            .eq('id', task.workflow_instance_id);

          if (instanceError) {
            console.error('Error updating workflow instance:', instanceError);
          } else {
            nextStepName = nextStep.name;
            console.log(`Workflow moved to department step: ${nextStep.name}`);
            // Create department-level task
            await createDepartmentTask(supabase, task.workflow_instance_id, nextStep);
          }
        } else if (nextStep.step_type === 'end') {
          // Update to end step and mark workflow as completed
          await supabase
            .from('workflow_instances')
            .update({
              current_step_id: nextStep.id,
              status: 'completed',
              completed_at: new Date().toISOString()
            })
            .eq('id', task.workflow_instance_id);
          
          nextStepName = nextStep.name;
          console.log('Workflow marked as completed');
        }
      } else {
        // No next step found - try routing to fallback step first, then fallback department
        console.log('No next step found, checking fallback step routing');
        const fallbackStepRouted = await routeToFallbackStepById(
          supabase, 
          task.workflow_instance_id, 
          task.workflow_instance.workflow_id,
          `Document approved at "${task.step.name}" but no next step configured. Routed to fallback step for manual processing.`
        );
        
        if (fallbackStepRouted) {
          nextStepName = 'Routed to fallback step';
        } else {
          // If no fallback step, try fallback department
          console.log('No fallback step, checking fallback department routing');
          const fallbackDeptRouted = await routeToFallbackDepartment(
            supabase, 
            task.workflow_instance_id, 
            task.workflow_instance.workflow_id,
            `Document approved but no next step configured. Routed to fallback department for manual processing.`
          );
          
          if (fallbackDeptRouted) {
            nextStepName = 'Routed to fallback department';
          } else {
            nextStepName = 'No progression configured';
          }
        }
      }
    } else {
      console.log('Current step is not a department step, no progression needed');
    }

// Helper function to process decision steps
async function processDecisionStep(supabase: any, instanceId: string, decisionStep: any, documentData: any, lastAction?: string, lastDepartmentId?: string) {
  console.log(`Processing decision step: ${decisionStep.name}`);
  console.log(`Last action: ${lastAction}, Last department ID: ${lastDepartmentId}`);
  
  // Get the workflow instance to access workflow_id
  const { data: workflowInstance, error: instanceError } = await supabase
    .from('workflow_instances')
    .select('workflow_id')
    .eq('id', instanceId)
    .single();

  if (instanceError || !workflowInstance) {
    console.error('Error fetching workflow instance:', instanceError);
    return;
  }
  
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
    console.log('No rules found for decision step - routing to fallback department');
    await routeToFallbackDepartment(
      supabase, 
      instanceId, 
      workflowInstance.workflow_id,
      `No rules configured for decision step '${decisionStep.name}'. Routed to fallback department for manual processing.`
    );
    return;
  }

  console.log(`Found ${stepRules.length} rules for decision step ${decisionStep.name}`);
  
  let ruleMatched = false;
  
  // Evaluate each rule to find the next step
  for (const rule of stepRules) {
    let workflowConditionMet = false;
    let xmlConditionMet = true; // Default to true if no XML condition exists
    
    // First, evaluate workflow state conditions (compound_workflow_conditions)
    if (rule.rule_type === 'workflow_state') {
      console.log(`Evaluating workflow_state rule, lastAction: ${lastAction}, lastDepartmentId: ${lastDepartmentId}`);
      
      // Check if rule has compound_workflow_conditions (new format with OR/AND support)
      if (rule.compound_workflow_conditions && 
          rule.compound_workflow_conditions.conditions && 
          rule.compound_workflow_conditions.conditions.length > 0) {
        
        console.log(`Evaluating compound_workflow_conditions:`, JSON.stringify(rule.compound_workflow_conditions));
        
        // Evaluate compound workflow conditions with OR/AND logic
        const conditions = rule.compound_workflow_conditions.conditions;
        let result = false;
        
        for (let i = 0; i < conditions.length; i++) {
          const cond = conditions[i];
          let condResult = false;
          
          // Check if the action matches
          const actionMatches = 
            (cond.condition === 'approved' && lastAction === 'approve') ||
            (cond.condition === 'declined' && lastAction === 'decline');
          
          // Check if department matches
          const deptMatches = cond.department_id === lastDepartmentId;
          
          condResult = actionMatches && deptMatches;
          console.log(`  Condition ${i}: dept=${cond.department_id}, action=${cond.condition}, matches=${condResult} (actionMatches=${actionMatches}, deptMatches=${deptMatches})`);
          
          if (i === 0) {
            result = condResult;
          } else {
            // Use logic_operator from PREVIOUS condition to combine with current
            const prevLogicOp = conditions[i - 1].logic_operator || 'AND';
            if (prevLogicOp === 'OR') {
              result = result || condResult;
            } else {
              result = result && condResult;
            }
          }
          console.log(`  Running result after condition ${i}: ${result}`);
        }
        
        workflowConditionMet = result;
        console.log(`Compound workflow conditions result: ${workflowConditionMet}`);
        
      } else if (rule.workflow_condition) {
        // Legacy single workflow condition (backward compatibility)
        console.log(`Evaluating legacy workflow_condition: ${rule.workflow_condition}`);
        
        let actionMatches = false;
        if (rule.workflow_condition === 'approved' && lastAction === 'approve') {
          actionMatches = true;
        } else if (rule.workflow_condition === 'declined' && lastAction === 'decline') {
          actionMatches = true;
        }
        
        if (actionMatches) {
          // Check if this rule requires a specific department via target_department_id
          if (rule.target_department_id) {
            if (lastDepartmentId && lastDepartmentId === rule.target_department_id) {
              workflowConditionMet = true;
              console.log(`Legacy workflow condition met - action AND department match`);
            } else {
              console.log(`Legacy workflow condition - action matches but department doesn't match`);
            }
          } else {
            workflowConditionMet = true;
            console.log(`Legacy workflow condition met - no department filter`);
          }
        }
      } else {
        // No workflow condition specified, treat as met
        workflowConditionMet = true;
      }
      
      // Also check XML conditions if compound_conditions exist
      if (rule.compound_conditions && 
          rule.compound_conditions.conditions && 
          rule.compound_conditions.conditions.length > 0 &&
          documentData) {
        console.log(`Also checking XML compound_conditions for workflow_state rule`);
        xmlConditionMet = evaluateCompoundConditions(rule.compound_conditions, documentData);
        console.log(`XML compound conditions result: ${xmlConditionMet}`);
      }
      
    } else if (rule.rule_type === 'xml_field' && documentData) {
      // Pure XML field rule
      workflowConditionMet = true; // No workflow condition needed
      
      if (rule.compound_conditions && rule.compound_conditions.conditions && rule.compound_conditions.conditions.length > 0) {
        console.log(`Evaluating compound XML conditions`);
        xmlConditionMet = evaluateCompoundConditions(rule.compound_conditions, documentData);
        console.log(`Compound XML conditions result: ${xmlConditionMet}`);
      } else {
        // Legacy single condition evaluation
        let fieldValue = '';
        if (rule.condition_xpath && rule.condition_xpath.includes('@Name=')) {
          const nameMatch = rule.condition_xpath.match(/@Name="([^"]+)"/);
          if (nameMatch && documentData.fields) {
            const fieldName = nameMatch[1];
            const field = documentData.fields.find((f: any) => f.name === fieldName);
            fieldValue = field?.value || '';
          }
        }
        
        const operator = rule.condition_operator || '=';
        if (operator === '=' && fieldValue === rule.condition_value) {
          xmlConditionMet = true;
        } else if (rule.condition_xpath === '' && rule.condition_value === '') {
          // Empty condition means no XML check needed
          xmlConditionMet = true;
        } else {
          xmlConditionMet = false;
        }
        console.log(`Legacy XML condition: ${fieldValue} ${operator} ${rule.condition_value} = ${xmlConditionMet}`);
      }
    }
    
    // Rule matches if BOTH workflow AND XML conditions are met
    const conditionMet = workflowConditionMet && xmlConditionMet;
    console.log(`Rule ${rule.id}: workflowConditionMet=${workflowConditionMet}, xmlConditionMet=${xmlConditionMet}, final=${conditionMet}`);
    
    if (conditionMet && rule.target_step_id) {
      // Get the target step details
      const { data: targetStep, error: stepError } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('id', rule.target_step_id)
        .single();

      if (!stepError && targetStep) {
        console.log(`Moving workflow to step: ${targetStep.name} (${targetStep.step_type})`);
        ruleMatched = true;
        
        // Update workflow instance current step
        const { error: instanceUpdateError } = await supabase
          .from('workflow_instances')
          .update({
            current_step_id: targetStep.id,
            updated_at: new Date().toISOString()
          })
          .eq('id', instanceId);

        if (instanceUpdateError) {
          console.error('Error updating workflow instance:', instanceUpdateError);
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
          } else if (targetStep.step_type === 'decision') {
            // Recursively process another decision step, passing the same department info
            await processDecisionStep(supabase, instanceId, targetStep, documentData, lastAction, lastDepartmentId);
          }
        }
      }
      break; // Stop at first matching rule
    }
  }
  
  // If no rule matched, route to fallback step first, then fallback department
  if (!ruleMatched) {
    console.log('No matching rules found for decision step - routing to fallback step');
    const fallbackStepRouted = await routeToFallbackStepById(
      supabase, 
      instanceId, 
      workflowInstance.workflow_id,
      `No matching rules in decision step '${decisionStep.name}' for this document. Routed to fallback step for manual processing.`
    );
    
    if (!fallbackStepRouted) {
      console.log('No fallback step, routing to fallback department');
      await routeToFallbackDepartment(
        supabase, 
        instanceId, 
        workflowInstance.workflow_id,
        `No matching rules in decision step '${decisionStep.name}' for this document. Routed to fallback department for manual processing.`
      );
    }
  }
}

// Helper function to create department tasks
async function createDepartmentTask(supabase: any, instanceId: string, step: any) {
  console.log(`Creating department task for step: ${step.name}`);
  
  // Get company_id from workflow instance
  const { data: instance, error: instanceError } = await supabase
    .from('workflow_instances')
    .select('company_id')
    .eq('id', instanceId)
    .single();
  
  if (instanceError) {
    console.error('Error fetching workflow instance for company_id:', instanceError);
  }
  
  // Calculate SLA expiration
  const now = new Date();
  const slaDuration = step.sla_duration || 24;
  const slaUnit = step.sla_time_unit || 'hours';
  
  let expiresAt = new Date(now);
  if (slaUnit === 'hours') {
    expiresAt.setHours(expiresAt.getHours() + slaDuration);
  } else if (slaUnit === 'days') {
    expiresAt.setDate(expiresAt.getDate() + slaDuration);
  }

  // Create one task for the department (not per user)
  const newTask = {
    workflow_instance_id: instanceId,
    step_id: step.id,
    assigned_user_id: null, // Department-level task
    assigned_department_id: step.department_id,
    status: 'pending',
    expires_at: expiresAt.toISOString(),
    company_id: instance?.company_id || null
  };

  const { error: tasksError } = await supabase
    .from('workflow_tasks')
    .insert([newTask]);

  if (tasksError) {
    console.error('Error creating new task:', tasksError);
  } else {
    console.log(`Created 1 department-level task for department ${step.department_id}`);
  }
}

// Helper function to route to fallback step by workflow's fallback_step_id
async function routeToFallbackStepById(supabase: any, instanceId: string, workflowId: string, reason: string): Promise<boolean> {
  console.log('Checking for fallback step routing');
  
  // Get the workflow's fallback step
  const { data: workflow, error: workflowError } = await supabase
    .from('workflows')
    .select('fallback_step_id')
    .eq('id', workflowId)
    .single();

  if (workflowError || !workflow?.fallback_step_id) {
    console.log('No fallback step configured for this workflow');
    return false;
  }

  // Get the fallback step details
  const { data: fallbackStep, error: stepError } = await supabase
    .from('workflow_steps')
    .select('*')
    .eq('id', workflow.fallback_step_id)
    .single();

  if (stepError || !fallbackStep) {
    console.error('Error fetching fallback step:', stepError);
    return false;
  }

  // Get company_id from workflow instance
  const { data: instance, error: instanceError } = await supabase
    .from('workflow_instances')
    .select('company_id')
    .eq('id', instanceId)
    .single();

  if (instanceError) {
    console.error('Error fetching workflow instance:', instanceError);
    return false;
  }

  console.log(`Moving workflow to fallback step: ${fallbackStep.name} (${fallbackStep.id})`);
  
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
    return false;
  }

  // Create a task for the fallback step
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24); // Default 24 hours

  const { error: taskError } = await supabase
    .from('workflow_tasks')
    .insert([{
      workflow_instance_id: instanceId,
      step_id: fallbackStep.id,
      assigned_user_id: null,
      assigned_department_id: fallbackStep.department_id,
      status: 'pending',
      expires_at: expiresAt.toISOString(),
      comments: reason,
      company_id: instance?.company_id || null
    }]);

  if (taskError) {
    console.error('Error creating fallback task:', taskError);
    return false;
  }
  
  console.log('Successfully routed to fallback step and created task');
  return true;
}

// Helper function to route to fallback department when no progression is possible
async function routeToFallbackDepartment(supabase: any, instanceId: string, workflowId: string, reason: string) {
  console.log('Checking for fallback department routing');
  
  // Get the workflow instance to find current step and company_id
  const { data: instance, error: instanceError } = await supabase
    .from('workflow_instances')
    .select('current_step_id, company_id')
    .eq('id', instanceId)
    .single();

  if (instanceError) {
    console.error('Error fetching workflow instance:', instanceError);
    return false;
  }
  
  // Get the workflow's fallback department
  const { data: workflow, error: workflowError } = await supabase
    .from('workflows')
    .select('fallback_department_id')
    .eq('id', workflowId)
    .single();

  if (workflowError || !workflow?.fallback_department_id) {
    console.log('No fallback department configured for this workflow');
    return false;
  }

  console.log(`Moving workflow to fallback department: ${workflow.fallback_department_id}`);
  
  // Calculate expiration time
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24); // Default 24 hours for fallback

  // Create a task for the fallback department using current step (or a placeholder step)
  const { error: taskError } = await supabase
    .from('workflow_tasks')
    .insert([{
      workflow_instance_id: instanceId,
      step_id: instance.current_step_id, // Use current step since step_id cannot be null
      assigned_user_id: null,
      assigned_department_id: workflow.fallback_department_id,
      status: 'pending',
      expires_at: expiresAt.toISOString(),
      comments: reason,
      company_id: instance?.company_id || null
    }]);

  if (taskError) {
    console.error('Error creating fallback task:', taskError);
    return false;
  } else {
    console.log('Successfully created fallback task');
    return true;
  }
}

// Helper function to route to fallback step when department routing fails
async function routeToFallbackStep(supabase: any, instanceId: string, originalStep: any) {
  console.log('Routing to fallback step due to department routing failure');
  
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
  const { error: taskError } = await supabase
    .from('workflow_tasks')
    .insert([{
      workflow_instance_id: instanceId,
      step_id: fallbackStep.id,
      assigned_user_id: null,
      assigned_department_id: fallbackStep.department_id,
      status: 'pending',
      expires_at: '2099-12-31 23:59:59+00', // No expiration for fallback tasks
      comments: `Document was routed here because original target step "${originalStep.name}" had no users assigned.`,
      company_id: workflowInstance?.company_id || null
    }]);

  if (taskError) {
    console.error('Error creating fallback task:', taskError);
  } else {
    console.log('Successfully created fallback task');
  }
}

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Task completed successfully',
        nextStep: nextStepName
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in complete-task function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
