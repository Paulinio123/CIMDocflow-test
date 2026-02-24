import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Eye, FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InvoiceDetailView } from "@/components/InvoiceDetailView";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface Workflow {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

interface WorkflowTask {
  id: string;
  workflow_instance_id: string;
  step_id: string;
  assigned_user_id: string | null;
  assigned_department_id: string;
  status: string;
  action_taken?: string;
  comments?: string;
  expires_at: string;
  created_at: string;
  workflow_instances: {
    id: string;
    workflow_id: string;
    document_data: any;
    status: string;
    created_at: string;
    workflows: {
      name: string;
    };
  };
  departments?: {
    name: string;
  };
  workflow_steps?: {
    name: string;
    step_type: string;
    department_id: string;
  };
}

export default function AdminWorkflowManagement() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>("");
  const [tasks, setTasks] = useState<WorkflowTask[]>([]);
  const [selectedTask, setSelectedTask] = useState<WorkflowTask | null>(null);
  const [loading, setLoading] = useState(false);
  const [routingStuck, setRoutingStuck] = useState(false);

  useEffect(() => {
    loadWorkflows();
  }, []);

  useEffect(() => {
    if (selectedWorkflowId) {
      loadWorkflowTasks(selectedWorkflowId);
    }
  }, [selectedWorkflowId]);

  const loadWorkflows = async () => {
    try {
      const { data, error } = await supabase
        .from('workflows')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setWorkflows(data || []);
    } catch (error) {
      console.error('Error loading workflows:', error);
      toast({
        title: "Error",
        description: "Failed to load workflows",
        variant: "destructive",
      });
    }
  };

  const loadWorkflowTasks = async (workflowId: string) => {
    setLoading(true);
    try {
      // Only fetch pending/in_progress tasks to show each invoice once at its current step
      const { data, error } = await supabase
        .from('workflow_tasks')
        .select(`
          *,
          workflow_instances!inner(
            id,
            workflow_id,
            document_data,
            status,
            created_at,
            workflows!inner(name)
          ),
          departments!inner(name)
        `)
        .eq('workflow_instances.workflow_id', workflowId)
        .in('status', ['pending', 'in_progress'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      console.error('Error loading workflow tasks:', error);
      toast({
        title: "Error",
        description: "Failed to load workflow tasks",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTaskUpdate = () => {
    if (selectedWorkflowId) {
      loadWorkflowTasks(selectedWorkflowId);
    }
    setSelectedTask(null);
  };

  const handleRowClick = (task: WorkflowTask, event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    if (target.closest('button')) {
      return;
    }
    setSelectedTask(task);
  };

  const getFieldValue = (documentData: any, fieldName: string): string => {
    if (!documentData) return 'N/A';
    
    // Field mappings: display name -> possible field names in data
    const fieldMappings: Record<string, string[]> = {
      'FileName': ['fileName', 'FileName', 'file_name', 'unique_id'],
      'Crediteur naam': ['MetaData08', 'Crediteur naam', 'supplier_name', 'Leverancier'],
      'Factuurnummer': ['invoice_number', 'Factuurnummer', 'MetaData04'],
      'Factuurbedrag': ['total_amount', 'Factuurbedrag', 'MetaData06', 'Totaal'],
      'BTW bedrag': ['tax_amount', 'BTW bedrag', 'vat_amount'],
      'Netto bedrag': ['tax_base', 'Netto bedrag', 'net_amount'],
      'Factuurdatum WF': ['invoice_date', 'Factuurdatum WF', 'Datum', 'MetaData05'],
      'Vervaldatum': ['due_date', 'Vervaldatum', 'MetaData09'],
      'WF_Functie': ['workflow_function', 'WF_Functie', 'WF_gebruiker', 'MetaData13'],
    };
    
    const alternatives = fieldMappings[fieldName] || [fieldName];
    
    for (const alt of alternatives) {
      // Check in fields array first
      if (documentData.fields && Array.isArray(documentData.fields)) {
        const field = documentData.fields.find((f: any) => f.name === alt);
        if (field?.value) return field.value;
      }
      // Check at root level
      if (documentData[alt] !== undefined && documentData[alt] !== null && documentData[alt] !== '') {
        return String(documentData[alt]);
      }
    }
    
    return 'N/A';
  };

  const handleRouteStuckWorkflows = async () => {
    setRoutingStuck(true);
    try {
      const { data, error } = await supabase.functions.invoke('route-stuck-workflows');

      if (error) throw error;

      toast({
        title: "Success",
        description: data.message || `Routed ${data.routed} stuck workflows`,
      });

      // Reload tasks if we have a workflow selected
      if (selectedWorkflowId) {
        await loadWorkflowTasks(selectedWorkflowId);
      }
    } catch (error) {
      console.error('Error routing stuck workflows:', error);
      toast({
        title: "Error",
        description: "Failed to route stuck workflows",
        variant: "destructive",
      });
    } finally {
      setRoutingStuck(false);
    }
  };

  const getStatusBadge = (status: string, actionTaken?: string) => {
    if (status === 'completed') {
      if (actionTaken === 'approve') {
        return <Badge className="bg-green-500 hover:bg-green-600">Approved</Badge>;
      }
      if (actionTaken === 'decline') {
        return <Badge className="bg-red-500 hover:bg-red-600">Declined</Badge>;
      }
      if (actionTaken === 'request_advice') {
        return <Badge className="bg-yellow-500 hover:bg-yellow-600">Advice Requested</Badge>;
      }
      return <Badge className="bg-blue-500 hover:bg-blue-600">Completed</Badge>;
    }
    if (status === 'pending') {
      return <Badge variant="outline" className="border-yellow-500 text-yellow-600">Pending</Badge>;
    }
    return <Badge variant="secondary">{status}</Badge>;
  };

  if (selectedTask) {
    return (
      <InvoiceDetailView
        task={selectedTask}
        onBack={() => setSelectedTask(null)}
        onTaskUpdate={handleTaskUpdate}
        adminMode={true}
      />
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Admin Workflow Management
              </CardTitle>
              <CardDescription>
                View and manage all documents across workflows
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="workflow">Select Workflow</Label>
              <Select value={selectedWorkflowId} onValueChange={setSelectedWorkflowId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a workflow to view documents" />
                </SelectTrigger>
                <SelectContent>
                  {workflows.map((workflow) => (
                    <SelectItem key={workflow.id} value={workflow.id}>
                      {workflow.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={handleRouteStuckWorkflows}
              disabled={routingStuck}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${routingStuck ? 'animate-spin' : ''}`} />
              {routingStuck ? 'Routing...' : 'Route Stuck Documents'}
            </Button>
          </div>

          {selectedWorkflowId && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Documents</h3>
                <Badge variant="outline">{tasks.length} total</Badge>
              </div>

              {loading ? (
                <div className="text-center py-8">Loading documents...</div>
              ) : tasks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No documents found for this workflow
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-3 text-sm font-medium">Document</th>
                        <th className="text-left p-3 text-sm font-medium">Department</th>
                        <th className="text-left p-3 text-sm font-medium">Crediteur</th>
                        <th className="text-left p-3 text-sm font-medium">Factuurnummer</th>
                        <th className="text-left p-3 text-sm font-medium">Factuurbedrag</th>
                        <th className="text-left p-3 text-sm font-medium">BTW bedrag</th>
                        <th className="text-left p-3 text-sm font-medium">Netto bedrag</th>
                        <th className="text-left p-3 text-sm font-medium">Factuurdatum</th>
                        <th className="text-left p-3 text-sm font-medium">Vervaldatum</th>
                        <th className="text-left p-3 text-sm font-medium">WF_Functie</th>
                        <th className="text-left p-3 text-sm font-medium">Expires</th>
                        <th className="text-left p-3 text-sm font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tasks.map((task) => (
                        <tr
                          key={task.id}
                          className="border-b hover:bg-muted/50 transition-colors cursor-pointer"
                          onClick={(e) => handleRowClick(task, e)}
                        >
                          <td className="p-3 text-sm">
                            {getFieldValue(task.workflow_instances?.document_data, 'FileName')}
                          </td>
                          <td className="p-3 text-sm font-medium text-primary">
                            {task.departments?.name}
                          </td>
                          <td className="p-3 text-sm">
                            {getFieldValue(task.workflow_instances?.document_data, 'Crediteur naam')}
                          </td>
                          <td className="p-3 text-sm">
                            {getFieldValue(task.workflow_instances?.document_data, 'Factuurnummer')}
                          </td>
                          <td className="p-3 text-sm">
                            €{getFieldValue(task.workflow_instances?.document_data, 'Factuurbedrag')}
                          </td>
                          <td className="p-3 text-sm">
                            €{getFieldValue(task.workflow_instances?.document_data, 'BTW bedrag')}
                          </td>
                          <td className="p-3 text-sm">
                            €{getFieldValue(task.workflow_instances?.document_data, 'Netto bedrag')}
                          </td>
                          <td className="p-3 text-sm">
                            {getFieldValue(task.workflow_instances?.document_data, 'Factuurdatum WF')}
                          </td>
                          <td className="p-3 text-sm">
                            {getFieldValue(task.workflow_instances?.document_data, 'Vervaldatum')}
                          </td>
                          <td className="p-3 text-sm">
                            {getFieldValue(task.workflow_instances?.document_data, 'WF_Functie')}
                          </td>
                          <td className="p-3 text-sm">
                            {format(new Date(task.expires_at), 'dd-MM-yyyy')}
                          </td>
                          <td className="p-3">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSelectedTask(task)}
                              className="h-8 w-8 p-0"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
