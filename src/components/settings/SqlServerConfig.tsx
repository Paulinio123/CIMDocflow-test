import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useCompany } from "@/hooks/useCompany";
import { supabase } from "@/integrations/supabase/client";
import { Database, Loader2, Plus, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SqlServerConfig {
  id: string;
  server: string;
  database_name: string;
  username: string;
  password: string;
  enabled: boolean;
}

interface WorkflowMapping {
  id: string;
  workflow_id: string;
  process_name: string;
  workflow_name?: string;
}

interface Workflow {
  id: string;
  name: string;
}

export const SqlServerConfig = () => {
  const { toast } = useToast();
  const { companyId } = useCompany();
  
  const [config, setConfig] = useState<SqlServerConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [server, setServer] = useState("");
  const [databaseName, setDatabaseName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [enabled, setEnabled] = useState(false);
  
  const [mappings, setMappings] = useState<WorkflowMapping[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>("");
  const [processId, setProcessId] = useState<string>("");
  const [addingMapping, setAddingMapping] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);

  useEffect(() => {
    if (companyId) {
      fetchConfig();
      fetchMappings();
      fetchWorkflows();
    }
  }, [companyId]);

  const fetchConfig = async () => {
    if (!companyId) return;
    
    try {
      const { data, error } = await supabase
        .from('sql_server_config')
        .select('*')
        .eq('company_id', companyId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setConfig(data);
        setServer(data.server);
        setDatabaseName(data.database_name);
        setUsername(data.username);
        setPassword(data.password);
        setEnabled(data.enabled ?? true);
      } else {
        // Reset fields if no config for this company
        setConfig(null);
        setServer("");
        setDatabaseName("");
        setUsername("");
        setPassword("");
        setEnabled(false);
      }
    } catch (error) {
      console.error('Error fetching SQL Server config:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMappings = async () => {
    try {
      const { data, error } = await supabase
        .from('workflow_process_mappings')
        .select(`
          *,
          workflows (
            name
          )
        `);

      if (error) throw error;

      const mappingsWithNames = (data || []).map((mapping: any) => ({
        ...mapping,
        workflow_name: mapping.workflows?.name
      }));
      
      setMappings(mappingsWithNames);
    } catch (error) {
      console.error('Error fetching mappings:', error);
    }
  };

  const fetchWorkflows = async () => {
    try {
      const { data, error } = await supabase
        .from('workflows')
        .select('id, name')
        .eq('is_active', true);

      if (error) throw error;
      setWorkflows(data || []);
    } catch (error) {
      console.error('Error fetching workflows:', error);
    }
  };

  const handleSaveConfig = async () => {
    if (!server || !databaseName || !username || !password) {
      toast({
        title: "Validation Error",
        description: "All connection fields are required",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const configData = {
        server,
        database_name: databaseName,
        username,
        password,
        enabled,
        company_id: companyId
      };

      if (config) {
        const { error } = await supabase
          .from('sql_server_config')
          .update(configData)
          .eq('id', config.id)
          .eq('company_id', companyId);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('sql_server_config')
          .insert(configData);
        
        if (error) throw error;
      }

      toast({
        title: "Success",
        description: "SQL Server configuration saved successfully",
      });
      
      fetchConfig();
    } catch (error: any) {
      console.error('Error saving config:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save configuration",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddMapping = async () => {
    if (!selectedWorkflow || !processId) {
      toast({
        title: "Validation Error",
        description: "Please select a workflow and enter a Process ID",
        variant: "destructive",
      });
      return;
    }

    setAddingMapping(true);
    try {
      const { error } = await supabase
        .from('workflow_process_mappings')
        .insert([{
          workflow_id: selectedWorkflow,
          process_name: processId,
          company_id: companyId
        }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Workflow mapping added successfully",
      });
      
      setSelectedWorkflow("");
      setProcessId("");
      fetchMappings();
    } catch (error: any) {
      console.error('Error adding mapping:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add mapping",
        variant: "destructive",
      });
    } finally {
      setAddingMapping(false);
    }
  };

  const handleDeleteMapping = async (id: string) => {
    try {
      const { error } = await supabase
        .from('workflow_process_mappings')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Mapping deleted successfully",
      });
      
      fetchMappings();
    } catch (error: any) {
      console.error('Error deleting mapping:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete mapping",
        variant: "destructive",
      });
    }
  };

  const handleTestConnection = async () => {
    if (!server || !databaseName || !username || !password) {
      toast({
        title: "Validation Error",
        description: "All connection fields are required to test",
        variant: "destructive",
      });
      return;
    }

    setTestingConnection(true);
    try {
      const { data, error } = await supabase.functions.invoke('test-sql-connection', {
        body: {
          server,
          database_name: databaseName,
          username,
          password
        }
      });

      if (error) throw error;

      if (data.success) {
        toast({
          title: "Connection Successful",
          description: data.message,
        });
      } else {
        toast({
          title: "Connection Failed",
          description: data.message || "Unable to connect to SQL Server",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      console.error('Error testing connection:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to test connection",
        variant: "destructive",
      });
    } finally {
      setTestingConnection(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const availableWorkflows = workflows.filter(
    w => !mappings.some(m => m.workflow_id === w.id)
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            SQL Server Connection
          </CardTitle>
          <CardDescription>
            Configure SQL Server database connection for automatic record insertion
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="server">Server</Label>
            <Input
              id="server"
              placeholder="e.g., SERVER\\INSTANCE"
              value={server}
              onChange={(e) => setServer(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              SQL Server instance name (e.g., SERVER\\INSTANCE)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="database">Database Name</Label>
            <Input
              id="database"
              placeholder="Glyder"
              value={databaseName}
              onChange={(e) => setDatabaseName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              placeholder="fs"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="space-y-0.5">
              <Label htmlFor="enabled">Enable Integration</Label>
              <p className="text-sm text-muted-foreground">
                Automatically insert records into SQL Server on export
              </p>
            </div>
            <Switch
              id="enabled"
              checked={enabled}
              onCheckedChange={setEnabled}
            />
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={handleTestConnection} 
              disabled={testingConnection || !server || !databaseName || !username || !password}
              variant="outline"
              className="flex-1"
            >
              {testingConnection ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                'Test Connection'
              )}
            </Button>
            <Button 
              onClick={handleSaveConfig} 
              disabled={saving}
              className="flex-1"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Configuration'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workflow Process ID Mappings</CardTitle>
          <CardDescription>
            Map workflows to SQL Server ProcessID values
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Workflow</Label>
              <Select value={selectedWorkflow} onValueChange={setSelectedWorkflow}>
                <SelectTrigger>
                  <SelectValue placeholder="Select workflow" />
                </SelectTrigger>
                <SelectContent>
                  {availableWorkflows.map((workflow) => (
                    <SelectItem key={workflow.id} value={workflow.id}>
                      {workflow.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="processId">Process ID</Label>
              <Input
                id="processId"
                type="number"
                placeholder="1"
                value={processId}
                onChange={(e) => setProcessId(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button 
                onClick={handleAddMapping} 
                disabled={addingMapping}
                className="w-full"
              >
                {addingMapping ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Add Mapping
              </Button>
            </div>
          </div>

          {mappings.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Workflow Name</TableHead>
                  <TableHead>Process ID</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mappings.map((mapping) => (
                  <TableRow key={mapping.id}>
                    <TableCell>{mapping.workflow_name}</TableCell>
                    <TableCell>{mapping.process_name}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteMapping(mapping.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No workflow mappings configured yet
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
