import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface UserToCreate {
  email: string;
  firstName: string;
  lastName: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Allow POST without auth for bulk user creation (uses service role internally)
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { users, companyId, defaultPassword } = await req.json();

    if (!users || !Array.isArray(users) || !companyId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: users array and companyId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results: { email: string; success: boolean; error?: string }[] = [];

    for (const user of users as UserToCreate[]) {
      try {
        // Create user in auth.users with a default password
        const password = defaultPassword || "Welkom123!";
        
        const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
          email: user.email,
          password: password,
          email_confirm: true, // Auto-confirm email
          user_metadata: {
            first_name: user.firstName,
            last_name: user.lastName,
          },
        });

        if (authError) {
          results.push({ email: user.email, success: false, error: authError.message });
          continue;
        }

        // Update the profile with company_id (profile is auto-created by trigger)
        if (authData.user) {
          const { error: profileError } = await supabaseAdmin
            .from("profiles")
            .update({
              company_id: companyId,
              first_name: user.firstName,
              last_name: user.lastName,
            })
            .eq("user_id", authData.user.id);

          if (profileError) {
            console.error(`Error updating profile for ${user.email}:`, profileError);
          }
        }

        results.push({ email: user.email, success: true });
      } catch (err: any) {
        results.push({ email: user.email, success: false, error: err.message });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failedCount = results.filter(r => !r.success).length;

    return new Response(
      JSON.stringify({
        message: `Created ${successCount} users, ${failedCount} failed`,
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
