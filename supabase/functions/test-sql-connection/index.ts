import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { server, database_name, username, password } = await req.json()

    // Validate all required fields are present
    if (!server || !database_name || !username || !password) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Missing required connection parameters'
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400
        }
      )
    }

    console.log(`Testing SQL Server connection to: ${server}/${database_name}`);

    // Attempt to reach the external API endpoint
    // Use host.docker.internal for local development (edge functions run in Docker)
    const apiUrl = `http://host.docker.internal:8080/api/test-connection`;
    
    try {
      const testResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          server: server,
          database: database_name,
          username: username,
          password: password
        }),
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      if (testResponse.ok) {
        const result = await testResponse.json();
        console.log('Connection test successful:', result);
        
        return new Response(
          JSON.stringify({
            success: true,
            message: 'Successfully connected to SQL Server',
            details: result
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        );
      } else {
        const error = await testResponse.text();
        console.error('Connection test failed:', error);
        
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Failed to connect to SQL Server',
            error: error
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        );
      }
    } catch (fetchError: any) {
      // If the API endpoint doesn't exist or is unreachable
      console.error('API endpoint unreachable:', fetchError.message);
      
      // Return a message indicating the API middleware is needed
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Cannot reach SQL Server API endpoint. Make sure the DocumentWorkflowAPI middleware is running on the server.',
          error: fetchError.message,
          hint: `Expected API at: ${apiUrl}`
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      );
    }

  } catch (error: any) {
    console.error('Error testing SQL connection:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Error testing connection',
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    );
  }
})
