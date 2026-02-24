import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Loader2, ArrowLeft, Mail, Lock, User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import logoWhite from "@/assets/logo-cimonline-white.png";
import logoBlack from "@/assets/logo-cimonline-black.png";

// Check for recovery mode synchronously before component renders
const checkIsRecoveryMode = () => {
  const hash = window.location.hash.substring(1);
  const hashParams = new URLSearchParams(hash);
  return hashParams.get('type') === 'recovery';
};
const Auth = () => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(checkIsRecoveryMode);
  const isRecoveryModeRef = useRef(checkIsRecoveryMode());
  const navigate = useNavigate();
  const {
    user,
    loading: authLoading,
    signIn,
    signUp,
    resetPassword,
    updatePassword
  } = useAuth();

  // Handle password reset detection on mount
  useEffect(() => {
    const handlePasswordReset = async () => {
      const hash = window.location.hash.substring(1);
      const hashParams = new URLSearchParams(hash);
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const type = hashParams.get('type');
      if (type === 'recovery' && accessToken && refreshToken) {
        try {
          const {
            error
          } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          if (error) {
            console.error('setSession error', error);
            toast.error('Could not establish recovery session. Please try the link again.');
            isRecoveryModeRef.current = false;
            setShowResetPassword(false);
            return;
          }
          setShowResetPassword(true);
        } finally {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        return;
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'reset') {
        setShowResetPassword(true);
      }
    };
    handlePasswordReset();
  }, []);

  // Redirect authenticated users to home, but NOT when resetting password
  useEffect(() => {
    if (!authLoading && user && !showResetPassword && !isRecoveryModeRef.current) {
      navigate("/");
    }
  }, [user, authLoading, navigate, showResetPassword]);
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const {
        error
      } = await signUp(email, password, firstName, lastName);
      if (error) {
        throw error;
      }
      toast.success("Account aangemaakt!");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Kon account niet aanmaken");
    }
    setLoading(false);
  };
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const {
        error
      } = await signIn(email, password);
      if (error) {
        throw error;
      }
      toast.success("Welkom terug!");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Kon niet inloggen");
    }
    setLoading(false);
  };
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const {
        error
      } = await resetPassword(email);
      if (error) {
        throw error;
      }
      toast.success("Reset link verstuurd! Check je inbox.");
      setShowForgotPassword(false);
      setEmail("");
    } catch (error: any) {
      toast.error(error.message || "Kon reset email niet versturen");
    }
    setLoading(false);
  };
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Wachtwoorden komen niet overeen");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Wachtwoord moet minimaal 6 karakters zijn");
      return;
    }
    setLoading(true);
    try {
      const {
        error
      } = await updatePassword(newPassword);
      if (error) {
        throw error;
      }
      toast.success("Wachtwoord bijgewerkt!");
      setShowResetPassword(false);
      setNewPassword("");
      setConfirmPassword("");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Kon wachtwoord niet bijwerken");
    }
    setLoading(false);
  };

  // Password reset form
  if (showResetPassword) {
    return <div className="min-h-screen flex">
        {/* Left side - Branding */}
        <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/80" />
          <div className="relative z-10 flex flex-col justify-center px-12 text-primary-foreground">
            <div className="mb-8">
              <img src={logoWhite} alt="CIM Online" className="h-12" />
            </div>
            <h1 className="text-4xl font-bold mb-4">Nieuw wachtwoord instellen</h1>
            <p className="text-lg text-primary-foreground/80">
              Kies een sterk wachtwoord om je account te beveiligen.
            </p>
          </div>
          {/* Decorative circles */}
          <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-primary-foreground/5 rounded-full" />
          <div className="absolute -top-16 -right-16 w-64 h-64 bg-primary-foreground/5 rounded-full" />
        </div>

        {/* Right side - Form */}
        <div className="flex-1 flex items-center justify-center p-8 bg-background">
          <div className="w-full max-w-md">
            <div className="lg:hidden flex items-center justify-center mb-8">
              <img src={logoBlack} alt="CIM Online" className="h-10" />
            </div>
            
            <Card className="border-0 shadow-xl">
              <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-2xl font-bold">Wachtwoord resetten</CardTitle>
                <CardDescription>Voer je nieuwe wachtwoord in</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdatePassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="new-password">Nieuw wachtwoord</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input id="new-password" type="password" className="pl-10" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} placeholder="••••••••" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Bevestig wachtwoord</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input id="confirm-password" type="password" className="pl-10" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required minLength={6} placeholder="••••••••" />
                    </div>
                  </div>
                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Wachtwoord bijwerken
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>;
  }

  // Forgot password form
  if (showForgotPassword) {
    return <div className="min-h-screen flex">
        {/* Left side - Branding */}
        <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/80" />
          <div className="relative z-10 flex flex-col justify-center px-12 text-primary-foreground">
            <div className="mb-8">
              <img src={logoWhite} alt="CIM Online" className="h-12" />
            </div>
            <h1 className="text-4xl font-bold mb-4">Wachtwoord vergeten?</h1>
            <p className="text-lg text-primary-foreground/80">
              Geen probleem! We sturen je een link om je wachtwoord te resetten.
            </p>
          </div>
          <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-primary-foreground/5 rounded-full" />
          <div className="absolute -top-16 -right-16 w-64 h-64 bg-primary-foreground/5 rounded-full" />
        </div>

        {/* Right side - Form */}
        <div className="flex-1 flex items-center justify-center p-8 bg-background">
          <div className="w-full max-w-md">
            <div className="lg:hidden flex items-center justify-center mb-8">
              <img src={logoBlack} alt="CIM Online" className="h-10" />
            </div>
            
            <Card className="border-0 shadow-xl">
              <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-2xl font-bold">Wachtwoord resetten</CardTitle>
                <CardDescription>Voer je e-mailadres in om een reset link te ontvangen</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reset-email">E-mailadres</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input id="reset-email" type="email" className="pl-10" value={email} onChange={e => setEmail(e.target.value)} required placeholder="naam@bedrijf.nl" />
                    </div>
                  </div>
                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Reset link versturen
                  </Button>
                  <Button type="button" variant="ghost" className="w-full" onClick={() => {
                  setShowForgotPassword(false);
                  setEmail("");
                }}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Terug naar inloggen
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>;
  }

  // Main login/signup form
  return <div className="min-h-screen flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/80" />
        <div className="relative z-10 flex flex-col justify-center px-12 text-primary-foreground">
          <div className="mb-8">
            <img src={logoWhite} alt="CIM Online" className="h-12" />
          </div>
          
          
          
        </div>
        {/* Decorative circles */}
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-primary-foreground/5 rounded-full" />
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-primary-foreground/5 rounded-full" />
        <div className="absolute top-1/2 -left-16 w-48 h-48 bg-primary-foreground/5 rounded-full" />
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center mb-8">
            <img src={logoBlack} alt="CIM Online" className="h-10" />
          </div>
          
          <Card className="border-0 shadow-xl">
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-2xl font-bold">Welkom</CardTitle>
              <CardDescription>Log in of maak een nieuw account aan</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="signin" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="signin" className="text-sm font-medium">Inloggen</TabsTrigger>
                  <TabsTrigger value="signup" className="text-sm font-medium">Registreren</TabsTrigger>
                </TabsList>
                
                <TabsContent value="signin" className="mt-0">
                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="signin-email">E-mailadres</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="signin-email" type="email" className="pl-10" value={email} onChange={e => setEmail(e.target.value)} required placeholder="naam@bedrijf.nl" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signin-password">Wachtwoord</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="signin-password" type="password" className="pl-10" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
                      </div>
                    </div>
                    <Button type="submit" className="w-full h-11" disabled={loading}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Inloggen
                    </Button>
                    <Button type="button" variant="link" className="w-full text-sm text-muted-foreground hover:text-primary" onClick={() => setShowForgotPassword(true)}>
                      Wachtwoord vergeten?
                    </Button>
                  </form>
                </TabsContent>
                
                <TabsContent value="signup" className="mt-0">
                  <form onSubmit={handleSignUp} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="first-name">Voornaam</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="first-name" className="pl-10" value={firstName} onChange={e => setFirstName(e.target.value)} required placeholder="Jan" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="last-name">Achternaam</Label>
                        <Input id="last-name" value={lastName} onChange={e => setLastName(e.target.value)} required placeholder="Jansen" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email">E-mailadres</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="signup-email" type="email" className="pl-10" value={email} onChange={e => setEmail(e.target.value)} required placeholder="naam@bedrijf.nl" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">Wachtwoord</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="signup-password" type="password" className="pl-10" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} placeholder="••••••••" />
                      </div>
                      <p className="text-xs text-muted-foreground">Minimaal 6 karakters</p>
                    </div>
                    <Button type="submit" className="w-full h-11" disabled={loading}>
                      {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Account aanmaken
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          <p className="text-center text-sm text-muted-foreground mt-6">
            Door in te loggen ga je akkoord met onze voorwaarden
          </p>
        </div>
      </div>
    </div>;
};
export default Auth;