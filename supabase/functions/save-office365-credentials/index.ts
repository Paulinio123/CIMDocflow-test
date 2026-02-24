import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SaveCredentialsRequest {
  clientId: string;
  tenantId: string;
  clientSecret: string;
  senderEmail: string;
  inboxFolder?: string;
  companyId: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Extract user id from JWT to avoid auth.getUser() flakiness
    const token = authHeader.replace('Bearer', '').trim();
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Unauthorized: Invalid token');
    }
    const payloadJson = new TextDecoder().decode(Uint8Array.from(atob(parts[1]), c => c.charCodeAt(0)));
    const payload = JSON.parse(payloadJson);
    const userId = payload.sub as string | undefined;
    const userEmail = payload.email as string | undefined;
    if (!userId) {
      throw new Error('Unauthorized: Invalid token payload');
    }

    // Use service role client for secure admin check and upsert
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Ensure caller is admin or company admin
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError) {
      console.error('Role check error:', roleError);
      throw new Error('Error checking admin role');
    }

    const { clientId, tenantId, clientSecret, senderEmail, inboxFolder, companyId }: SaveCredentialsRequest = await req.json();

    if (!companyId) {
      throw new Error('Company ID is required');
    }

    // If not super admin, check if user is company admin
    if (!roleRow) {
      const { data: companyAdminRow, error: companyAdminError } = await supabaseAdmin
        .from('company_admins')
        .select('id')
        .eq('user_id', userId)
        .eq('company_id', companyId)
        .maybeSingle();

      if (companyAdminError) {
        console.error('Company admin check error:', companyAdminError);
        throw new Error('Error checking company admin role');
      }

      if (!companyAdminRow) {
        throw new Error('Unauthorized: Admin access required');
      }
    }

    console.log('💾 Saving Office365 credentials for company:', companyId, 'by user:', userEmail || userId);

    // Check if credentials already exist for this company
    const { data: existingCreds, error: checkError } = await supabaseAdmin
      .from('email_credentials')
      .select('id')
      .eq('company_id', companyId)
      .maybeSingle();

    if (checkError) {
      console.error('Error checking existing credentials:', checkError);
      throw new Error('Failed to check existing credentials');
    }

    if (existingCreds) {
      // Update existing credentials
      const { error: updateError } = await supabaseAdmin
        .from('email_credentials')
        .update({
          client_id: clientId,
          tenant_id: tenantId,
          client_secret: clientSecret,
          sender_email: senderEmail,
          inbox_folder: inboxFolder || 'Inbox',
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingCreds.id)
        .eq('company_id', companyId);

      if (updateError) {
        console.error('Error updating credentials:', updateError);
        throw new Error('Failed to update credentials');
      }
    } else {
      // Insert new credentials
      const { error: insertError } = await supabaseAdmin
        .from('email_credentials')
        .insert({
          client_id: clientId,
          tenant_id: tenantId,
          client_secret: clientSecret,
          sender_email: senderEmail,
          inbox_folder: inboxFolder || 'Inbox',
          company_id: companyId,
        });

      if (insertError) {
        console.error('Error inserting credentials:', insertError);
        throw new Error('Failed to save credentials');
      }
    }

    console.log('✅ Credentials saved successfully for company:', companyId);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Credentials saved successfully' 
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('❌ Error saving credentials:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        success: false 
      }),
      {
        status: error.message.includes('Unauthorized') ? 403 : 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
