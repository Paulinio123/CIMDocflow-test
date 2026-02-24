import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/hooks/useCompany";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Calendar, RefreshCw, XCircle, Clock, CheckCircle, Send, Filter } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Invitation {
  id: string;
  email: string;
  status: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  token: string;
}

type StatusFilter = 'all' | 'pending' | 'accepted' | 'expired' | 'cancelled';

export const InvitationManagement = () => {
  const { companyId, company } = useCompany();
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState<Invitation | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const getEffectiveStatus = (invitation: Invitation): string => {
    if (invitation.status === 'accepted') return 'accepted';
    if (invitation.status === 'cancelled') return 'cancelled';
    if (new Date(invitation.expires_at) < new Date()) return 'expired';
    return 'pending';
  };

  const filteredInvitations = useMemo(() => {
    if (statusFilter === 'all') return invitations;
    return invitations.filter(inv => getEffectiveStatus(inv) === statusFilter);
  }, [invitations, statusFilter]);

  useEffect(() => {
    if (companyId) {
      fetchInvitations();
    }
  }, [companyId]);

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('user_invitations')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInvitations(data || []);
    } catch (error) {
      console.error('Error fetching invitations:', error);
      toast({
        title: "Error",
        description: "Kon uitnodigingen niet ophalen",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelInvitation = async () => {
    if (!selectedInvitation) return;

    try {
      setActionLoading(true);
      const { error } = await supabase
        .from('user_invitations')
        .update({ status: 'cancelled' })
        .eq('id', selectedInvitation.id);

      if (error) throw error;

      toast({
        title: "Uitnodiging geannuleerd",
        description: `Uitnodiging voor ${selectedInvitation.email} is geannuleerd`
      });

      fetchInvitations();
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      toast({
        title: "Error",
        description: "Kon uitnodiging niet annuleren",
        variant: "destructive"
      });
    } finally {
      setActionLoading(false);
      setCancelDialogOpen(false);
      setSelectedInvitation(null);
    }
  };

  const handleResendInvitation = async (invitation: Invitation) => {
    try {
      setActionLoading(true);

      // Get current user info
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name')
        .eq('user_id', user.id)
        .single();

      const inviterName = profile?.first_name && profile?.last_name
        ? `${profile.first_name} ${profile.last_name}`
        : user.email || 'Admin';

      // Cancel old invitation and create new one
      await supabase
        .from('user_invitations')
        .update({ status: 'cancelled' })
        .eq('id', invitation.id);

      const { error } = await supabase.functions.invoke('send-invitation', {
        body: {
          email: invitation.email,
          companyId,
          companyName: company?.name || '',
          inviterName
        }
      });

      if (error) throw error;

      toast({
        title: "Uitnodiging verzonden",
        description: `Nieuwe uitnodiging is verstuurd naar ${invitation.email}`
      });

      fetchInvitations();
    } catch (error: any) {
      console.error('Error resending invitation:', error);
      toast({
        title: "Error",
        description: error.message || "Kon uitnodiging niet opnieuw versturen",
        variant: "destructive"
      });
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('nl-NL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (invitation: Invitation) => {
    const isExpired = new Date(invitation.expires_at) < new Date();
    
    if (invitation.status === 'accepted') {
      return <Badge variant="default" className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />Geaccepteerd</Badge>;
    }
    if (invitation.status === 'cancelled') {
      return <Badge variant="secondary" className="flex items-center gap-1"><XCircle className="h-3 w-3" />Geannuleerd</Badge>;
    }
    if (isExpired) {
      return <Badge variant="destructive" className="flex items-center gap-1"><Clock className="h-3 w-3" />Verlopen</Badge>;
    }
    return <Badge variant="outline" className="flex items-center gap-1"><Clock className="h-3 w-3" />In afwachting</Badge>;
  };

  const canResend = (invitation: Invitation) => {
    return invitation.status === 'pending' || 
           invitation.status === 'cancelled' || 
           new Date(invitation.expires_at) < new Date();
  };

  const canCancel = (invitation: Invitation) => {
    return invitation.status === 'pending' && new Date(invitation.expires_at) >= new Date();
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">Uitnodigingen laden...</p>
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <div className="text-center py-12">
        <Send className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground">Geen uitnodigingen gevonden</p>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2 mb-4">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter op status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle statussen</SelectItem>
            <SelectItem value="pending">In afwachting</SelectItem>
            <SelectItem value="accepted">Geaccepteerd</SelectItem>
            <SelectItem value="expired">Verlopen</SelectItem>
            <SelectItem value="cancelled">Geannuleerd</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground ml-2">
          {filteredInvitations.length} van {invitations.length} uitnodigingen
        </span>
      </div>

      {filteredInvitations.length === 0 ? (
        <div className="text-center py-12">
          <Send className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Geen uitnodigingen gevonden voor deze filter</p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Verstuurd op</TableHead>
              <TableHead>Verloopt op</TableHead>
              <TableHead>Acties</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInvitations.map((invitation) => (
            <TableRow key={invitation.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  {invitation.email}
                </div>
              </TableCell>
              <TableCell>
                {getStatusBadge(invitation)}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  {formatDate(invitation.created_at)}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  {formatDate(invitation.expires_at)}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  {canResend(invitation) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleResendInvitation(invitation)}
                      disabled={actionLoading}
                      title="Opnieuw versturen"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  )}
                  {canCancel(invitation) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedInvitation(invitation);
                        setCancelDialogOpen(true);
                      }}
                      disabled={actionLoading}
                      className="text-destructive hover:text-destructive"
                      title="Annuleren"
                    >
                      <XCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      )}

      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Uitnodiging annuleren</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je de uitnodiging voor {selectedInvitation?.email} wilt annuleren?
              De uitnodigingslink zal niet meer werken.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Nee, behouden</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancelInvitation} disabled={actionLoading}>
              Ja, annuleren
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
