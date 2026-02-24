import { useState, useEffect, forwardRef, useImperativeHandle } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Mail, MessageSquare, Reply, Loader2, Send, MailOpen, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DocumentActivity {
  id: string;
  activity_type: string;
  title: string;
  description: string | null;
  created_at: string;
  metadata: any;
}

interface SentEmail {
  id: string;
  recipient_email: string;
  subject: string;
  body: string | null;
  sent_at: string;
  message_id: string | null;
  sent_by: string | null;
  sender_profile?: {
    first_name: string | null;
    last_name: string | null;
    email: string;
  } | null;
}

interface DocumentHistoryPanelProps {
  workflowInstanceId: string;
  taskId?: string;
}

export interface DocumentHistoryPanelRef {
  refetch: () => Promise<void>;
}

// Helper function to strip HTML and extract clean text
const stripHtml = (html: string): string => {
  // Create a temporary element to parse HTML
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // Get text content
  let text = doc.body.textContent || '';
  // Clean up excessive whitespace
  text = text.replace(/\s+/g, ' ').trim();
  return text;
};

// Helper function to get a short preview of the email
const getEmailPreview = (content: string, maxLength: number = 100): string => {
  const cleanText = stripHtml(content);
  if (cleanText.length <= maxLength) return cleanText;
  return cleanText.substring(0, maxLength) + '...';
};

