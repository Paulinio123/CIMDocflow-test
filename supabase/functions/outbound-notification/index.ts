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

    const { workflow_instance_id } = await req.json()

    if (!workflow_instance_id) {
      return new Response(
        JSON.stringify({ error: 'Missing workflow_instance_id' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Processing outbound notification for instance:', workflow_instance_id)

    // Get workflow instance with all related data
    const { data: instance, error: instanceError } = await supabase
      .from('workflow_instances')
      .select(`
        *,
        workflows (
          name,
          description
        )
      `)
      .eq('id', workflow_instance_id)
      .single()

    if (instanceError || !instance) {
      console.error('Workflow instance not found:', instanceError)
      return new Response(
        JSON.stringify({ error: 'Workflow instance not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get complete workflow history
    const { data: allTasks, error: tasksError } = await supabase
      .from('workflow_tasks')
      .select(`
        *,
        workflow_steps (
          name,
          step_type,
          departments (
            name
          )
        )
      `)
      .eq('workflow_instance_id', workflow_instance_id)
      .order('created_at')

    if (tasksError) {
      console.error('Error fetching workflow history:', tasksError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch workflow history' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get user profiles for the task history
    const userIds = [...new Set(allTasks?.map(task => task.assigned_user_id).filter(Boolean))]
    let userProfiles: any[] = []
    
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, email, first_name, last_name')
        .in('user_id', userIds)
      
      userProfiles = profiles || []
    }

    // Build comprehensive workflow history
    const workflowHistory = (allTasks || []).map(task => {
      const userProfile = userProfiles.find(p => p.user_id === task.assigned_user_id)
      const userName = userProfile 
        ? `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim() || userProfile.email
        : 'Unknown User'

      return {
        step_name: task.workflow_steps?.name,
        step_type: task.workflow_steps?.step_type,
        department_name: task.workflow_steps?.departments?.name,
        assigned_user: userName,
        assigned_user_email: userProfile?.email,
        status: task.status,
        action_taken: task.action_taken,
        comments: task.comments,
        assigned_at: task.assigned_at,
        completed_at: task.completed_at,
        expires_at: task.expires_at
      }
    })

    // Extract external integration data
    const documentData = instance.document_data as any
    const externalIntegration = documentData?._external_integration

    // Prepare the completion notification payload
    const notificationPayload = {
      workflow_instance_id: instance.id,
      external_reference: externalIntegration?.external_reference,
      workflow_name: instance.workflows?.name,
      status: instance.status,
      completed_at: instance.completed_at,
      document_data: {
        ...documentData,
        _external_integration: undefined // Remove integration data from public payload
      },
      workflow_history: workflowHistory,
      summary: {
        total_steps: workflowHistory.length,
        total_approvals: workflowHistory.filter(h => h.action_taken === 'approve').length,
        total_declines: workflowHistory.filter(h => h.action_taken === 'decline').length,
        total_advice_requests: workflowHistory.filter(h => h.action_taken === 'request_advice').length,
        departments_involved: [...new Set(workflowHistory.map(h => h.department_name).filter(Boolean))],
        users_involved: [...new Set(workflowHistory.map(h => h.assigned_user).filter(Boolean))]
      }
    }

    console.log('Prepared notification payload for:', externalIntegration?.external_reference)

    // Send callback notification if callback URL exists
    if (externalIntegration?.callback_url) {
      try {
        console.log('Sending callback to:', externalIntegration.callback_url)
        
        const callbackHeaders: Record<string, string> = {
          'Content-Type': 'application/json'
        }

        // Add API key authentication if provided
        if (externalIntegration.api_key) {
          callbackHeaders['Authorization'] = `Bearer ${externalIntegration.api_key}`
        }

        const callbackResponse = await fetch(externalIntegration.callback_url, {
          method: 'POST',
          headers: callbackHeaders,
          body: JSON.stringify(notificationPayload)
        })

        if (!callbackResponse.ok) {
          console.error('Callback failed:', callbackResponse.status, await callbackResponse.text())
          throw new Error(`Callback failed with status ${callbackResponse.status}`)
        }

        console.log('Callback sent successfully')
        
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Notification sent successfully',
            callback_status: callbackResponse.status,
            ...notificationPayload
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )

      } catch (callbackError) {
        console.error('Error sending callback:', callbackError)
        
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Failed to send callback notification',
            callback_error: callbackError instanceof Error ? callbackError.message : 'Unknown error',
            ...notificationPayload
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // No callback URL, just return the notification data
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Workflow completion data prepared (no callback URL configured)',
        ...notificationPayload
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in outbound-notification function:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})