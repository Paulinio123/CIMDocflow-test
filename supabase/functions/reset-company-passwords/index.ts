import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ResetPasswordsRequest {
  company_id: string;
  new_password: string;
  exclude_emails?: string[];
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create Supabase client with service role (admin privileges)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const body: ResetPasswordsRequest = await req.json();
    const { company_id, new_password, exclude_emails = [] } = body;

    if (!company_id || !new_password) {
      return new Response(
        JSON.stringify({ error: 'company_id and new_password are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Resetting passwords for company:', company_id);
    console.log('Excluding emails:', exclude_emails);

    // Get all users in the company
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select('user_id, email, first_name, last_name')
      .eq('company_id', company_id);

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      throw profilesError;
    }

    if (!profiles || profiles.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No users found in this company' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${profiles.length} users in company`);

    const results: { email: string; success: boolean; error?: string; skipped?: boolean }[] = [];

    for (const profile of profiles) {
      // Check if this email should be excluded
      const emailLower = profile.email.toLowerCase();
      const isExcluded = exclude_emails.some(e => e.toLowerCase() === emailLower);

      if (isExcluded) {
        console.log(`Skipping excluded user: ${profile.email}`);
        results.push({ email: profile.email, success: true, skipped: true });
        continue;
      }

      try {
        console.log(`Resetting password for: ${profile.email}`);
        
        const { error: resetError } = await supabaseAdmin.auth.admin.updateUserById(
          profile.user_id,
          { password: new_password }
        );

        if (resetError) {
          console.error(`Error resetting password for ${profile.email}:`, resetError);
          results.push({ email: profile.email, success: false, error: resetError.message });
        } else {
          console.log(`Password reset successful for: ${profile.email}`);
          results.push({ email: profile.email, success: true });
        }
      } catch (err: any) {
        console.error(`Exception resetting password for ${profile.email}:`, err);
        results.push({ email: profile.email, success: false, error: err.message });
      }
    }

    const successCount = results.filter(r => r.success && !r.skipped).length;
    const skippedCount = results.filter(r => r.skipped).length;
    const failedCount = results.filter(r => !r.success).length;

    console.log(`Password reset complete: ${successCount} success, ${skippedCount} skipped, ${failedCount} failed`);

    return new Response(
      JSON.stringify({
        message: `Reset ${successCount} passwords, skipped ${skippedCount}, failed ${failedCount}`,
        results,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in reset-company-passwords function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
