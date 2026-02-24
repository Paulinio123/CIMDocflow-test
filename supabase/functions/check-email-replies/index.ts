import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmailCredentials {
  id: string;
  company_id: string;
  client_id: string;
  client_secret: string;
  tenant_id: string;
  sender_email: string;
  inbox_folder: string | null;
}

interface GraphMessage {
  id: string;
  subject: string;
  from: {
    emailAddress: {
      address: string;
      name: string;
    };
  };
  receivedDateTime: string;
  bodyPreview: string;
  body?: {
    contentType: string;
    content: string;
  };
  conversationId: string;
  isRead: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('📬 Starting email reply check');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get all companies with email credentials
    const { data: allCredentials, error: credError } = await supabaseAdmin
      .from('email_credentials')
      .select('*');

    if (credError) {
      console.error('Error fetching credentials:', credError);
      throw new Error('Failed to fetch email credentials');
    }

    if (!allCredentials || allCredentials.length === 0) {
      console.log('No email credentials configured');
      return new Response(
        JSON.stringify({ success: true, message: 'No credentials to check', processed: 0 }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let totalProcessed = 0;
    let totalRepliesFound = 0;

    // Process each company's inbox
    for (const credentials of allCredentials as EmailCredentials[]) {
      console.log(`📧 Checking inbox for company: ${credentials.company_id}`);

      try {
        // Get access token
        const tokenResponse = await fetch(
          `https://login.microsoftonline.com/${credentials.tenant_id}/oauth2/v2.0/token`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: credentials.client_id,
              scope: 'https://graph.microsoft.com/.default',
              client_secret: credentials.client_secret,
              grant_type: 'client_credentials',
            }),
          }
        );

        if (!tokenResponse.ok) {
          console.error(`Token failed for company ${credentials.company_id}`);
          continue;
        }

        const tokenData = await tokenResponse.json();
        const accessToken = tokenData.access_token;

        // Get sent emails for this company (from last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const { data: sentEmails, error: sentError } = await supabaseAdmin
          .from('sent_emails')
          .select('*')
          .eq('company_id', credentials.company_id)
          .gte('sent_at', thirtyDaysAgo.toISOString());

        if (sentError || !sentEmails || sentEmails.length === 0) {
          console.log(`No recent sent emails for company ${credentials.company_id}`);
          continue;
        }

        console.log(`Found ${sentEmails.length} sent emails to check for replies`);

        // Create a map of subjects to sent emails (normalize subjects for matching)
        const subjectMap = new Map<string, typeof sentEmails[0]>();
        for (const email of sentEmails) {
          const normalizedSubject = normalizeSubject(email.subject);
          subjectMap.set(normalizedSubject, email);
        }

        // Fetch messages from configured folder (default to inbox)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        // Use folder ID directly - if it looks like a GUID/ID use it, otherwise use well-known folder name
        const folderId = credentials.inbox_folder || 'Inbox';
        console.log(`Checking folder ID: ${folderId}`);

        const inboxResponse = await fetch(
          `https://graph.microsoft.com/v1.0/users/${credentials.sender_email}/mailFolders/${folderId}/messages?` +
          `$filter=receivedDateTime ge ${sevenDaysAgo.toISOString()}&` +
          `$select=id,subject,from,receivedDateTime,bodyPreview,body,conversationId,isRead&` +
          `$top=100&$orderby=receivedDateTime desc`,
          {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          }
        );

        if (!inboxResponse.ok) {
          console.error(`Failed to fetch inbox for company ${credentials.company_id}:`, await inboxResponse.text());
          continue;
        }

        const inboxData = await inboxResponse.json();
        const messages: GraphMessage[] = inboxData.value || [];

        console.log(`Found ${messages.length} inbox messages to check`);

        // Check each message for subject match
        for (const message of messages) {
          const normalizedInboxSubject = normalizeSubject(message.subject);
          
          // Check if this is a reply to one of our sent emails
          const matchedSentEmail = subjectMap.get(normalizedInboxSubject);

          if (matchedSentEmail) {
            console.log(`📨 Found reply match: "${message.subject}" from ${message.from.emailAddress.address}`);

            // Check if we already logged this reply (by checking metadata for message id)
            const { data: existingActivity } = await supabaseAdmin
              .from('document_activities')
              .select('id')
              .eq('company_id', credentials.company_id)
              .eq('activity_type', 'email_reply')
              .contains('metadata', { graph_message_id: message.id })
              .maybeSingle();

            if (existingActivity) {
              console.log(`Reply already logged: ${message.id}`);
              continue;
            }

            // Log the reply as a document activity
            const { error: insertError } = await supabaseAdmin
              .from('document_activities')
              .insert({
                company_id: credentials.company_id,
                workflow_instance_id: matchedSentEmail.workflow_instance_id,
                task_id: matchedSentEmail.task_id,
                activity_type: 'email_reply',
                title: 'Email reactie ontvangen',
                description: `Reactie van ${message.from.emailAddress.name || message.from.emailAddress.address}: ${message.bodyPreview?.substring(0, 100) || '(geen preview)'}..`,
                metadata: {
                  graph_message_id: message.id,
                  from_email: message.from.emailAddress.address,
                  from_name: message.from.emailAddress.name,
                  subject: message.subject,
                  received_at: message.receivedDateTime,
                  reply_preview: message.bodyPreview,
                  reply_body: message.body?.content || message.bodyPreview,
                  reply_body_type: message.body?.contentType || 'text',
                  original_sent_email_id: matchedSentEmail.id,
                },
              });

            if (insertError) {
              console.error('Error inserting activity:', insertError);
            } else {
              totalRepliesFound++;
              console.log(`✅ Reply logged for document`);
            }
          }
        }

        totalProcessed++;
      } catch (companyError) {
        console.error(`Error processing company ${credentials.company_id}:`, companyError);
      }
    }

    console.log(`✅ Finished checking. Processed ${totalProcessed} companies, found ${totalRepliesFound} new replies`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${totalProcessed} companies, found ${totalRepliesFound} new replies`,
        processed: totalProcessed,
        repliesFound: totalRepliesFound,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('❌ Error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to check email replies',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

// Normalize subject for matching (removes RE:, FW:, etc.)
function normalizeSubject(subject: string): string {
  if (!subject) return '';
  return subject
    .replace(/^(RE:|FW:|AW:|Antw:|Doorst:)\s*/gi, '')
    .replace(/^(RE:|FW:|AW:|Antw:|Doorst:)\s*/gi, '') // Handle multiple prefixes
    .trim()
    .toLowerCase();
}