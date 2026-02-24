import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/hooks/useCompany";
import { useAuth } from "@/hooks/useAuth";
import { Loader2, Mail } from "lucide-react";
import { z } from "zod";

interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const emailSchema = z.string().email("Ongeldig emailadres");

export function InviteUserDialog({ open, onOpenChange, onSuccess }: InviteUserDialogProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { company, companyId } = useCompany();
  const { user } = useAuth();

  const handleInvite = async () => {
    // Validate email
    const result = emailSchema.safeParse(email);
    if (!result.success) {
      toast({
        title: "Ongeldig emailadres",
        description: "Voer een geldig emailadres in",
        variant: "destructive",
      });
      return;
    }

    if (!companyId || !company) {
      toast({
        title: "Fout",
        description: "Geen bedrijf geselecteerd",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Get inviter's name
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("user_id", user?.id)
        .single();

      const inviterName = profile 
        ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "Een beheerder"
        : "Een beheerder";

      const { data, error } = await supabase.functions.invoke("send-invitation", {
        body: {
          email: email.trim().toLowerCase(),
          companyId,
          companyName: company.name,
          inviterName,
        },
      });

      if (error) throw error;

      if (data?.error) {
        toast({
          title: "Fout",
          description: data.error,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Uitnodiging verstuurd",
        description: data?.warning || `Een uitnodiging is verstuurd naar ${email}`,
      });

      setEmail("");
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error("Error sending invitation:", error);
      toast({
        title: "Fout bij versturen",
        description: error.message || "Kon uitnodiging niet versturen",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Gebruiker uitnodigen
          </DialogTitle>
          <DialogDescription>
            Stuur een uitnodiging per email om een nieuwe gebruiker toe te voegen aan {company?.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="email">Emailadres</Label>
            <Input
              id="email"
              type="email"
              placeholder="naam@voorbeeld.nl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleInvite()}
              disabled={loading}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Annuleren
          </Button>
          <Button onClick={handleInvite} disabled={loading || !email.trim()}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Versturen...
              </>
            ) : (
              "Uitnodiging versturen"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
