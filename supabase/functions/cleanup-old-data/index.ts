import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('🧹 Starting database cleanup...');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const results = {
      readNotificationsDeleted: 0,
      unreadNotificationsDeleted: 0,
      sentEmailsDeleted: 0,
      documentsDeleted: 0,
      activitiesDeleted: 0,
      adviceNotificationsDeleted: 0,
    };

    // 1. Delete read notifications older than 1 day
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);
    
    const { data: readNotifications, error: readError } = await supabaseAdmin
      .from('task_notifications')
      .delete()
      .eq('is_read', true)
      .lt('created_at', oneDayAgo.toISOString())
      .select('id');

    if (readError) {
      console.error('Error deleting read notifications:', readError);
    } else {
      results.readNotificationsDeleted = readNotifications?.length || 0;
      console.log(`✅ Deleted ${results.readNotificationsDeleted} read notifications (older than 1 day)`);
    }

    // 2. Delete unread notifications older than 5 days
    const fiveDaysAgo = new Date();
    fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
    
    const { data: unreadNotifications, error: unreadError } = await supabaseAdmin
      .from('task_notifications')
      .delete()
      .eq('is_read', false)
      .lt('created_at', fiveDaysAgo.toISOString())
      .select('id');

    if (unreadError) {
      console.error('Error deleting unread notifications:', unreadError);
    } else {
      results.unreadNotificationsDeleted = unreadNotifications?.length || 0;
      console.log(`✅ Deleted ${results.unreadNotificationsDeleted} unread notifications (older than 5 days)`);
    }

    // 3. Delete advice notifications older than 5 days (read) or 7 days (unread)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data: adviceNotifications, error: adviceError } = await supabaseAdmin
      .from('advice_notifications')
      .delete()
      .or(`and(is_read.eq.true,created_at.lt.${oneDayAgo.toISOString()}),and(is_read.eq.false,created_at.lt.${sevenDaysAgo.toISOString()})`)
      .select('id');

    if (adviceError) {
      console.error('Error deleting advice notifications:', adviceError);
    } else {
      results.adviceNotificationsDeleted = adviceNotifications?.length || 0;
      console.log(`✅ Deleted ${results.adviceNotificationsDeleted} advice notifications`);
    }

    // 4. Get completed AND exported workflow instances to clean up their data
    const { data: completedInstances, error: instancesError } = await supabaseAdmin
      .from('workflow_instances')
      .select('id, document_data')
      .eq('status', 'completed')
      .eq('exported_to_docflowuit', true)
      .not('document_data', 'is', null);

    if (instancesError) {
      console.error('Error fetching completed instances:', instancesError);
    } else if (completedInstances && completedInstances.length > 0) {
      console.log(`📦 Found ${completedInstances.length} completed & exported instances to clean up`);

      const instanceIds = completedInstances.map(i => i.id);

      // 5. Delete sent emails for completed & exported instances
      const { data: deletedEmails, error: emailsError } = await supabaseAdmin
        .from('sent_emails')
        .delete()
        .in('workflow_instance_id', instanceIds)
        .select('id');

      if (emailsError) {
        console.error('Error deleting sent emails:', emailsError);
      } else {
        results.sentEmailsDeleted = deletedEmails?.length || 0;
        console.log(`✅ Deleted ${results.sentEmailsDeleted} sent emails for completed instances`);
      }

      // 6. Delete document activities for completed & exported instances (older than 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: deletedActivities, error: activitiesError } = await supabaseAdmin
        .from('document_activities')
        .delete()
        .in('workflow_instance_id', instanceIds)
        .lt('created_at', thirtyDaysAgo.toISOString())
        .select('id');

      if (activitiesError) {
        console.error('Error deleting activities:', activitiesError);
      } else {
        results.activitiesDeleted = deletedActivities?.length || 0;
        console.log(`✅ Deleted ${results.activitiesDeleted} old document activities`);
      }

      // 7. Delete PDF and XML files from storage for completed & exported instances
      const filesToDelete: string[] = [];

      for (const instance of completedInstances) {
        const docData = instance.document_data as any;
        
        // Extract file paths from document_data
        if (docData?.fileUrl) {
          const match = docData.fileUrl.match(/\/documents\/(.+?)(?:\?|$)/);
          if (match) filesToDelete.push(match[1]);
        }
        
        // Also check for related PDF URL pattern
        if (docData?.relatedPdfUrl) {
          const match = docData.relatedPdfUrl.match(/\/documents\/(.+?)(?:\?|$)/);
          if (match) filesToDelete.push(match[1]);
        }
      }

      if (filesToDelete.length > 0) {
        console.log(`🗑️ Attempting to delete ${filesToDelete.length} files from storage`);
        
        const { error: storageError } = await supabaseAdmin.storage
          .from('documents')
          .remove(filesToDelete);

        if (storageError) {
          console.error('Error deleting storage files:', storageError);
        } else {
          results.documentsDeleted = filesToDelete.length;
          console.log(`✅ Deleted ${results.documentsDeleted} files from storage`);
        }
      }

      // 8. Clear document_data for cleaned up instances to save space
      const { error: clearDataError } = await supabaseAdmin
        .from('workflow_instances')
        .update({ document_data: null })
        .in('id', instanceIds)
        .eq('exported_to_docflowuit', true);

      if (clearDataError) {
        console.error('Error clearing document_data:', clearDataError);
      } else {
        console.log(`✅ Cleared document_data for ${instanceIds.length} completed instances`);
      }
    }

    // 9. Delete old document activities not linked to any workflow (orphaned, older than 7 days)
    const { data: orphanedActivities, error: orphanedError } = await supabaseAdmin
      .from('document_activities')
      .delete()
      .is('workflow_instance_id', null)
      .lt('created_at', sevenDaysAgo.toISOString())
      .select('id');

    if (!orphanedError && orphanedActivities) {
      results.activitiesDeleted += orphanedActivities.length;
      console.log(`✅ Deleted ${orphanedActivities.length} orphaned activities`);
    }

    console.log('🧹 Cleanup completed:', results);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Cleanup completed successfully',
        results,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('❌ Cleanup error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Cleanup failed',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
