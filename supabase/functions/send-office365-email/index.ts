import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";
import { encode as encodeBase64 } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendEmailRequest {
  to: string;
  subject: string;
  body: string;
  taskId?: string;
  documentUrl?: string;
  companyId?: string;
  workflowInstanceId?: string;
  userId?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('📧 Starting email send process');

    const { to, subject, body, documentUrl, companyId, taskId, workflowInstanceId, userId }: SendEmailRequest = await req.json();

    if (!to || !subject || !body) {
      throw new Error('Missing required fields: to, subject, or body');
    }

    console.log('📧 Sending email to:', to);

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Build query for email credentials
    let query = supabaseAdmin.from('email_credentials').select('*');
    
    // If companyId is provided, filter by it
    if (companyId) {
      console.log('🏢 Fetching credentials for company:', companyId);
      query = query.eq('company_id', companyId);
    }
    
    const { data: credentials, error: credError } = await query.maybeSingle();

    if (credError) {
      console.error('Error fetching credentials:', credError);
      throw new Error('Failed to fetch email credentials');
    }

    if (!credentials) {
      throw new Error('Office365 credentials not configured for this company');
    }

    console.log('✅ Credentials fetched for company:', credentials.company_id);

    const tokenResponse = await fetch(
      `https://login.microsoftonline.com/${credentials.tenant_id}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: credentials.client_id,
          scope: 'https://graph.microsoft.com/.default',
          client_secret: credentials.client_secret,
          grant_type: 'client_credentials',
        }),
      }
    );

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Token failed:', errorText);
      throw new Error(`Failed to acquire access token: ${tokenResponse.status}`);
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    console.log('✅ Access token acquired');

    // Prepare email message
    const emailMessage: any = {
      message: {
        subject: subject,
        body: {
          contentType: 'HTML',
          content: body,
        },
        toRecipients: [
          {
            emailAddress: {
              address: to,
            },
          },
        ],
      },
      saveToSentItems: true,
    };

    // Add PDF attachment if documentUrl is provided
    if (documentUrl) {
      console.log('📎 Preparing PDF attachment from:', documentUrl);
      
      let base64: string | null = null;
      let fileName = 'document.pdf';
      let contentType = 'application/pdf';

      // 1) Try direct HTTP(S) fetch first (works for public URLs and signed URLs)
      try {
        console.log('📎 Attempting direct fetch...');
        const direct = await fetch(documentUrl);
        console.log('📎 Direct fetch response status:', direct.status);
        
        if (direct.ok) {
          const ab = await direct.arrayBuffer();
          base64 = encodeBase64(ab);
          console.log('📎 Successfully fetched, size:', ab.byteLength, 'bytes');
          
          try {
            const urlObj = new URL(documentUrl);
            const last = urlObj.pathname.split('/').pop() || fileName;
            fileName = decodeURIComponent(last.split('?')[0]);
          } catch (_) {
            // ignore URL parse errors
          }
          contentType = direct.headers.get('content-type') || contentType;
          console.log('✅ Attachment fetched via direct URL:', fileName, contentType, 'size:', ab.byteLength);
        } else {
          const errorText = await direct.text();
          console.warn('Direct fetch failed, status:', direct.status, 'error:', errorText.substring(0, 200));
        }
      } catch (e) {
        console.warn('Direct fetch error:', e);
      }

      // 2) Fallback to Supabase Storage download if we can extract a storage path
      if (!base64) {
        try {
          const parts = documentUrl.split('/documents/');
          if (parts.length === 2) {
            const storagePath = parts[1].split('?')[0];
            const { data: fileData, error: downloadError } = await supabaseAdmin.storage
              .from('documents')
              .download(storagePath);
            if (downloadError) {
              console.error('Error downloading attachment from storage:', downloadError);
            } else if (fileData) {
              const ab = await fileData.arrayBuffer();
              base64 = encodeBase64(ab);
              fileName = storagePath.split('/').pop() || fileName;
              console.log('✅ Attachment fetched via storage:', fileName);
            }
          } else {
            console.warn('Could not derive storage path from URL');
          }
        } catch (e) {
          console.error('Storage download error:', e);
        }
      }

      if (base64) {
        emailMessage.message.attachments = [
          {
            '@odata.type': '#microsoft.graph.fileAttachment',
            name: fileName,
            contentType,
            contentBytes: base64,
          },
        ];
      } else {
        console.warn('⚠️ No attachment could be prepared; sending email without attachment.');
      }
    }

    console.log('📧 Sending via Microsoft Graph');

    const sendResponse = await fetch(
      `https://graph.microsoft.com/v1.0/users/${credentials.sender_email}/sendMail`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailMessage),
      }
    );

    if (!sendResponse.ok) {
      const errorText = await sendResponse.text();
      console.error('Email send failed:', errorText);
      throw new Error(`Failed to send email: ${sendResponse.status} - ${errorText}`);
    }

    console.log('✅ Email sent to:', to);

    // Log sent email for reply tracking
    if (companyId) {
      try {
        // Save to sent_emails table
        const { error: sentEmailError } = await supabaseAdmin
          .from('sent_emails')
          .insert({
            company_id: companyId,
            workflow_instance_id: workflowInstanceId || null,
            task_id: taskId || null,
            recipient_email: to,
            subject: subject,
            body: body,
            sent_by: userId || null,
            sent_at: new Date().toISOString(),
          });

        if (sentEmailError) {
          console.error('Error saving sent email:', sentEmailError);
        } else {
          console.log('✅ Sent email logged for reply tracking');
        }

        // Also log as document activity
        const { error: activityError } = await supabaseAdmin
          .from('document_activities')
          .insert({
            company_id: companyId,
            workflow_instance_id: workflowInstanceId || null,
            task_id: taskId || null,
            created_by: userId || null,
            activity_type: 'email_sent',
            title: 'Email verzonden',
            description: `Email verzonden naar ${to} met onderwerp: ${subject}`,
            metadata: {
              recipient: to,
              subject: subject,
              body: body,
              has_attachment: !!documentUrl,
              sent_by_user_id: userId || null,
            },
          });

        if (activityError) {
          console.error('Error saving activity:', activityError);
        } else {
          console.log('✅ Email activity logged');
        }
      } catch (e) {
        console.error('Error logging email:', e);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Email sent successfully to ${to}`,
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
        error: error.message || 'Failed to send email',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});