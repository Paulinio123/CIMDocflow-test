import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { format } from "date-fns";
import { MessageSquare, Send, X } from "lucide-react";
import { useAdviceRequests, AdviceRequest } from "@/hooks/useAdviceRequests";
import { useAuth } from "@/hooks/useAuth";

interface AdviceRequestsPanelProps {
  taskId: string;
  workflowInstanceId: string;
}

export const AdviceRequestsPanel = ({
  taskId,
  workflowInstanceId,
}: AdviceRequestsPanelProps) => {
  const { user } = useAuth();
  const { adviceRequests, provideAdvice, cancelAdviceRequest, loading } =
    useAdviceRequests(taskId);
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [adviceResponse, setAdviceResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleProvideAdvice = async (requestId: string) => {
    if (!adviceResponse.trim()) return;

    setSubmitting(true);
    try {
      await provideAdvice(requestId, adviceResponse);
      setRespondingTo(null);
      setAdviceResponse("");
    } catch (error) {
      console.error('Error providing advice:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (requestId: string) => {
    if (confirm("Cancel this advice request?")) {
      await cancelAdviceRequest(requestId);
    }
  };

  const getUserDisplayName = (request: AdviceRequest, type: 'requesting' | 'advisor') => {
    const user = type === 'requesting' ? request.requesting_user : request.advisor_user;
    if (!user) return 'Unknown User';
    if (user.first_name && user.last_name) {
      return `${user.first_name} ${user.last_name}`;
    }
    return user.email;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-50">Pending</Badge>;
      case 'answered':
        return <Badge variant="outline" className="bg-green-50">Answered</Badge>;
      case 'cancelled':
        return <Badge variant="outline" className="bg-gray-50">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (adviceRequests.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Advice Requests
          {adviceRequests.filter(r => r.status === 'pending').length > 0 && (
            <Badge variant="outline" className="ml-auto">
              {adviceRequests.filter(r => r.status === 'pending').length} pending
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {adviceRequests.map((request) => (
          <div
            key={request.id}
            className="border rounded-lg p-4 space-y-3 bg-card"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium break-words">
                    {getUserDisplayName(request, 'requesting')}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    asked
                  </span>
                  <span className="font-medium break-words">
                    {getUserDisplayName(request, 'advisor')}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(request.created_at), 'MMM dd, yyyy HH:mm')}
                </p>
              </div>
              <div className="flex-shrink-0">
                {getStatusBadge(request.status)}
              </div>
            </div>

            {request.request_message && (
              <div className="bg-muted/50 p-3 rounded-md">
                <p className="text-sm">{request.request_message}</p>
              </div>
            )}

            {request.advice_response && (
              <div className="bg-primary/5 p-3 rounded-md border border-primary/20">
                <Label className="text-xs text-muted-foreground">Advice</Label>
                <p className="text-sm mt-1">{request.advice_response}</p>
                {request.answered_at && (
                  <p className="text-xs text-muted-foreground mt-2">
                    {format(new Date(request.answered_at), 'MMM dd, yyyy HH:mm')}
                  </p>
                )}
              </div>
            )}

            {/* Show response form if user is the advisor and request is pending */}
            {request.status === 'pending' &&
              request.advisor_user_id === user?.id &&
              respondingTo !== request.id && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRespondingTo(request.id)}
                  className="w-full"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Provide Advice
                </Button>
              )}

            {/* Response textarea */}
            {respondingTo === request.id && (
              <div className="space-y-2">
                <Label htmlFor="advice-response">Your Advice</Label>
                <Textarea
                  id="advice-response"
                  placeholder="Type your advice here..."
                  value={adviceResponse}
                  onChange={(e) => setAdviceResponse(e.target.value)}
                  rows={3}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleProvideAdvice(request.id)}
                    disabled={!adviceResponse.trim() || submitting}
                  >
                    {submitting ? "Sending..." : "Send Advice"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setRespondingTo(null);
                      setAdviceResponse("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {/* Show cancel button if user is the requester and status is pending */}
            {request.status === 'pending' &&
              request.requesting_user_id === user?.id && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleCancel(request.id)}
                  className="w-full text-muted-foreground"
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel Request
                </Button>
              )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
