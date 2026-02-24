import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminRole } from "@/hooks/useAdminRole";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { taskService, TaskWithDetails } from "@/services/tasks";
import { workflowService } from "@/services/workflows";
import { departmentService } from "@/services/departments";
import { useToast } from "@/hooks/use-toast";
import { FileText, Calendar, User, CheckCircle, XCircle, Clock, Eye, Home, Trash2, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { InvoiceDetailView } from "./InvoiceDetailView";
import { Checkbox } from "@/components/ui/checkbox";
import { useWorkflowEngine } from "@/hooks/useWorkflowEngine";

interface Workflow {
  id: string;
  name: string;
  description?: string;
}

// Extended interface to match what InvoiceDetailView expects
interface MyTasksWorkflowTask extends TaskWithDetails {
  workflow_instances?: {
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
}

interface MyTasksProps {
  onBackToDashboard?: () => void;
  defaultWorkflowId?: string;
}

export const MyTasks = ({ onBackToDashboard, defaultWorkflowId }: MyTasksProps) => {
  const { user } = useAuth();
  const { isAdmin } = useAdminRole();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>("");
  const [selectedWorkflowData, setSelectedWorkflowData] = useState<any>(null);
  const [tasks, setTasks] = useState<MyTasksWorkflowTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<MyTasksWorkflowTask | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [bulkApproving, setBulkApproving] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const { completeTask } = useWorkflowEngine();

  // Scroll synchronization for always-visible bottom scrollbar
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const bottomScrollRef = useRef<HTMLDivElement>(null);
  const [tableScrollWidth, setTableScrollWidth] = useState(0);

  useEffect(() => {
    loadWorkflows();
  }, []);

  // Sync scroll positions and measure table width whenever tasks change
  useEffect(() => {
    const container = tableScrollRef.current;
    const bottom = bottomScrollRef.current;
    if (!container || !bottom) return;

    const updateWidth = () => {
      const innerTable = container.querySelector('table') as HTMLElement | null;
      if (innerTable) setTableScrollWidth(innerTable.scrollWidth);
    };

    const syncBottom = () => { bottom.scrollLeft = container.scrollLeft; };
    const syncTop = () => { container.scrollLeft = bottom.scrollLeft; };

    container.addEventListener('scroll', syncBottom);
    bottom.addEventListener('scroll', syncTop);
    updateWidth();
    window.addEventListener('resize', updateWidth);

    return () => {
      container.removeEventListener('scroll', syncBottom);
      bottom.removeEventListener('scroll', syncTop);
      window.removeEventListener('resize', updateWidth);
    };
  }, [tasks]);
  useEffect(() => {
    if (selectedWorkflow) {
      loadTasks();
    }
  }, [selectedWorkflow]);

  const loadWorkflows = async () => {
    if (!user) return;
    
    try {
      const workflows = await workflowService.getActiveWorkflows();
      setWorkflows(workflows);
      
      // Auto-select: use defaultWorkflowId if provided, otherwise find first with tasks
      if (workflows.length > 0 && !selectedWorkflow) {
        if (defaultWorkflowId && workflows.some(w => w.id === defaultWorkflowId)) {
          setSelectedWorkflow(defaultWorkflowId);
        } else {
        // Get user's departments first
        const userDepartments = await departmentService.getUserDepartments(user.id);
        const departmentIds = userDepartments.map(ud => ud.department_id);
        
        if (departmentIds.length > 0) {
          // Check each workflow for pending tasks
          let workflowWithTasks: string | null = null;
          
          for (const workflow of workflows) {
            try {
              const allTasks = await taskService.getTasksByWorkflow(workflow.id);
              const hasPendingTasks = allTasks.some(task => 
                departmentIds.includes(task.assigned_department_id) && 
                task.status === 'pending'
              );
              
              if (hasPendingTasks) {
                workflowWithTasks = workflow.id;
                break;
              }
            } catch (error) {
              console.error(`Error checking tasks for workflow ${workflow.id}:`, error);
            }
          }
          
          // Select workflow with tasks, or fall back to first workflow
          setSelectedWorkflow(workflowWithTasks || workflows[0].id);
        } else {
          // No departments assigned, just select first workflow
          setSelectedWorkflow(workflows[0].id);
        }
        }
      }
    } catch (error) {
      console.error('Error loading workflows:', error);
      toast({
        title: "Error",
        description: "Failed to load workflows",
        variant: "destructive",
      });
    }
  };

  const loadTasks = async () => {
    if (!user || !selectedWorkflow) return;

    setLoading(true);
    try {
      // Load the selected workflow data
      const workflow = await workflowService.getWorkflowById(selectedWorkflow);
      setSelectedWorkflowData(workflow);

      // Get user's departments
      const userDepartments = await departmentService.getUserDepartments(user.id);
      const departmentIds = userDepartments.map(ud => ud.department_id);

      if (departmentIds.length === 0) {
        setTasks([]);
        return;
      }

      // Get tasks for user's departments in the selected workflow
      const allTasks = await taskService.getTasksByWorkflow(selectedWorkflow);
      
      // Filter tasks to only show pending tasks for user's departments
      const filteredTasks = allTasks.filter(task => 
        departmentIds.includes(task.assigned_department_id) && 
        task.status === 'pending'
      );
      
      setTasks(filteredTasks);
    } catch (error) {
      console.error('Error loading tasks:', error);
      toast({
        title: "Error",
        description: "Failed to load tasks",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string, actionTaken?: string) => {
    if (actionTaken === 'approve') {
      return <Badge className="bg-green-100 text-green-800 border-green-200">Approved</Badge>;
    }
    if (actionTaken === 'decline') {
      return <Badge className="bg-red-100 text-red-800 border-red-200">Declined</Badge>;
    }
    if (status === 'pending') {
      return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Pending</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  // Field name mappings: Display name -> Alternative field names (including parsed names)
  const fieldMappings: Record<string, string[]> = {
    'Factuurnummer': ['InvoiceNumber', 'ID', 'invoice_number', 'Factuurnummer'],
    'Factuurdatum WF': ['InvoiceDate', 'IssueDate', 'Datum', 'invoice_date', 'Factuurdatum WF', 'Factuurdatum'],
    'Factuurbedrag': ['PayableAmount', 'TaxInclusiveAmount', 'TotalInvoiceAmount', 'Totaal', 'total_amount', 'Bruto bedrag'],
    'Netto bedrag': ['TaxExclusiveAmount', 'LineExtensionAmount', 'TotalNetLineAmount', 'net_amount', 'Netto bedrag'],
    'BTW bedrag': ['TaxAmount', 'VATAmount', 'tax_amount', 'BTW bedrag', 'BTW Bedrag'],
    'Crediteur naam': ['SupplierName', 'AccountingSupplierParty', 'supplier_name', 'Crediteur naam', 'MetaData08', 'sub_archive', 'Leverancier'],
    'Crediteur code': ['SupplierVAT', 'SupplierVATNumber', 'supplier_code', 'CrediteurNummer', 'creditor_number', 'MetaData07', 'Crediteur code'],
    'Valuta': ['Currency', 'DocumentCurrencyCode', 'ValutaCode', 'currency'],
    'Vervaldatum': ['DueDate', 'VervalDatum', 'due_date', 'Vervaldatum WF'],
    'Leverdatum': ['DeliveryDate', 'ActualDeliveryDate'],
    'IBAN': ['IBAN', 'PayeeFinancialAccount'],
    'FileName': ['fileName', 'filename'],
    'Klant naam': ['CustomerName', 'customer_name'],
    'WF_Functie': ['Glyder_WFFunction', 'WFFunction', 'WF_Functie', 'workflow_function'],
    'Opmerking': ['description', 'Omschrijving', 'Opmerkingen', 'text_lines', 'Notes', 'Remark'],
    'Grootboeknummer': ['gl_account', 'Grootboek', 'Grootboeknummer', 'LedgerNumber', 'GeneralLedger'],
  };

  const getFieldValue = (documentData: any, fieldName: string): string => {
    if (!documentData) return '';
    
    // First check fields array
    if (documentData.fields) {
      // Try exact match first
      const field = documentData.fields.find((f: any) => f.name === fieldName);
      if (field?.value) return field.value;
      
      // Try alternative field names
      const alternatives = fieldMappings[fieldName] || [];
      for (const alt of alternatives) {
        const altField = documentData.fields.find((f: any) => f.name === alt);
        if (altField?.value) return altField.value;
      }
    }
    
    // Also check direct document_data properties (for API imports)
    const directMappings: Record<string, string[]> = {
      'Factuurnummer': ['invoice_number'],
      'Factuurdatum WF': ['invoice_date'],
      'Factuurbedrag': ['total_amount'],
      'Crediteur naam': ['supplier_name'],
      'FileName': ['fileName', 'filename'],
    };
    
    const directProps = directMappings[fieldName] || [];
    for (const prop of directProps) {
      if (documentData[prop]) return documentData[prop];
    }
    
    return '';
  };

  const handleDeleteDocument = async (task: MyTasksWorkflowTask) => {
    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can delete documents",
        variant: "destructive",
      });
      return;
    }

    if (!confirm("Are you sure you want to delete this document? This action cannot be undone.")) {
      return;
    }

    try {
      // Delete the workflow instance (will cascade delete tasks)
      await taskService.deleteWorkflowInstance(task.workflow_instance_id);

      toast({
        title: "Success",
        description: "Document deleted successfully",
      });

      // Reload tasks to update the list
      loadTasks();
    } catch (error) {
      console.error('Error deleting document:', error);
      toast({
        title: "Error",
        description: "Failed to delete document",
        variant: "destructive",
      });
    }
  };

  const handleTaskUpdate = async () => {
    const currentTaskId = selectedInvoice?.id;
    
    // Wait for fresh data before deciding next task
    try {
      if (!user || !selectedWorkflow) return;
      
      setLoading(true);
      const workflow = await workflowService.getWorkflowById(selectedWorkflow);
      setSelectedWorkflowData(workflow);
      
      const userDepartments = await departmentService.getUserDepartments(user.id);
      const departmentIds = userDepartments.map(ud => ud.department_id);
      
      const allTasks = await taskService.getTasksByWorkflow(selectedWorkflow);
      const filteredTasks = allTasks.filter(task => 
        departmentIds.includes(task.assigned_department_id) && 
        task.status === 'pending'
      );
      
      setTasks(filteredTasks);
      
      // Find next pending task from fresh data
      const remainingTasks = filteredTasks.filter(t => t.id !== currentTaskId);
      if (remainingTasks.length > 0) {
        setSelectedInvoice(remainingTasks[0]);
      } else {
        setSelectedInvoice(null);
      }
    } catch (error) {
      console.error('Error refreshing tasks:', error);
      setSelectedInvoice(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRowClick = (task: MyTasksWorkflowTask, event: React.MouseEvent) => {
    // Don't trigger if clicking on action buttons or checkbox
    const target = event.target as HTMLElement;
    if (target.closest('button') || target.closest('[role="checkbox"]')) {
      return;
    }
    setSelectedInvoice(task);
  };

  const isTaskInFallbackStep = (task: MyTasksWorkflowTask) => {
    if (!selectedWorkflowData?.fallback_step_id) return false;
    return task.step_id === selectedWorkflowData.fallback_step_id;
  };

  const toggleTaskSelection = (taskId: string) => {
    setSelectedTaskIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = () => {
    const selectableTasks = tasks.filter(t => !isTaskInFallbackStep(t));
    if (selectedTaskIds.size === selectableTasks.length && selectableTasks.length > 0) {
      setSelectedTaskIds(new Set());
    } else {
      setSelectedTaskIds(new Set(selectableTasks.map(t => t.id)));
    }
  };

  const handleBulkApprove = async () => {
    if (selectedTaskIds.size === 0) return;

    setBulkApproving(true);
    try {
      const taskIds = Array.from(selectedTaskIds);
      const promises = taskIds.map(taskId => completeTask(taskId, 'approve', ''));
      
      await Promise.all(promises);
      
      toast({
        title: "Success",
        description: `${taskIds.length} invoice(s) approved successfully`,
      });
      
      setSelectedTaskIds(new Set());
      loadTasks();
    } catch (error) {
      console.error('Error bulk approving:', error);
      toast({
        title: "Error",
        description: "Failed to approve some invoices",
        variant: "destructive",
      });
    } finally {
      setBulkApproving(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedTaskIds.size === 0) return;

    if (!isAdmin) {
      toast({
        title: "Access Denied",
        description: "Only administrators can delete documents",
        variant: "destructive",
      });
      return;
    }

    if (!confirm(`Are you sure you want to delete ${selectedTaskIds.size} document(s)? This action cannot be undone.`)) {
      return;
    }

    setBulkDeleting(true);
    try {
      const selectedTasks = tasks.filter(t => selectedTaskIds.has(t.id));
      const promises = selectedTasks.map(task => 
        taskService.deleteWorkflowInstance(task.workflow_instance_id)
      );
      
      await Promise.all(promises);
      
      toast({
        title: "Success",
        description: `${selectedTaskIds.size} document(s) deleted successfully`,
      });
      
      setSelectedTaskIds(new Set());
      loadTasks();
    } catch (error) {
      console.error('Error bulk deleting:', error);
      toast({
        title: "Error",
        description: "Failed to delete some documents",
        variant: "destructive",
      });
    } finally {
      setBulkDeleting(false);
    }
  };

  if (selectedInvoice) {
    // Convert to the format expected by InvoiceDetailView
    const legacyTask = {
      ...selectedInvoice,
      status: selectedInvoice.status || 'pending',
      workflow_instances: {
        id: selectedInvoice.workflow_instance_id,
        workflow_id: selectedInvoice.workflow_instance?.workflow_id || '',
        document_data: selectedInvoice.workflow_instance?.document_data,
        status: selectedInvoice.workflow_instance?.status || 'active',
        created_at: selectedInvoice.workflow_instance?.created_at || selectedInvoice.created_at,
        workflows: {
          name: 'Unknown' // Will need to be fetched separately if needed
        }
      },
      departments: {
        name: selectedInvoice.assigned_department?.name || 'Unknown'
      }
    };

    return (
      <InvoiceDetailView 
        task={legacyTask}
        onBack={() => setSelectedInvoice(null)}
        onTaskUpdate={handleTaskUpdate}
      />
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <Card>
        <CardHeader className="p-4 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <FileText className="h-5 w-5" />
                My Tasks
              </CardTitle>
              <CardDescription className="text-sm">
                Review and approve invoices assigned to your departments
              </CardDescription>
            </div>
            {onBackToDashboard && (
              <Button
                variant="outline"
                onClick={onBackToDashboard}
                className="flex items-center gap-2"
              >
                <Home className="h-4 w-4" />
                <span>Terug naar Dashboard</span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-4 md:p-6 pt-0">
          <div className="space-y-2">
            <Label htmlFor="workflow">Select Workflow</Label>
            <Select value={selectedWorkflow} onValueChange={setSelectedWorkflow}>
              <SelectTrigger>
                <SelectValue placeholder="Choose a workflow to view tasks" />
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

          {selectedWorkflow && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="text-base md:text-lg font-semibold">Invoice Tasks</h3>
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                  <Badge variant="outline">{tasks.length} tasks</Badge>
                  {selectedTaskIds.size > 0 && (
                    <>
                      <Button
                        onClick={handleBulkApprove}
                        disabled={bulkApproving || bulkDeleting}
                        className="flex items-center gap-2"
                        size="sm"
                      >
                        <Check className="h-4 w-4" />
                        <span className="hidden sm:inline">Approve Selected ({selectedTaskIds.size})</span>
                        <span className="sm:hidden">Approve ({selectedTaskIds.size})</span>
                      </Button>
                      {isAdmin && (
                        <Button
                          onClick={handleBulkDelete}
                          disabled={bulkApproving || bulkDeleting}
                          variant="destructive"
                          className="flex items-center gap-2"
                          size="sm"
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="hidden sm:inline">Delete Selected ({selectedTaskIds.size})</span>
                          <span className="sm:hidden">Delete ({selectedTaskIds.size})</span>
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8">Loading tasks...</div>
              ) : tasks.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No tasks found for this workflow
                </div>
              ) : (
                <>
                <div 
                  className="relative max-w-full overflow-auto border rounded-lg max-h-[70vh]"
                  ref={tableScrollRef}
                  style={{
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'rgb(203 213 225) rgb(241 245 249)',
                    scrollbarGutter: 'stable both-edges'
                  }}
                >
                  <style dangerouslySetInnerHTML={{__html: `
                    .relative.max-w-full::-webkit-scrollbar {
                      height: 12px;
                      width: 12px;
                    }
                    .relative.max-w-full::-webkit-scrollbar-track {
                      background: rgb(241 245 249);
                    }
                    .relative.max-w-full::-webkit-scrollbar-thumb {
                      background: rgb(203 213 225);
                      border-radius: 6px;
                    }
                    .relative.max-w-full::-webkit-scrollbar-thumb:hover {
                      background: rgb(148 163 184);
                    }
                  `}} />
                  <table className="w-full min-w-[1400px] whitespace-nowrap">
                    <thead className="sticky top-0 z-10 bg-background shadow-sm">
                      <tr className="border-b bg-muted/50">
                        <th className="p-3 bg-muted/50">
                          <Checkbox
                            checked={tasks.filter(t => !isTaskInFallbackStep(t)).length > 0 && 
                                     selectedTaskIds.size === tasks.filter(t => !isTaskInFallbackStep(t)).length}
                            onCheckedChange={toggleSelectAll}
                          />
                        </th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Document</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Department</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Crediteur</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Factuurnummer</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Grootboeknr.</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Opmerking</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Factuurbedrag</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">BTW bedrag</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Netto bedrag</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Factuurdatum</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Vervaldatum</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">WF_Functie</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Status</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Expires</th>
                        <th className="text-left p-3 text-sm font-medium bg-muted/50">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                       {tasks.map((task) => (
                         <tr 
                           key={task.id} 
                           className={`border-b hover:bg-muted/50 transition-colors cursor-pointer ${
                             selectedTaskIds.has(task.id) ? 'bg-muted/30' : ''
                           }`}
                           onClick={(e) => handleRowClick(task, e)}
                         >
                           <td className="p-3">
                             {!isTaskInFallbackStep(task) ? (
                               <Checkbox
                                 checked={selectedTaskIds.has(task.id)}
                                 onCheckedChange={() => toggleTaskSelection(task.id)}
                               />
                             ) : (
                               <span className="text-xs text-muted-foreground">-</span>
                             )}
                           </td>
                           <td className="p-3 text-sm">
                             {getFieldValue(task.workflow_instance?.document_data, 'FileName')}
                           </td>
                           <td className="p-3 text-sm font-medium text-primary">
                             {task.assigned_department?.name}
                           </td>
                           <td className="p-3 text-sm">
                             {getFieldValue(task.workflow_instance?.document_data, 'Crediteur naam')}
                           </td>
                           <td className="p-3 text-sm">
                             {getFieldValue(task.workflow_instance?.document_data, 'Factuurnummer')}
                           </td>
                           <td className="p-3 text-sm">
                             {getFieldValue(task.workflow_instance?.document_data, 'Grootboeknummer')}
                           </td>
                           <td className="p-3 text-sm max-w-[150px] truncate" title={getFieldValue(task.workflow_instance?.document_data, 'Opmerking')}>
                             {getFieldValue(task.workflow_instance?.document_data, 'Opmerking')}
                           </td>
                           <td className="p-3 text-sm">
                             €{getFieldValue(task.workflow_instance?.document_data, 'Factuurbedrag')}
                           </td>
                           <td className="p-3 text-sm">
                             €{getFieldValue(task.workflow_instance?.document_data, 'BTW bedrag')}
                           </td>
                           <td className="p-3 text-sm">
                             €{getFieldValue(task.workflow_instance?.document_data, 'Netto bedrag')}
                           </td>
                           <td className="p-3 text-sm">
                             {getFieldValue(task.workflow_instance?.document_data, 'Factuurdatum WF')}
                           </td>
                           <td className="p-3 text-sm">
                             {getFieldValue(task.workflow_instance?.document_data, 'Vervaldatum')}
                           </td>
                           <td className="p-3 text-sm">
                             {getFieldValue(task.workflow_instance?.document_data, 'WF_Functie')}
                           </td>
                          <td className="p-3">
                            {getStatusBadge(task.status, task.action_taken)}
                          </td>
                          <td className="p-3 text-sm">
                            {format(new Date(task.expires_at), 'dd-MM-yyyy')}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedInvoice(task)}
                                className="h-8 w-8 p-0"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              {isAdmin && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDeleteDocument(task)}
                                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-2 h-4 overflow-x-auto rounded bg-muted/40" ref={bottomScrollRef}>
                  <div style={{ width: tableScrollWidth, height: 8 }} />
                </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};