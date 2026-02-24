import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InviteRequest {
  email: string;
  companyId: string;
  companyName: string;
  inviterName: string;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      console.error("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the user
    const supabaseClient = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      console.error("User verification failed:", userError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { email, companyId, companyName, inviterName }: InviteRequest = await req.json();
    console.log(`Processing invitation for ${email} to company ${companyName}`);

    // Check if user already exists
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .eq("company_id", companyId)
      .single();

    if (existingProfile) {
      console.log("User already exists in this company");
      return new Response(
        JSON.stringify({ error: "Deze gebruiker is al lid van dit bedrijf" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check for existing pending invitation
    const { data: existingInvite } = await supabase
      .from("user_invitations")
      .select("id")
      .eq("email", email)
      .eq("company_id", companyId)
      .eq("status", "pending")
      .single();

    if (existingInvite) {
      console.log("Pending invitation already exists");
      return new Response(
        JSON.stringify({ error: "Er staat al een uitnodiging open voor dit emailadres" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create invitation
    const { data: invitation, error: inviteError } = await supabase
      .from("user_invitations")
      .insert({
        email,
        company_id: companyId,
        invited_by: user.id,
      })
      .select()
      .single();

    if (inviteError) {
      console.error("Failed to create invitation:", inviteError);
      return new Response(
        JSON.stringify({ error: "Kon uitnodiging niet aanmaken" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Invitation created with token:", invitation.token);

    // Build invitation URL
    const appUrl = req.headers.get("origin") || "https://lovable.dev";
    const inviteUrl = `${appUrl}/accept-invite?token=${invitation.token}`;

    // Send email
    const { error: emailError } = await resend.emails.send({
      from: "Uitnodiging <onboarding@resend.dev>",
      to: [email],
      subject: `Uitnodiging voor ${companyName}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #1a1a1a; margin: 0; }
            .content { background: #f9fafb; border-radius: 8px; padding: 30px; margin-bottom: 30px; }
            .button { display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500; }
            .button:hover { background: #1d4ed8; }
            .footer { text-align: center; color: #6b7280; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Je bent uitgenodigd!</h1>
            </div>
            <div class="content">
              <p>Hallo,</p>
              <p><strong>${inviterName}</strong> heeft je uitgenodigd om deel te nemen aan <strong>${companyName}</strong>.</p>
              <p>Klik op onderstaande knop om de uitnodiging te accepteren en je account aan te maken:</p>
              <p style="text-align: center; margin: 30px 0;">
                <a href="${inviteUrl}" class="button">Uitnodiging accepteren</a>
              </p>
              <p style="color: #6b7280; font-size: 14px;">Deze uitnodiging is 7 dagen geldig.</p>
            </div>
            <div class="footer">
              <p>Als je deze uitnodiging niet verwachtte, kun je deze email negeren.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (emailError) {
      console.error("Failed to send email:", emailError);
      // Still return success since invitation was created
      return new Response(
        JSON.stringify({ 
          success: true, 
          warning: "Uitnodiging aangemaakt maar email kon niet verstuurd worden",
          inviteUrl 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Invitation email sent successfully");
    return new Response(
      JSON.stringify({ success: true, message: "Uitnodiging verstuurd" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error in send-invitation function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
