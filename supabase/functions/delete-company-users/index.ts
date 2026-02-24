import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { companyId, excludeEmails = [] } = await req.json();

    if (!companyId) {
      return new Response(
        JSON.stringify({ error: "Missing required field: companyId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get all profiles for this company
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from("profiles")
      .select("user_id, email")
      .eq("company_id", companyId);

    if (profilesError) {
      throw profilesError;
    }

    const results: { email: string; success: boolean; error?: string }[] = [];

    for (const profile of profiles || []) {
      // Skip excluded emails
      if (excludeEmails.includes(profile.email.toLowerCase())) {
        console.log(`Skipping excluded email: ${profile.email}`);
        continue;
      }

      try {
        // Delete user from auth.users (this will cascade to profiles)
        const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
          profile.user_id
        );

        if (deleteError) {
          results.push({ email: profile.email, success: false, error: deleteError.message });
        } else {
          results.push({ email: profile.email, success: true });
        }
      } catch (err: any) {
        results.push({ email: profile.email, success: false, error: err.message });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failedCount = results.filter(r => !r.success).length;

    return new Response(
      JSON.stringify({
        message: `Deleted ${successCount} users, ${failedCount} failed`,
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
