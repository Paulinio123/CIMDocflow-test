import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/hooks/useCompany";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Key, Copy, Trash2, Plus, Eye, EyeOff, RefreshCw } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ApiKey {
  id: string;
  api_key: string;
  name: string;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
}

export const ApiKeyManagement = () => {
  const { companyId, company } = useCompany();
  const { toast } = useToast();
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedKey, setSelectedKey] = useState<ApiKey | null>(null);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (companyId) {
      fetchApiKeys();
    }
  }, [companyId]);

  const fetchApiKeys = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('company_api_keys')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setApiKeys(data || []);
    } catch (error) {
      console.error('Error fetching API keys:', error);
      toast({
        title: "Fout",
        description: "Kon API keys niet ophalen",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createApiKey = async () => {
    if (!newKeyName.trim()) {
      toast({
        title: "Fout",
        description: "Voer een naam in voor de API key",
        variant: "destructive",
      });
      return;
    }

    try {
      setActionLoading(true);

      // Generate API key using database function
      const { data: keyData, error: keyError } = await supabase
        .rpc('generate_api_key');

      if (keyError) throw keyError;

      const apiKey = keyData as string;

      // Insert new API key
      const { data, error } = await supabase
        .from('company_api_keys')
        .insert({
          company_id: companyId,
          api_key: apiKey,
          name: newKeyName.trim(),
          is_active: true
        })
        .select()
        .single();

      if (error) throw error;

      setNewKeyValue(apiKey);
      setApiKeys(prev => [data, ...prev]);
      
      toast({
        title: "API key aangemaakt",
        description: "Kopieer de key nu - deze wordt maar één keer getoond!",
      });
    } catch (error) {
      console.error('Error creating API key:', error);
      toast({
        title: "Fout",
        description: "Kon API key niet aanmaken",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const toggleKeyActive = async (key: ApiKey) => {
    try {
      const { error } = await supabase
        .from('company_api_keys')
        .update({ is_active: !key.is_active })
        .eq('id', key.id);

      if (error) throw error;

      setApiKeys(prev => prev.map(k => 
        k.id === key.id ? { ...k, is_active: !k.is_active } : k
      ));

      toast({
        title: key.is_active ? "API key gedeactiveerd" : "API key geactiveerd",
      });
    } catch (error) {
      console.error('Error toggling API key:', error);
      toast({
        title: "Fout",
        description: "Kon status niet wijzigen",
        variant: "destructive",
      });
    }
  };

  const deleteApiKey = async () => {
    if (!selectedKey) return;

    try {
      setActionLoading(true);
      const { error } = await supabase
        .from('company_api_keys')
        .delete()
        .eq('id', selectedKey.id);

      if (error) throw error;

      setApiKeys(prev => prev.filter(k => k.id !== selectedKey.id));
      setDeleteDialogOpen(false);
      setSelectedKey(null);

      toast({
        title: "API key verwijderd",
      });
    } catch (error) {
      console.error('Error deleting API key:', error);
      toast({
        title: "Fout",
        description: "Kon API key niet verwijderen",
        variant: "destructive",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Gekopieerd naar klembord",
    });
  };

  const toggleKeyVisibility = (keyId: string) => {
    setVisibleKeys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(keyId)) {
        newSet.delete(keyId);
      } else {
        newSet.add(keyId);
      }
      return newSet;
    });
  };

  const maskApiKey = (key: string) => {
    return key.substring(0, 7) + '•'.repeat(20) + key.substring(key.length - 4);
  };

  const closeCreateDialog = () => {
    setCreateDialogOpen(false);
    setNewKeyName("");
    setNewKeyValue(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                API Keys
              </CardTitle>
              <CardDescription>
                Beheer API keys voor automatische document import vanaf externe servers
              </CardDescription>
            </div>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Nieuwe API Key
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Nieuwe API Key aanmaken</DialogTitle>
                  <DialogDescription>
                    Maak een nieuwe API key aan voor {company?.name}. De key wordt maar één keer getoond.
                  </DialogDescription>
                </DialogHeader>
                
                {!newKeyValue ? (
                  <>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="keyName">Naam</Label>
                        <Input
                          id="keyName"
                          placeholder="bijv. Productie Server"
                          value={newKeyName}
                          onChange={(e) => setNewKeyName(e.target.value)}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={closeCreateDialog}>
                        Annuleren
                      </Button>
                      <Button onClick={createApiKey} disabled={actionLoading}>
                        {actionLoading ? "Aanmaken..." : "Aanmaken"}
                      </Button>
                    </DialogFooter>
                  </>
                ) : (
                  <>
                    <div className="space-y-4 py-4">
                      <div className="p-4 bg-muted rounded-lg">
                        <Label className="text-sm text-muted-foreground">Je nieuwe API key:</Label>
                        <div className="flex items-center gap-2 mt-2">
                          <code className="flex-1 text-sm font-mono bg-background p-2 rounded border break-all">
                            {newKeyValue}
                          </code>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => copyToClipboard(newKeyValue)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-destructive font-medium">
                        ⚠️ Kopieer deze key nu! Deze wordt maar één keer getoond.
                      </p>
                    </div>
                    <DialogFooter>
                      <Button onClick={closeCreateDialog}>Sluiten</Button>
                    </DialogFooter>
                  </>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {apiKeys.length === 0 ? (
            <div className="text-center py-12">
              <Key className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Nog geen API keys aangemaakt</p>
              <p className="text-sm text-muted-foreground mt-2">
                Maak een API key aan om documenten te kunnen importeren via de API
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Naam</TableHead>
                  <TableHead>API Key</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Laatst gebruikt</TableHead>
                  <TableHead>Aangemaakt</TableHead>
                  <TableHead>Acties</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apiKeys.map((key) => (
                  <TableRow key={key.id}>
                    <TableCell className="font-medium">{key.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="text-xs font-mono bg-muted px-2 py-1 rounded">
                          {visibleKeys.has(key.id) ? key.api_key : maskApiKey(key.api_key)}
                        </code>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => toggleKeyVisibility(key.id)}
                        >
                          {visibleKeys.has(key.id) ? (
                            <EyeOff className="h-3 w-3" />
                          ) : (
                            <Eye className="h-3 w-3" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => copyToClipboard(key.api_key)}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={key.is_active ? "default" : "secondary"}
                        className="cursor-pointer"
                        onClick={() => toggleKeyActive(key)}
                      >
                        {key.is_active ? "Actief" : "Inactief"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {key.last_used_at
                        ? new Date(key.last_used_at).toLocaleString('nl-NL')
                        : "Nooit"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(key.created_at).toLocaleDateString('nl-NL')}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          setSelectedKey(key);
                          setDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* API Usage Info */}
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h4 className="font-medium mb-2">API Endpoint</h4>
            <code className="text-sm bg-background p-2 rounded border block">
              POST https://zlfrslthrfhvmuletyil.supabase.co/functions/v1/document-import
            </code>
            <h4 className="font-medium mt-4 mb-2">Headers</h4>
            <code className="text-sm bg-background p-2 rounded border block">
              X-API-Key: dk_your_api_key_here
            </code>
            <h4 className="font-medium mt-4 mb-2">Request Body (JSON)</h4>
            <pre className="text-xs bg-background p-2 rounded border overflow-x-auto">
{`{
  "workflow_name": "Facturen",
  "files": [
    {
      "filename": "factuur.pdf",
      "content": "base64_encoded_content",
      "mimeType": "application/pdf"
    }
  ]
}`}
            </pre>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>API key verwijderen?</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je de API key "{selectedKey?.name}" wilt verwijderen? 
              Services die deze key gebruiken zullen niet meer kunnen importeren.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteApiKey}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={actionLoading}
            >
              {actionLoading ? "Verwijderen..." : "Verwijderen"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
