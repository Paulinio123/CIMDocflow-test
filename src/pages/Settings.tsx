import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useAdminRole } from "@/hooks/useAdminRole";
import { useCompany } from "@/hooks/useCompany";
import { useCompanySettings } from "@/hooks/useCompanySettings";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Home, Mail, Settings as SettingsIcon, CheckCircle, XCircle, Loader2, Moon, Upload, Image as ImageIcon, Database, BookOpen, Key, Building2, FolderOpen, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useTheme } from "@/components/ThemeProvider";
import defaultLogoWhite from "@/assets/logo-cimonline-white.png";
import defaultLogoBlack from "@/assets/logo-cimonline-black.png";
import { SqlServerConfig } from "@/components/settings/SqlServerConfig";
import { UserDocumentation } from "@/components/documentation/UserDocumentation";
import { ApiKeyManagement } from "@/components/ApiKeyManagement";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Settings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdminRole();
  const { companyId, isCompanyAdmin } = useCompany();
  const { settings: companySettings, updateSettings: updateCompanySettings } = useCompanySettings();
  const { toast } = useToast();
  const { theme } = useTheme();
  
  // Allow access for Super Admins OR Company Admins
  const hasAdminAccess = isAdmin || isCompanyAdmin;
  const [savingCompanySettings, setSavingCompanySettings] = useState(false);

  const [clientId, setClientId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [inboxFolder, setInboxFolder] = useState("Inbox");
  const [folders, setFolders] = useState<Array<{ id: string; displayName: string; totalItemCount: number }>>([]);
  const [loadingFolders, setLoadingFolders] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testStatus, setTestStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [logoUrl, setLogoUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [lastLoadedCompanyId, setLastLoadedCompanyId] = useState<string | null>(null);

  // Settings is now accessible to all users
  // Admin-only tabs are conditionally rendered

  useEffect(() => {
    const fetchCredentials = async () => {
      if (!companyId) return;
      
      // Only reset and refetch if company actually changed
      if (lastLoadedCompanyId !== null && lastLoadedCompanyId !== companyId) {
        setClientId("");
        setTenantId("");
        setClientSecret("");
        setSenderEmail("");
        setInboxFolder("Inbox");
        setFolders([]);
      }
      
      try {
        const { data, error } = await supabase
          .from('email_credentials')
          .select('*')
          .eq('company_id', companyId)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setClientId(data.client_id);
          setTenantId(data.tenant_id);
          setClientSecret(data.client_secret);
          setSenderEmail(data.sender_email);
          setInboxFolder(data.inbox_folder || "Inbox");
        }
        // Don't reset fields if no data found - user may have entered values they haven't saved yet
        
        setLastLoadedCompanyId(companyId);
      } catch (error) {
        console.error('Error fetching credentials:', error);
      }
    };

    const fetchProfile = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('logo_url')
          .eq('user_id', user.id)
          .single();

        if (error) throw error;
        
        if (data?.logo_url) {
          setLogoUrl(data.logo_url);
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    };

    if (hasAdminAccess && !adminLoading) {
      fetchCredentials();
      fetchProfile();
    }
  }, [hasAdminAccess, adminLoading, user, companyId]);

  const handleFetchFolders = async () => {
    if (!companyId) {
      toast({
        title: "Error",
        description: "No company selected",
        variant: "destructive",
      });
      return;
    }

    setLoadingFolders(true);
    try {
      const { data, error } = await supabase.functions.invoke('get-email-folders', {
        body: { companyId },
      });

      if (error) throw error;

      if (data?.success && data.folders) {
        setFolders(data.folders);
        toast({
          title: "Success",
          description: `${data.folders.length} folders found`,
        });
      } else {
        throw new Error(data?.error || 'Failed to fetch folders');
      }
    } catch (error: any) {
      console.error('Error fetching folders:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch email folders",
        variant: "destructive",
      });
    } finally {
      setLoadingFolders(false);
    }
  };

  const handleSaveCredentials = async () => {
    if (!clientId || !tenantId || !clientSecret || !senderEmail) {
      toast({
        title: "Validation Error",
        description: "All fields are required",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase.functions.invoke('save-office365-credentials', {
        body: {
          clientId,
          tenantId,
          clientSecret,
          senderEmail,
          inboxFolder,
          companyId,
        },
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Office365 credentials saved successfully",
      });
    } catch (error: any) {
      console.error('Error saving credentials:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save credentials",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestCredentials = async () => {
    if (!testEmail) {
      toast({
        title: "Validation Error",
        description: "Please enter a test email address",
        variant: "destructive",
      });
      return;
    }

    setTesting(true);
    setTestStatus('idle');
    try {
      const { data, error } = await supabase.functions.invoke('send-office365-email', {
        body: {
          to: testEmail,
          subject: "Office365 Email Test",
          body: "This is a test email to verify Office365 configuration is working correctly.",
          companyId,
        },
      });

      if (error) throw error;

      if (data?.success) {
        setTestStatus('success');
        toast({
          title: "Test Successful",
          description: `Test email sent successfully to ${testEmail}`,
        });
      } else {
        throw new Error(data?.error || 'Test failed');
      }
    } catch (error: any) {
      console.error('Error testing credentials:', error);
      setTestStatus('error');
      toast({
        title: "Test Failed",
        description: error.message || "Failed to send test email",
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleLogoUpload = async () => {
    if (!logoFile || !user) {
      toast({
        title: "Error",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      // Upload to Supabase storage
      const fileExt = logoFile.name.split('.').pop();
      const fileName = `logo-${user.id}.${fileExt}`;
      const filePath = `logos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, logoFile, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('documents')
        .getPublicUrl(filePath);

      // Update profile with logo URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ logo_url: publicUrl })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      setLogoUrl(`${publicUrl}?v=${Date.now()}`);
      setLogoFile(null);
      
      toast({
        title: "Success",
        description: "Logo uploaded successfully",
      });
    } catch (error: any) {
      console.error('Error uploading logo:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to upload logo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteLogo = async () => {
    if (!user) return;

    setUploading(true);
    try {
      // Update profile to remove logo URL
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ logo_url: null })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      setLogoUrl("");
      
      toast({
        title: "Success",
        description: "Logo removed successfully",
      });
    } catch (error: any) {
      console.error('Error deleting logo:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to remove logo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const loading = adminLoading;

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8 max-w-6xl">
        {/* Header */}
        <div className="mb-4 sm:mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Settings</h1>
            <p className="text-muted-foreground text-sm sm:text-lg mt-1">Configure system settings and integrations</p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate('/')}
            size="sm"
            className="w-fit"
          >
            <Home className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">Back to Home</span>
            <span className="sm:hidden">Home</span>
          </Button>
        </div>

        <Tabs defaultValue={hasAdminAccess ? "email" : "documentation"} className="space-y-4 sm:space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            {hasAdminAccess && (
              <>
                <TabsTrigger value="email" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
                  <Mail className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Email Configuration</span>
                  <span className="sm:hidden">Email</span>
                </TabsTrigger>
                <TabsTrigger value="sqlserver" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
                  <Database className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">SQL Server</span>
                  <span className="sm:hidden">SQL</span>
                </TabsTrigger>
                <TabsTrigger value="apikeys" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
                  <Key className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">API Keys</span>
                  <span className="sm:hidden">API</span>
                </TabsTrigger>
                <TabsTrigger value="company" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
                  <Building2 className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Bedrijfsinstellingen</span>
                  <span className="sm:hidden">Bedrijf</span>
                </TabsTrigger>
              </>
            )}
            <TabsTrigger value="general" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
              <SettingsIcon className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">General Settings</span>
              <span className="sm:hidden">General</span>
            </TabsTrigger>
            <TabsTrigger value="documentation" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
              <BookOpen className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Handleiding</span>
              <span className="sm:hidden">Docs</span>
            </TabsTrigger>
          </TabsList>

          {hasAdminAccess && (
            <TabsContent value="email" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Office365 Email Configuration
                </CardTitle>
                <CardDescription>
                  Configure Office365 credentials for sending emails from workflows
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientId">Client ID</Label>
                    <Input
                      id="clientId"
                      type="text"
                      placeholder="Your Azure App Registration Client ID"
                      value={clientId}
                      onChange={(e) => setClientId(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Application (client) ID from Azure App Registration
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tenantId">Tenant ID</Label>
                    <Input
                      id="tenantId"
                      type="text"
                      placeholder="Your Azure Tenant ID"
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Directory (tenant) ID from Azure Active Directory
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="clientSecret">Client Secret</Label>
                    <Input
                      id="clientSecret"
                      type="password"
                      placeholder="Your Azure App Registration Client Secret"
                      value={clientSecret}
                      onChange={(e) => setClientSecret(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Secret value from Azure App Registration (never share this)
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="senderEmail">Sender Email</Label>
                    <Input
                      id="senderEmail"
                      type="email"
                      placeholder="workflow@yourdomain.com"
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      The Office365 mailbox that will send emails
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="inboxFolder">Reply Monitoring Folder</Label>
                    <div className="flex gap-2">
                      <Select value={inboxFolder} onValueChange={setInboxFolder}>
                        <SelectTrigger className="flex-1 bg-background">
                          <SelectValue placeholder="Select a folder" />
                        </SelectTrigger>
                        <SelectContent className="bg-background border z-50">
                          {folders.length === 0 && (
                            <SelectItem value="Inbox">Inbox (default)</SelectItem>
                          )}
                          {folders.map((folder) => (
                            <SelectItem key={folder.id} value={folder.id}>
                              {folder.displayName} ({folder.totalItemCount} items)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleFetchFolders}
                        disabled={loadingFolders || !clientId || !tenantId || !clientSecret || !senderEmail}
                        title="Load folders from mailbox"
                      >
                        {loadingFolders ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      The folder to monitor for email replies. Click the refresh button to load folders after saving credentials.
                    </p>
                  </div>

                  <Button 
                    onClick={handleSaveCredentials} 
                    disabled={saving}
                    className="w-full"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Credentials'
                    )}
                  </Button>
                </div>

                <div className="border-t pt-6 space-y-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    Test Email Configuration
                    {testStatus === 'success' && (
                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Working
                      </Badge>
                    )}
                    {testStatus === 'error' && (
                      <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                        <XCircle className="h-3 w-3 mr-1" />
                        Failed
                      </Badge>
                    )}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Send a test email to verify your Office365 configuration is working correctly
                  </p>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="test@example.com"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      className="flex-1"
                    />
                    <Button 
                      onClick={handleTestCredentials} 
                      disabled={testing}
                      variant="outline"
                    >
                      {testing ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Testing...
                        </>
                      ) : (
                        <>
                          <Mail className="h-4 w-4 mr-2" />
                          Send Test Email
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                  <h4 className="font-medium text-blue-900">Setup Instructions</h4>
                  <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                    <li>Create an Azure App Registration in your Azure Portal</li>
                    <li>Grant "Mail.Send" API permission (Application type)</li>
                    <li>Grant admin consent for the permission</li>
                    <li>Create a client secret and copy the value</li>
                    <li>Enter all credentials above and save</li>
                    <li>Test the configuration using the test email feature</li>
                  </ol>
                  <p className="text-xs text-blue-700 mt-2">
                    See OFFICE365_EMAIL_SETUP.md for detailed instructions
                  </p>
                </div>
              </CardContent>
            </Card>
            </TabsContent>
          )}

          {hasAdminAccess && (
            <TabsContent value="sqlserver" className="space-y-6">
            <SqlServerConfig />
            </TabsContent>
          )}

          {hasAdminAccess && (
            <TabsContent value="apikeys" className="space-y-6">
              <ApiKeyManagement />
            </TabsContent>
          )}

          {hasAdminAccess && (
            <TabsContent value="company" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Bedrijfsinstellingen
                  </CardTitle>
                  <CardDescription>
                    Configureer instellingen specifiek voor uw bedrijf
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base flex items-center gap-2">
                        <XCircle className="h-4 w-4" />
                        Afkeuren knop tonen
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Wanneer uitgeschakeld, wordt de afkeuren knop niet getoond bij het verwerken van facturen
                      </p>
                    </div>
                    <Switch
                      checked={companySettings.showDeclineButton !== false}
                      onCheckedChange={async (checked) => {
                        setSavingCompanySettings(true);
                        const success = await updateCompanySettings({ showDeclineButton: checked });
                        setSavingCompanySettings(false);
                        if (success) {
                          toast({
                            title: "Opgeslagen",
                            description: `Afkeuren knop is nu ${checked ? 'zichtbaar' : 'verborgen'}`,
                          });
                        } else {
                          toast({
                            title: "Fout",
                            description: "Kon instelling niet opslaan",
                            variant: "destructive",
                          });
                        }
                      }}
                      disabled={savingCompanySettings}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>General Settings</CardTitle>
                <CardDescription>
                  System-wide configuration options
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base flex items-center gap-2">
                        <Moon className="h-4 w-4" />
                        Theme
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Choose between light, dark, or system theme. Current: {theme === "system" ? "System default" : theme.charAt(0).toUpperCase() + theme.slice(1)}
                      </p>
                    </div>
                    <ThemeToggle />
                  </div>

                  <div className="border-t pt-6 space-y-4">
                    <div className="space-y-0.5">
                      <Label className="text-base flex items-center gap-2">
                        <ImageIcon className="h-4 w-4" />
                        Organization Logo
                      </Label>
                      <p className="text-sm text-muted-foreground">
                        Upload your organization's logo to personalize the dashboard
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 p-4 border rounded-lg bg-muted/30">
                      <div className="flex items-center gap-4">
                        <img 
                          src={logoUrl || (theme === 'dark' ? defaultLogoWhite : defaultLogoBlack)} 
                          alt={logoUrl ? "Custom uploaded logo" : "Default Cimonline.eu logo"} 
                          className="h-16 max-w-[200px] w-auto object-contain"
                        />
                        <p className="text-sm text-muted-foreground">{logoUrl ? "Custom logo" : "Default logo (theme-aware)"}</p>
                      </div>
                      {logoUrl && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={handleDeleteLogo}
                          disabled={uploading}
                        >
                          {uploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            'Delete'
                          )}
                        </Button>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) setLogoFile(file);
                        }}
                        className="cursor-pointer"
                      />
                      <p className="text-xs text-muted-foreground">
                        Recommended: PNG or SVG format, max 2MB
                      </p>
                    </div>

                    <Button 
                      onClick={handleLogoUpload} 
                      disabled={!logoFile || uploading}
                      className="w-full"
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-2" />
                          Upload Logo
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Documentation Tab */}
          <TabsContent value="documentation" className="space-y-6">
            <UserDocumentation />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Settings;
