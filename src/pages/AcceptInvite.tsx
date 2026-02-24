import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle, XCircle, Building2 } from "lucide-react";

interface Invitation {
  id: string;
  email: string;
  company_id: string;
  status: string;
  expires_at: string;
  company: {
    name: string;
  };
}

export default function AcceptInvite() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, signUp, signIn } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    password: "",
    confirmPassword: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const token = searchParams.get("token");

  useEffect(() => {
    if (!token) {
      setError("Geen uitnodigingstoken gevonden");
      setLoading(false);
      return;
    }

    fetchInvitation();
  }, [token]);

  useEffect(() => {
    // If user is already logged in, try to accept the invitation
    if (user && invitation && invitation.status === "pending") {
      acceptInvitationForLoggedInUser();
    }
  }, [user, invitation]);

  const fetchInvitation = async () => {
    try {
      const { data, error } = await supabase
        .from("user_invitations")
        .select(`
          id,
          email,
          company_id,
          status,
          expires_at,
          company:companies(name)
        `)
        .eq("token", token)
        .single();

      if (error || !data) {
        setError("Uitnodiging niet gevonden");
        return;
      }

      // Check if expired
      if (new Date(data.expires_at) < new Date()) {
        setError("Deze uitnodiging is verlopen");
        return;
      }

      if (data.status !== "pending") {
        setError("Deze uitnodiging is al gebruikt of geannuleerd");
        return;
      }

      setInvitation(data as unknown as Invitation);
    } catch (err) {
      console.error("Error fetching invitation:", err);
      setError("Kon uitnodiging niet ophalen");
    } finally {
      setLoading(false);
    }
  };

  const acceptInvitationForLoggedInUser = async () => {
    if (!invitation) return;

    setSubmitting(true);
    try {
      // Update user's profile to the new company
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ company_id: invitation.company_id })
        .eq("user_id", user!.id);

      if (profileError) throw profileError;

      // Mark invitation as accepted
      await supabase
        .from("user_invitations")
        .update({ 
          status: "accepted",
          accepted_at: new Date().toISOString()
        })
        .eq("id", invitation.id);

      toast({
        title: "Welkom!",
        description: `Je bent nu lid van ${invitation.company.name}`,
      });

      navigate("/");
    } catch (err: any) {
      console.error("Error accepting invitation:", err);
      toast({
        title: "Fout",
        description: "Kon uitnodiging niet accepteren",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignUp = async () => {
    if (!invitation) return;

    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Wachtwoorden komen niet overeen",
        variant: "destructive",
      });
      return;
    }

    if (formData.password.length < 6) {
      toast({
        title: "Wachtwoord te kort",
        description: "Wachtwoord moet minimaal 6 tekens zijn",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await signUp(
        invitation.email,
        formData.password,
        formData.firstName,
        formData.lastName
      );

      if (error) {
        if (error.message?.includes("already registered")) {
          toast({
            title: "Account bestaat al",
            description: "Log in met je bestaande account",
            variant: "destructive",
          });
          setMode("login");
        } else {
          throw error;
        }
        return;
      }

      // After signup, the user needs to confirm email or will be auto-logged in
      toast({
        title: "Account aangemaakt",
        description: "Controleer je email om je account te bevestigen",
      });
    } catch (err: any) {
      console.error("Signup error:", err);
      toast({
        title: "Fout bij registreren",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async () => {
    if (!invitation) return;

    setSubmitting(true);
    try {
      const { error } = await signIn(invitation.email, formData.password);

      if (error) throw error;

      // The useEffect will handle accepting the invitation once user is set
    } catch (err: any) {
      console.error("Login error:", err);
      toast({
        title: "Fout bij inloggen",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <XCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <CardTitle>Uitnodiging ongeldig</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/auth")} className="w-full">
              Naar inlogpagina
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (user && invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            {submitting ? (
              <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            ) : (
              <CheckCircle className="h-12 w-12 text-primary mx-auto mb-4" />
            )}
            <CardTitle>Uitnodiging accepteren</CardTitle>
            <CardDescription>
              Je wordt toegevoegd aan {invitation.company.name}...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Building2 className="h-12 w-12 text-primary mx-auto mb-4" />
          <CardTitle>Uitnodiging voor {invitation?.company.name}</CardTitle>
          <CardDescription>
            Je bent uitgenodigd voor {invitation?.email}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {mode === "signup" ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">Voornaam</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    disabled={submitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Achternaam</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    disabled={submitting}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Wachtwoord</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={submitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Bevestig wachtwoord</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  disabled={submitting}
                />
              </div>
              <Button onClick={handleSignUp} className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Account aanmaken...
                  </>
                ) : (
                  "Account aanmaken"
                )}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Heb je al een account?{" "}
                <button
                  onClick={() => setMode("login")}
                  className="text-primary hover:underline"
                >
                  Log in
                </button>
              </p>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="loginPassword">Wachtwoord</Label>
                <Input
                  id="loginPassword"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  disabled={submitting}
                />
              </div>
              <Button onClick={handleLogin} className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Inloggen...
                  </>
                ) : (
                  "Inloggen"
                )}
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                Nog geen account?{" "}
                <button
                  onClick={() => setMode("signup")}
                  className="text-primary hover:underline"
                >
                  Registreren
                </button>
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
