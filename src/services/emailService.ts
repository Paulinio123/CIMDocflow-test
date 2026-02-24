import { supabase } from "@/integrations/supabase/client";

export interface SendEmailRequest {
  to: string;
  subject: string;
  body: string;
  taskId?: string;
  documentUrl?: string;
  companyId?: string;
  workflowInstanceId?: string;
  userId?: string;
}

export const emailService = {
  async sendEmail(request: SendEmailRequest): Promise<{ success: boolean; error?: string }> {
    try {
      console.log('📧 Email service - sending with documentUrl:', request.documentUrl);
      
      const { data, error } = await supabase.functions.invoke('send-office365-email', {
        body: request,
      });

      if (error) {
        console.error('Email service error:', error);
        return { success: false, error: error.message };
      }

      if (!data?.success) {
        return { success: false, error: data?.error || 'Failed to send email' };
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error invoking email function:', error);
      return { success: false, error: error.message };
    }
  },
};
