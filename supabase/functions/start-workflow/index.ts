import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { evaluateCompoundConditions } from '../_shared/evaluateCompoundConditions.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface StartWorkflowRequest {
  workflowId: string
  documentData: any
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { 
      status: 405, 
      headers: corsHeaders 
    })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Get user from auth header
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, message: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { workflowId, documentData }: StartWorkflowRequest = await req.json()

    // Get user's company_id from their profile (required for RLS)
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('user_id', user.id)
      .single()

    if (profileError || !profile?.company_id) {
      console.error('Failed to get user company:', profileError)
      return new Response(
        JSON.stringify({ success: false, message: 'User not associated with a company' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const companyId = profile.company_id
    console.log(`Starting workflow ${workflowId} for user ${user.id} in company ${companyId}`)

    // Heuristic: merge with a recent instance of the same document (XML + PDF)
    const normalize = (s: string) => (s || '')
      .toLowerCase()
      .replace(/\.(xml|pdf)$/g, '')        // drop extension
      .replace(/[^a-z0-9]/g, '')            // keep only a-z0-9
      .replace(/pdf$/g, '')                 // drop trailing 'pdf' tokens
      .trim()

    const incomingName = documentData?.fileName || documentData?.files?.[0]?.name || ''
    const incomingKey = normalize(incomingName)

    // Look for recent instances (last 15 minutes) from same user and workflow
    const { data: recentInstances } = await supabase
      .from('workflow_instances')
      .select('id, created_at, document_data')
      .eq('workflow_id', workflowId)
      .eq('started_by', user.id)
      .gte('created_at', new Date(Date.now() - 15 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })

    const matching = recentInstances?.find((r: any) => {
      const existingName = r?.document_data?.fileName || r?.document_data?.files?.[0]?.name || ''
      const existingKey = normalize(existingName)
      return existingKey && incomingKey && existingKey === incomingKey
    })

    if (matching) {
      console.log(`Merging upload into existing instance ${matching.id} (key=${incomingKey})`)
      const existingDoc = matching.document_data || {}
      const existingFiles = Array.isArray(existingDoc.files) ? existingDoc.files : []
      const incomingFiles = Array.isArray(documentData?.files) ? documentData.files : []

      const names = new Set(existingFiles.map((f: any) => f?.name))
      const mergedFiles = [...existingFiles]
      for (const f of incomingFiles) {
        if (f?.name && !names.has(f.name)) mergedFiles.push(f)
      }

      const updatedDoc: any = { ...existingDoc, files: mergedFiles, updated_at: new Date().toISOString() }

      // Prefer PDF as primary for viewing
      const pdf = mergedFiles.find((f: any) => (f?.type === 'application/pdf') || /\.pdf$/i.test(f?.name || ''))
      const primary = pdf || mergedFiles[0]
      if (primary) {
        updatedDoc.fileUrl = primary.url || existingDoc.fileUrl
        updatedDoc.fileType = primary.type || existingDoc.fileType
        updatedDoc.fileName = existingDoc.fileName || incomingName
      }

      const { error: mergeErr } = await supabase
        .from('workflow_instances')
        .update({ document_data: updatedDoc })
        .eq('id', matching.id)

      if (mergeErr) {
        console.error('Error merging files into existing instance:', mergeErr)
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Merged with existing instance',
          merged: true,
          workflowInstanceId: matching.id
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create workflow instance
    const { data: instance, error: instanceError } = await supabase
      .from('workflow_instances')
      .insert({
        workflow_id: workflowId,
        document_data: documentData,
        started_by: user.id,
        company_id: companyId,
        status: 'active'
      })
      .select()
      .single()

    if (instanceError) {
      console.error('Error creating workflow instance:', instanceError)
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: 'Failed to create workflow instance',
          error: instanceError.message 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Created workflow instance ${instance.id}`)

    // Get workflow start step
    const { data: startStep } = await supabase
      .from('workflow_steps')
      .select('*')
      .eq('workflow_id', workflowId)
      .eq('is_start_step', true)
      .single()

    if (startStep) {
      if (startStep.step_type === 'department' && startStep.department_id) {
        // Handle department steps - create tasks for department users
        await handleDepartmentStep(supabase, instance.id, startStep, companyId)
      } else if (startStep.step_type === 'decision') {
        // Handle decision steps - evaluate rules to determine next step
        await handleDecisionStep(supabase, instance.id, startStep, documentData, companyId)
      }
    } else {
      // No explicit start step configured -> route to fallback department if configured
      console.warn(`No start step found for workflow ${workflowId}. Routing to fallback if configured.`)

      // Fetch workflow fallback configuration
      const { data: workflow } = await supabase
        .from('workflows')
        .select('fallback_step_id')
        .eq('id', workflowId)
        .single()

      if (workflow?.fallback_step_id) {
        // Get the fallback step directly
        const { data: fallbackStep } = await supabase
          .from('workflow_steps')
          .select('*')
          .eq('id', workflow.fallback_step_id)
          .single()

        if (fallbackStep) {
          console.log(`Routing to fallback step: ${fallbackStep.step_name}`)
          
          // Update current step
          await supabase
            .from('workflow_instances')
            .update({ current_step_id: fallbackStep.id })
            .eq('id', instance.id)

          // Calculate SLA
          const expiresAt = new Date()
          const duration = fallbackStep.sla_duration || 24
          const timeUnit = fallbackStep.sla_time_unit || 'hours'
          if (timeUnit === 'minutes') expiresAt.setMinutes(expiresAt.getMinutes() + duration)
          else if (timeUnit === 'hours') expiresAt.setHours(expiresAt.getHours() + duration)
          else if (timeUnit === 'days') expiresAt.setDate(expiresAt.getDate() + duration)

          // Create task for fallback department
          const task = {
            workflow_instance_id: instance.id,
            step_id: fallbackStep.id,
            assigned_user_id: null,
            assigned_department_id: fallbackStep.department_id,
            company_id: companyId,
            expires_at: expiresAt.toISOString(),
            status: 'pending',
            comments: `No start step configured. Routed to fallback step '${fallbackStep.step_name}'.`
          }
          await supabase.from('workflow_tasks').insert([task])
          console.log(`Created fallback task for step ${fallbackStep.step_name}`)
        } else {
          console.warn(`Fallback step ${workflow.fallback_step_id} configured but step not found in workflow`)
        }
      } else {
        console.warn(`No fallback configured and no start step for workflow ${workflowId}`)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Workflow started successfully',
        workflowInstanceId: instance.id
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Start workflow error:', error)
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

async function handleDepartmentStep(supabase: any, instanceId: string, step: any, companyId: string) {
  // Calculate expiration time
  const expiresAt = new Date()
  const duration = step.sla_duration || 24
  const timeUnit = step.sla_time_unit || 'hours'
  
  if (timeUnit === 'hours') {
    expiresAt.setHours(expiresAt.getHours() + duration)
  } else if (timeUnit === 'days') {
    expiresAt.setDate(expiresAt.getDate() + duration)
  }

  // Create one task for the department (even if it has no users yet)
  // This ensures workflow doesn't get stuck and users who join later can see it
  const task = {
    workflow_instance_id: instanceId,
    step_id: step.id,
    assigned_user_id: null, // Department-level task
    assigned_department_id: step.department_id,
    company_id: companyId,
    expires_at: expiresAt.toISOString(),
    status: 'pending'
  }

  await supabase.from('workflow_tasks').insert([task])
  
  // Update workflow instance current step
  await supabase
    .from('workflow_instances')
    .update({ current_step_id: step.id })
    .eq('id', instanceId)
  
  console.log(`Created 1 task for department ${step.department_id} in step ${step.id}`)
}

async function handleDecisionStep(supabase: any, instanceId: string, step: any, documentData: any, companyId: string) {
  console.log(`Handling decision step ${step.id} for instance ${instanceId}`)
  
  // Get rules for this decision step
  const { data: rules } = await supabase
    .from('step_rules')
    .select('*')
    .eq('step_id', step.id)
    .order('rule_order')
  
  let targetStepId = null
  
  if (rules && rules.length > 0) {
    // Evaluate rules based on document data
    for (const rule of rules) {
      let conditionMet = false
      
      if (rule.rule_type === 'xml_field' && documentData.fields) {
        // Check if compound conditions exist
        if (rule.compound_conditions && rule.compound_conditions.conditions && rule.compound_conditions.conditions.length > 0) {
          // Use new compound conditions evaluation
          console.log(`Evaluating compound conditions for rule ${rule.id}`)
          conditionMet = evaluateCompoundConditions(rule.compound_conditions, documentData)
          console.log(`Compound conditions result: ${conditionMet}`)
        } else {
          // Legacy single condition evaluation for backward compatibility
          const field = documentData.fields.find((f: any) => f.name === rule.condition_xpath.split('"')[1])
          const fieldValue = field?.value
          
          console.log(`Evaluating rule: ${rule.condition_xpath} = ${rule.condition_value}, actual value: ${fieldValue}`)
          
          if (fieldValue && rule.condition_operator === '=' && fieldValue === rule.condition_value) {
            conditionMet = true
          }
        }
        
        if (conditionMet) {
          targetStepId = rule.target_step_id
          console.log(`Rule matched! Target step: ${targetStepId}`)
          break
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
    
    if (targetStep && targetStep.step_type === 'department' && targetStep.department_id) {
      // Handle the target department step
      await handleDepartmentStep(supabase, instanceId, targetStep, companyId)
    } else if (targetStep && targetStep.step_type === 'decision') {
      // Target is another decision step - evaluate it recursively
      console.log(`Target step is a decision step, evaluating it: ${targetStep.name}`)
      await handleDecisionStep(supabase, instanceId, targetStep, documentData, companyId)
    } else if (targetStep && targetStep.step_type === 'end') {
      // End step reached - mark workflow as completed
      console.log(`✅ End step reached, marking workflow instance ${instanceId} as completed`)
      await supabase
        .from('workflow_instances')
        .update({ 
          current_step_id: targetStepId,
          status: 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('id', instanceId)
    } else {
      // Just update current step
      await supabase
        .from('workflow_instances')
        .update({ current_step_id: targetStepId })
        .eq('id', instanceId)
    }
  } else {
    // No matching rule found - route to fallback department
    console.log(`No matching rules found for workflow instance ${instanceId}, routing to fallback`)

    // Fetch workflow fallback configuration
    const { data: workflow } = await supabase
      .from('workflows')
      .select('fallback_step_id')
      .eq('id', step.workflow_id)
      .single()

    if (workflow?.fallback_step_id) {
      console.log(`Routing to fallback step: ${workflow.fallback_step_id}`)

      // Get the fallback step directly
      const { data: fallbackStep } = await supabase
        .from('workflow_steps')
        .select('*')
        .eq('id', workflow.fallback_step_id)
        .single()

      if (fallbackStep) {
        console.log(`Found fallback step: ${fallbackStep.step_name}`)

        // Update workflow instance to fallback step
        await supabase
          .from('workflow_instances')
          .update({ current_step_id: fallbackStep.id })
          .eq('id', instanceId)

        // Calculate expiration using fallback step SLA
        const expiresAt = new Date()
        const duration = fallbackStep.sla_duration || 24
        const timeUnit = fallbackStep.sla_time_unit || 'hours'
        if (timeUnit === 'minutes') expiresAt.setMinutes(expiresAt.getMinutes() + duration)
        else if (timeUnit === 'hours') expiresAt.setHours(expiresAt.getHours() + duration)
        else if (timeUnit === 'days') expiresAt.setDate(expiresAt.getDate() + duration)

        // Create fallback task
        const fallbackTask = {
          workflow_instance_id: instanceId,
          step_id: fallbackStep.id,
          assigned_department_id: fallbackStep.department_id,
          assigned_user_id: null,
          company_id: companyId,
          expires_at: expiresAt.toISOString(),
          status: 'pending',
          comments: `No matching rules in decision step '${step.name}'. Routed to fallback step '${fallbackStep.step_name}'.`
        }

        const { error: taskError } = await supabase
          .from('workflow_tasks')
          .insert([fallbackTask])
        
        if (taskError) {
          console.error(`❌ ERROR creating fallback task:`, taskError)
        } else {
          console.log(`✅ Fallback task created for step ${fallbackStep.step_name}`)
        }
      } else {
        console.warn(`⚠️ Fallback step ${workflow.fallback_step_id} configured but step not found`)
      }
    } else {
      // No fallback configured - set current step to decision for visibility
      console.warn(`No fallback configured for workflow instance ${instanceId}`)
      await supabase
        .from('workflow_instances')
        .update({ 
          current_step_id: step.id,
          status: 'active' 
        })
        .eq('id', instanceId)
    }
  }
}