export const DocumentHistoryPanel = forwardRef<DocumentHistoryPanelRef, DocumentHistoryPanelProps>(({ workflowInstanceId, taskId }, ref) => {
  const [activities, setActivities] = useState<DocumentActivity[]>([]);
  const [sentEmails, setSentEmails] = useState<SentEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [conversationOpen, setConversationOpen] = useState(false);

  // Expose refetch method via ref
  useImperativeHandle(ref, () => ({
    refetch: loadHistory
  }));

  useEffect(() => {
    loadHistory();
  }, [workflowInstanceId, taskId]);

  const loadHistory = async () => {
    try {
      setLoading(true);

      // Load document activities
      const { data: activitiesData, error: activitiesError } = await supabase
        .from('document_activities')
        .select('*')
        .eq('workflow_instance_id', workflowInstanceId)
        .order('created_at', { ascending: false });

      if (activitiesError) throw activitiesError;

      // Load sent emails
      const { data: emailsData, error: emailsError } = await supabase
        .from('sent_emails')
        .select('*')
        .eq('workflow_instance_id', workflowInstanceId)
        .order('sent_at', { ascending: false });

      if (emailsError) throw emailsError;

      // Get unique sender user IDs and load their profiles
      const senderIds = [...new Set((emailsData || []).map(e => e.sent_by).filter(Boolean))] as string[];
      let profilesMap: Record<string, { first_name: string | null; last_name: string | null; email: string }> = {};
      
      if (senderIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, first_name, last_name, email')
          .in('user_id', senderIds);
        
        if (profilesData) {
          profilesMap = profilesData.reduce((acc, profile) => {
            acc[profile.user_id] = profile;
            return acc;
          }, {} as Record<string, { first_name: string | null; last_name: string | null; email: string }>);
        }
      }

      // Attach sender profile to emails
      const emailsWithProfiles = (emailsData || []).map(email => ({
        ...email,
        sender_profile: email.sent_by ? profilesMap[email.sent_by] || null : null
      }));

      setActivities(activitiesData || []);
      setSentEmails(emailsWithProfiles);
    } catch (error) {
      console.error('Error loading document history:', error);
    } finally {
      setLoading(false);
    }
  };

  // Combine and sort all items by date
  const allItems = [
    ...activities.map(a => ({
      id: a.id,
      type: a.activity_type as 'email_sent' | 'email_reply' | 'other',
      title: a.title,
      description: a.description,
      date: a.created_at,
      metadata: a.metadata,
    })),
    ...sentEmails.map(e => {
      const senderName = e.sender_profile 
        ? `${e.sender_profile.first_name || ''} ${e.sender_profile.last_name || ''}`.trim() || e.sender_profile.email
        : null;
      return {
        id: e.id,
        type: 'email_sent' as const,
        title: `Email verzonden`,
        description: `Aan: ${e.recipient_email} - ${e.subject}`,
        date: e.sent_at,
        metadata: { 
          recipient: e.recipient_email, 
          subject: e.subject, 
          body: e.body,
          senderName 
        },
      };
    }),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Deduplicate - filter out email_sent activities that have a matching sent_email
  const uniqueItems = allItems.filter((item, index, arr) => {
    if (item.type === 'email_sent') {
      // Check if this is from activities and has a matching sent_emails entry
      const isDuplicate = arr.some((other, otherIndex) => 
        otherIndex !== index && 
        other.type === 'email_sent' && 
        other.metadata?.subject === item.metadata?.subject &&
        other.metadata?.recipient === item.metadata?.recipient &&
        Math.abs(new Date(other.date).getTime() - new Date(item.date).getTime()) < 60000
      );
      // If duplicate, only keep the one from sent_emails (no created_by)
      if (isDuplicate && activities.some(a => a.id === item.id)) {
        return false;
      }
    }
    return true;
  });

  // Get email conversation items sorted chronologically (oldest first)
  const conversationItems = uniqueItems
    .filter(item => item.type === 'email_sent' || item.type === 'email_reply')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const getIcon = (type: string) => {
    switch (type) {
      case 'email_sent':
        return <Send className="h-4 w-4 text-blue-500" />;
      case 'email_reply':
        return <MailOpen className="h-4 w-4 text-green-500" />;
      default:
        return <MessageSquare className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getBadge = (type: string) => {
    switch (type) {
      case 'email_sent':
        return <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800">Verzonden</Badge>;
      case 'email_reply':
        return <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800">Reactie</Badge>;
      default:
        return <Badge variant="outline" className="text-[10px]">Activiteit</Badge>;
    }
  };

  // Get the latest reply for preview
  const latestReply = uniqueItems.find(item => item.type === 'email_reply');
  const replyContent = latestReply?.metadata?.reply_body || latestReply?.metadata?.body_preview || latestReply?.metadata?.reply_preview;

  if (loading) {
    return (
      <Card>
        <CardHeader className="py-2 px-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Email Historie
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 pt-0">
          <div className="text-xs text-muted-foreground text-center py-4">
            Laden...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (uniqueItems.length === 0) {
    return null; // Don't show the panel if there's no history
  }

  return (
    <>
      <Card>
        <CardHeader className="py-2 px-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Mail className="h-4 w-4" />
            Email Historie
          </CardTitle>
        </CardHeader>
        <CardContent className="px-3 pb-3 pt-0">
          {conversationItems.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="w-full mb-2 text-xs"
              onClick={() => setConversationOpen(true)}
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              Bekijk volledige conversatie
            </Button>
          )}
          
          <ScrollArea className="max-h-64">
            <div className="space-y-2">
              {uniqueItems.map((item) => (
                <div 
                  key={item.id} 
                  className={`border-l-2 pl-2 py-1.5 text-xs ${
                    item.type === 'email_reply' 
                      ? 'border-green-500 bg-green-50/50 dark:bg-green-950/30' 
                      : 'border-blue-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <div className="flex items-center gap-1.5">
                      {getIcon(item.type)}
                      <span className="font-medium">{item.title}</span>
                    </div>
                    {getBadge(item.type)}
                  </div>
                  
                  {item.type === 'email_sent' && item.metadata?.senderName && (
                    <p className="text-muted-foreground">
                      <span className="font-medium">Van:</span> {item.metadata.senderName}
                    </p>
                  )}
                  
                  {item.description && (
                    <p className="text-muted-foreground truncate">{item.description}</p>
                  )}
                  
                  {item.type === 'email_reply' && (item.metadata?.reply_body || item.metadata?.body_preview || item.metadata?.reply_preview) && (
                    <div className="mt-1 p-2 bg-background rounded border text-foreground">
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {getEmailPreview(item.metadata.reply_body || item.metadata.body_preview || item.metadata.reply_preview, 150)}
                      </p>
                    </div>
                  )}

                  {item.type === 'email_sent' && item.metadata?.body && (
                    <div className="mt-1 p-2 bg-muted/50 rounded border text-foreground">
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {getEmailPreview(item.metadata.body, 150)}
                      </p>
                    </div>
                  )}

                  <div className="text-muted-foreground mt-0.5">
                    {format(new Date(item.date), 'dd-MM-yyyy HH:mm')}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Full Conversation Dialog */}
      <Dialog open={conversationOpen} onOpenChange={setConversationOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Conversatie
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-4">
              {conversationItems.map((item) => (
                <div 
                  key={item.id} 
                  className={`rounded-lg p-4 ${
                    item.type === 'email_reply' 
                      ? 'bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800' 
                      : 'bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getIcon(item.type)}
                      <span className="font-medium text-sm">{item.title}</span>
                      {getBadge(item.type)}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(item.date), 'dd-MM-yyyy HH:mm')}
                    </span>
                  </div>
                  
                  {item.type === 'email_sent' && item.metadata?.senderName && (
                    <p className="text-sm text-muted-foreground mb-1">
                      <span className="font-medium">Van:</span> {item.metadata.senderName}
                    </p>
                  )}
                  
                  {item.description && (
                    <p className="text-sm text-muted-foreground mb-2">{item.description}</p>
                  )}
                  
                  {item.type === 'email_reply' && (item.metadata?.reply_body || item.metadata?.body_preview || item.metadata?.reply_preview) && (
                    <div className="bg-background rounded border p-3 text-sm">
                      <div 
                        className="prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ 
                          __html: item.metadata.reply_body || item.metadata.body_preview || item.metadata.reply_preview 
                        }}
                      />
                    </div>
                  )}

                  {item.type === 'email_sent' && item.metadata?.body && (
                    <div className="bg-background rounded border p-3 text-sm">
                      <div 
                        className="prose prose-sm dark:prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: item.metadata.body }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
});

DocumentHistoryPanel.displayName = 'DocumentHistoryPanel';