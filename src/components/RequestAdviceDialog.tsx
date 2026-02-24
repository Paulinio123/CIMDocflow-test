import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useCompany } from "@/hooks/useCompany";
import { MessageSquare } from "lucide-react";
import { getDocumentDisplayName } from "@/utils/fieldMapper";

interface RequestAdviceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workflowInstanceId: string;
  taskId: string;
  onAdviceRequested: () => void;
}

interface User {
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
}

export const RequestAdviceDialog = ({
  open,
  onOpenChange,
  workflowInstanceId,
  taskId,
  onAdviceRequested,
}: RequestAdviceDialogProps) => {
  const { user } = useAuth();
  const { companyId } = useCompany();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadUsers();
    }
  }, [open]);

  const loadUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, email, first_name, last_name')
        .neq('user_id', user?.id || ''); // Exclude current user

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const handleSubmit = async () => {
    if (!selectedUser) return;

    setLoading(true);
    try {
      // Create advice request
      const { data: adviceRequest, error } = await supabase
        .from('advice_requests')
        .insert([{
          workflow_instance_id: workflowInstanceId,
          task_id: taskId,
          requesting_user_id: user?.id,
          advisor_user_id: selectedUser,
          request_message: message || null,
          status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;

      // Send email notification via Office 365 (fire and forget)
      if (adviceRequest) {
        sendAdviceEmail(adviceRequest.id, selectedUser);
      }

      onAdviceRequested();
      onOpenChange(false);
      setSelectedUser("");
      setMessage("");
    } catch (error) {
      console.error('Error requesting advice:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendAdviceEmail = async (adviceRequestId: string, advisorUserId: string) => {
    try {
      // Get advisor's profile
      const { data: advisorProfile } = await supabase
        .from('profiles')
        .select('email, first_name, last_name')
        .eq('user_id', advisorUserId)
        .single();

      if (!advisorProfile?.email) {
        console.error('Advisor email not found');
        return;
      }

      // Get current user's profile for the requester name
      const { data: requesterProfile } = await supabase
        .from('profiles')
        .select('first_name, last_name, email')
        .eq('user_id', user?.id)
        .single();

      const requesterName = requesterProfile?.first_name && requesterProfile?.last_name
        ? `${requesterProfile.first_name} ${requesterProfile.last_name}`
        : requesterProfile?.email || 'Een collega';

      const advisorName = advisorProfile.first_name || advisorProfile.email.split('@')[0];

      // Get document info
      const { data: workflowInstance } = await supabase
        .from('workflow_instances')
        .select('document_data, workflows(name)')
        .eq('id', workflowInstanceId)
        .single();

      const documentName = workflowInstance?.document_data 
        ? getDocumentDisplayName(workflowInstance.document_data)
        : 'Document';
      const workflowName = (workflowInstance?.workflows as any)?.name || 'Workflow';

      // Build deep link URL
      const appUrl = window.location.origin;
      const adviceUrl = `${appUrl}/?adviceRequest=${adviceRequestId}`;

      // Build HTML email body
      const messageHtml = message 
        ? `<div style="background: #f3f4f6; border-radius: 6px; padding: 16px; margin: 20px 0;">
            <p style="margin: 0; color: #374151; font-style: italic;">"${message}"</p>
          </div>`
        : '<p style="color: #6b7280;">Geen specifieke vraag toegevoegd.</p>';

      const emailBody = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #1a1a1a; margin: 0; font-size: 24px; }
            .content { background: #f9fafb; border-radius: 8px; padding: 30px; margin-bottom: 30px; }
            .button { display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500; }
            .footer { text-align: center; color: #6b7280; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 Advies Gevraagd</h1>
            </div>
            <div class="content">
              <p>Hallo ${advisorName},</p>
              <p><strong>${requesterName}</strong> vraagt om jouw advies over een taak.</p>
              
              <div style="margin: 20px 0;">
                <p style="margin: 4px 0;"><span style="color: #6b7280;">Document:</span> <strong>${documentName}</strong></p>
                <p style="margin: 4px 0;"><span style="color: #6b7280;">Workflow:</span> <strong>${workflowName}</strong></p>
              </div>

              <p style="font-weight: 500; margin-bottom: 8px;">Bericht:</p>
              ${messageHtml}

              <p style="text-align: center; margin: 30px 0;">
                <a href="${adviceUrl}" class="button">Bekijk en reageer</a>
              </p>
            </div>
            <div class="footer">
              <p>Je ontvangt deze email omdat een collega jouw advies vraagt.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      // Send via Office 365
      await fetch('https://zlfrslthrfhvmuletyil.supabase.co/functions/v1/send-office365-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: advisorProfile.email,
          subject: `Advies gevraagd door ${requesterName}`,
          body: emailBody,
          companyId: companyId,
          taskId: taskId,
          workflowInstanceId: workflowInstanceId,
          userId: user?.id
        })
      });

      console.log('Advice request email sent via Office 365');
    } catch (err) {
      console.error('Failed to send advice email:', err);
    }
  };

  const getUserDisplayName = (user: User) => {
    if (user.first_name && user.last_name) {
      return `${user.first_name} ${user.last_name} (${user.email})`;
    }
    return user.email;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Request Advice
          </DialogTitle>
          <DialogDescription>
            Ask a colleague for their input on this task
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="advisor">Select colleague</Label>
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger id="advisor">
                <SelectValue placeholder="Choose a colleague" />
              </SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.user_id} value={u.user_id}>
                    {getUserDisplayName(u)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Message (optional)</Label>
            <Textarea
              id="message"
              placeholder="Describe what you need advice on..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedUser || loading}
          >
            {loading ? "Sending..." : "Send Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
