import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EmailFolder {
  id: string;
  displayName: string;
  parentFolderId: string | null;
  childFolderCount: number;
  totalItemCount: number;
  unreadItemCount: number;
}

interface GraphFolderResponse {
  value: Array<{
    id: string;
    displayName: string;
    parentFolderId: string | null;
    childFolderCount: number;
    totalItemCount: number;
    unreadItemCount: number;
  }>;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { companyId } = await req.json();

    if (!companyId) {
      throw new Error("Company ID is required");
    }

    console.log("Fetching email folders for company:", companyId);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get email credentials for the company
    const { data: credentials, error: credError } = await supabase
      .from("email_credentials")
      .select("*")
      .eq("company_id", companyId)
      .maybeSingle();

    if (credError) {
      console.error("Error fetching credentials:", credError);
      throw new Error("Failed to fetch email credentials");
    }

    if (!credentials) {
      throw new Error("No email credentials found for this company. Please configure Office365 credentials first.");
    }

    const { client_id, client_secret, tenant_id, sender_email } = credentials;

    // Get access token from Microsoft Graph
    console.log("Getting access token for tenant:", tenant_id);
    const tokenUrl = `https://login.microsoftonline.com/${tenant_id}/oauth2/v2.0/token`;
    const tokenParams = new URLSearchParams({
      client_id,
      client_secret,
      scope: "https://graph.microsoft.com/.default",
      grant_type: "client_credentials",
    });

    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenParams.toString(),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Token error:", errorText);
      throw new Error("Failed to authenticate with Microsoft Graph. Check your credentials.");
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Fetch mail folders from Microsoft Graph
    console.log("Fetching mail folders for:", sender_email);
    const foldersUrl = `https://graph.microsoft.com/v1.0/users/${sender_email}/mailFolders?$top=100`;
    
    const foldersResponse = await fetch(foldersUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!foldersResponse.ok) {
      const errorText = await foldersResponse.text();
      console.error("Folders error:", errorText);
      throw new Error("Failed to fetch mail folders. Ensure Mail.Read permission is granted in Azure.");
    }

    const foldersData: GraphFolderResponse = await foldersResponse.json();
    
    const folders: EmailFolder[] = foldersData.value.map((folder) => ({
      id: folder.id,
      displayName: folder.displayName,
      parentFolderId: folder.parentFolderId,
      childFolderCount: folder.childFolderCount,
      totalItemCount: folder.totalItemCount,
      unreadItemCount: folder.unreadItemCount,
    }));

    console.log(`Found ${folders.length} folders`);

    return new Response(
      JSON.stringify({ success: true, folders }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in get-email-folders function:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});
