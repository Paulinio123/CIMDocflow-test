import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useWorkflowEngine } from "@/hooks/useWorkflowEngine";
import { useCompany } from "@/hooks/useCompany";
import { useCompanySettings } from "@/hooks/useCompanySettings";
import { ArrowLeft, CheckCircle, XCircle, MessageSquare, FileText, Clock, User, Send, Users, Mail } from "lucide-react";
import { emailService } from "@/services/emailService";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { PDFViewer } from "./PDFViewer";
import { RequestAdviceDialog } from "./RequestAdviceDialog";
import { AdviceRequestsPanel } from "./AdviceRequestsPanel";
import { useAdviceRequests } from "@/hooks/useAdviceRequests";
import { DocumentHistoryPanel, DocumentHistoryPanelRef } from "./DocumentHistoryPanel";

interface WorkflowTask {
  id: string;
  workflow_instance_id: string;
  step_id: string;
  assigned_user_id: string;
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
  workflow_steps?: {
    name: string;
    step_type: string;
    department_id: string;
  };
}

interface Department {
  id: string;
  name: string;
}

interface WorkflowHistory {
  id: string;
  step_name: string;
  department_name: string;
  user_email?: string;
  action_taken?: string;
  comments?: string;
  completed_at?: string;
  status: string;
}

interface InvoiceDetailViewProps {
  task: WorkflowTask;
  onBack: () => void;
  onTaskUpdate: () => void;
  advisorMode?: boolean;
  currentUserId?: string;
  adminMode?: boolean;
}

export const InvoiceDetailView = ({ task, onBack, onTaskUpdate, advisorMode = false, currentUserId, adminMode = false }: InvoiceDetailViewProps) => {
  const { toast } = useToast();
  const { completeTask } = useWorkflowEngine();
  const { companyId } = useCompany();
  const { settings: companySettings } = useCompanySettings();
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<WorkflowHistory[]>([]);
  const [relatedPdfUrl, setRelatedPdfUrl] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [currentStep, setCurrentStep] = useState<{ name: string; step_type: string } | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [isFallbackDepartment, setIsFallbackDepartment] = useState(false);
  const [showAdviceDialog, setShowAdviceDialog] = useState(false);
  const { adviceRequests, refreshAdviceRequests } = useAdviceRequests(task.id);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const documentHistoryRef = useRef<DocumentHistoryPanelRef>(null);

  useEffect(() => {
    loadWorkflowHistory();
    findRelatedPdf();
    loadCurrentStepInfo();
    loadDepartments();
    checkIfFallbackDepartment();
  }, []);

  const checkIfFallbackDepartment = async () => {
    try {
      // Get the workflow's fallback step
      const { data: workflow, error } = await supabase
        .from('workflows')
        .select('fallback_step_id')
        .eq('id', task.workflow_instances.workflow_id)
        .single();

      if (error) throw error;

      // Check if current task's step matches the fallback step
      const isCurrentlyFallback = workflow?.fallback_step_id === task.step_id;
      setIsFallbackDepartment(isCurrentlyFallback);
    } catch (error) {
      console.error('Error checking fallback step:', error);
    }
  };

  const loadWorkflowHistory = async () => {
    try {
      // Get all tasks for this workflow instance to build history
      const { data: allTasks, error } = await supabase
        .from('workflow_tasks')
        .select(`
          *,
          workflow_steps!inner (
            name,
            step_name,
            departments (
              name
            )
          )
        `)
        .eq('workflow_instance_id', task.workflow_instance_id)
        .order('created_at');

      if (error) throw error;

      // Get user emails separately since we can't directly join with auth.users
      const userIds = allTasks?.map(t => t.assigned_user_id).filter(Boolean) || [];
      
      let userProfiles: any[] = [];
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, email')
          .in('user_id', userIds);
        
        userProfiles = profiles || [];
      }

      const historyItems: WorkflowHistory[] = (allTasks || []).map(t => {
        const userProfile = userProfiles.find(p => p.user_id === t.assigned_user_id);
        
        return {
          id: t.id,
          step_name: t.workflow_steps?.step_name || t.workflow_steps?.name || 'Unknown Step',
          department_name: t.workflow_steps?.departments?.name || 'Unknown Department',
          user_email: userProfile?.email,
          action_taken: t.action_taken,
          comments: t.comments,
          completed_at: t.completed_at,
          status: t.status
        };
      });

      setHistory(historyItems);
    } catch (error) {
      console.error('Error loading workflow history:', error);
    }
  };

  const findRelatedPdf = async () => {
    try {
      const fileName = task.workflow_instances.document_data?.fileName || getFieldValue('FileName');
      const fileType = task.workflow_instances.document_data?.fileType || getFieldValue('FileType');
      
      console.log('FindRelatedPdf - Current file:', { fileName, fileType });
      
      // Only search for PDF if current file is not already a PDF
      if (fileType === 'application/pdf') {
        console.log('Current file is already a PDF, skipping search');
        return;
      }
      
      // FIRST: Check if the current instance has multiple files in the files array
      const currentDocumentData = task.workflow_instances.document_data as any;
      if (currentDocumentData?.files) {
        const pdfFileInSameInstance = currentDocumentData.files.find((f: any) => f.type === 'application/pdf');
        if (pdfFileInSameInstance?.url) {
          console.log('Found PDF in same instance:', pdfFileInSameInstance.url);
          setRelatedPdfUrl(pdfFileInSameInstance.url);
          return;
        }
      }
      
      // SECOND: Search for PDF in other workflow instances (legacy behavior)
      const baseName = fileName?.replace(/\.[^/.]+$/, '');
      if (!baseName) {
        console.log('No base name found, skipping search');
        return;
      }
      
      console.log('Searching for PDF with base name:', baseName);
      
      // Search for a PDF file with the same base name in other instances
      const { data: pdfInstances, error } = await supabase
        .from('workflow_instances')
        .select('document_data')
        .eq('workflow_id', task.workflow_instances.workflow_id)
        .neq('id', task.workflow_instance_id);
      
      if (error) throw error;
      
      console.log('Found workflow instances:', pdfInstances?.length);
      
      // Find PDF with matching base name
      const relatedPdf = pdfInstances?.find(instance => {
        const documentData = instance.document_data as any;
        const pdfFileName = documentData?.fileName;
        const pdfFileType = documentData?.fileType;
        const pdfBaseName = pdfFileName?.replace(/\.[^/.]+$/, '');
        
        console.log('Checking instance:', { pdfFileName, pdfFileType, pdfBaseName });
        
        return pdfFileType === 'application/pdf' && pdfBaseName === baseName;
      });
      
      if (relatedPdf?.document_data) {
        const documentData = relatedPdf.document_data as any;
        
        // Debug: Log the full document data structure
        console.log('Full PDF document_data:', JSON.stringify(documentData, null, 2));
        
        // Check multiple possible locations for the file URL
        let pdfUrl = documentData?.fileUrl || 
                    documentData?.fields?.find((f: any) => f.name === 'FileUrl')?.value ||
                    // NEW: Check the files array for PDF files
                    documentData?.files?.find((f: any) => f.type === 'application/pdf')?.url ||
                    (documentData?.storagePath ? 
                      supabase.storage.from('documents').getPublicUrl(documentData.storagePath).data.publicUrl : 
                      null);
        
        // If no URL found, try to find the actual file in storage
        if (!pdfUrl && documentData?.fileName) {
          try {
            console.log('Searching for actual PDF files in storage...');
            
            // List all files in the documents bucket
            const { data: files, error: listError } = await supabase.storage
              .from('documents')
              .list('', { limit: 1000 });
            
            if (!listError && files) {
              // Find a file that ends with the PDF filename
              const pdfFile = files.find(file => 
                file.name.endsWith(`-${documentData.fileName}`) || 
                file.name === documentData.fileName
              );
              
              if (pdfFile) {
                pdfUrl = supabase.storage.from('documents').getPublicUrl(pdfFile.name).data.publicUrl;
                console.log('Found actual PDF file:', pdfFile.name, 'URL:', pdfUrl);
              } else {
                console.log('No matching PDF file found in storage');
              }
            }
          } catch (searchError) {
            console.error('Error searching storage:', searchError);
          }
        }
        
        console.log('Final PDF URL:', pdfUrl);
        if (pdfUrl) {
          setRelatedPdfUrl(pdfUrl);
        } else {
          console.log('PDF found but no valid URL available');
        }
      } else {
        console.log('No related PDF found');
      }
    } catch (error) {
      console.error('Error finding related PDF:', error);
    }

  };

  const loadCurrentStepInfo = async () => {
    try {
      const { data: stepInfo, error } = await supabase
        .from('workflow_steps')
        .select('name, step_type')
        .eq('id', task.step_id)
        .single();

      if (error) throw error;
      setCurrentStep(stepInfo);
    } catch (error) {
      console.error('Error loading current step info:', error);
    }
  };

  const loadDepartments = async () => {
    try {
      // Get departments from workflow steps (since departments are linked via steps)
      const { data: workflowSteps, error: stepsError } = await supabase
        .from('workflow_steps')
        .select(`
          department_id,
          departments(id, name)
        `)
        .eq('workflow_id', task.workflow_instances.workflow_id)
        .eq('step_type', 'department')
        .not('department_id', 'is', null);

      if (stepsError) throw stepsError;

      // Extract unique departments
      const uniqueDepts = new Map<string, Department>();
      workflowSteps?.forEach(step => {
        if (step.departments) {
          uniqueDepts.set(step.departments.id, step.departments);
        }
      });
      
      const depts = Array.from(uniqueDepts.values()).sort((a, b) => 
        a.name.localeCompare(b.name)
      );
      
      setDepartments(depts);
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  const handleRouteToDeprtment = async () => {
    if (!selectedDepartment) {
      toast({
        title: "Selecteer afdeling",
        description: "Kies een afdeling om het document naartoe te sturen",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // Find the workflow step for the target department
      const { data: targetStep, error: stepError } = await supabase
        .from('workflow_steps')
        .select('id, name')
        .eq('department_id', selectedDepartment)
        .eq('workflow_id', task.workflow_instances.workflow_id)
        .eq('step_type', 'department')
        .single();

      if (stepError || !targetStep) {
        throw new Error('Could not find target department step');
      }

      // Create a new task for the selected department step
      const { error } = await supabase
        .from('workflow_tasks')
        .insert([{
          workflow_instance_id: task.workflow_instance_id,
          step_id: targetStep.id,
          assigned_department_id: selectedDepartment,
          assigned_user_id: null,
          status: 'pending',
          expires_at: '2099-12-31 23:59:59+00',
          company_id: companyId
        }]);

      if (error) throw error;

      // Update workflow instance current step
      await supabase
        .from('workflow_instances')
        .update({ current_step_id: targetStep.id })
        .eq('id', task.workflow_instance_id);

      // Mark current task as completed with routing action
      const departmentName = departments.find(d => d.id === selectedDepartment)?.name;
      await completeTask(task.id, 'request_advice', `Doorgestuurd naar ${departmentName}. ${comments}`);

      toast({
        title: "Document doorgestuurd",
        description: `Document is doorgestuurd naar ${departmentName}`,
      });
      
      await onTaskUpdate();
    } catch (error) {
      console.error('Error routing document:', error);
      toast({
        title: "Error",
        description: "Kon document niet doorsturen",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailTo || !emailSubject) {
      toast({
        title: "Validation Error",
        description: "Please provide recipient email and subject",
        variant: "destructive",
      });
      return;
    }

    setSendingEmail(true);
    try {
      // Get the PDF URL - either the current document if it's a PDF, or a related PDF
      const currentFileType = task.workflow_instances.document_data?.fileType || getFieldValue('FileType');
      const currentFileUrl = task.workflow_instances.document_data?.fileUrl || getFieldValue('FileUrl');
      
      // Use current file URL if it's a PDF, otherwise use related PDF URL
      let documentUrl = currentFileType === 'application/pdf' ? currentFileUrl : relatedPdfUrl;
      
      console.log('📧 PDF attachment source:', { currentFileType, currentFileUrl, relatedPdfUrl, documentUrl });
      
      // If we have a PDF URL that looks like a Supabase storage URL, generate a fresh signed URL
      if (documentUrl && documentUrl.includes('/storage/v1/object/')) {
        try {
          // Extract the path from the URL
          const match = documentUrl.match(/\/storage\/v1\/object\/(?:public|sign)\/([^?]+)/);
          if (match) {
            const bucketAndPath = match[1];
            const [bucket, ...pathParts] = bucketAndPath.split('/');
            const storagePath = pathParts.join('/');
            
            console.log('📎 Generating signed URL for:', { bucket, storagePath });
            
            const { data: signedData, error: signedError } = await supabase.storage
              .from(bucket)
              .createSignedUrl(storagePath, 3600); // 1 hour expiry
            
            if (!signedError && signedData?.signedUrl) {
              documentUrl = signedData.signedUrl;
              console.log('✅ Generated signed URL for attachment');
            }
          }
        } catch (urlError) {
          console.warn('Could not generate signed URL, using original:', urlError);
        }
      }
      
      console.log('📧 Sending email with documentUrl:', documentUrl);
      
      // Get current user ID for tracking who sent the email
      const { data: { user } } = await supabase.auth.getUser();
      const userId = currentUserId || user?.id;
      
      const result = await emailService.sendEmail({
        to: emailTo,
        subject: emailSubject,
        body: emailBody,
        taskId: task.id,
        documentUrl,
        companyId,
        workflowInstanceId: task.workflow_instance_id,
        userId,
      });

      if (result.success) {
        toast({
          title: "Email Sent",
          description: `Email sent successfully to ${emailTo}`,
        });
        setShowEmailDialog(false);
        setEmailTo("");
        setEmailSubject("");
        setEmailBody("");
        // Refresh the document history panel to show the new email
        documentHistoryRef.current?.refetch();
      } else {
        toast({
          title: "Email Failed",
          description: result.error || "Failed to send email",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Error sending email:', error);
      toast({
        title: "Error",
        description: "Failed to send email",
        variant: "destructive",
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleTaskAction = async (action: 'approve' | 'decline' | 'request_advice') => {
    console.log('🚀 Starting task action:', { taskId: task.id, action, comments });
    setLoading(true);
    try {
      console.log('📞 Calling completeTask...');
      await completeTask(task.id, action, comments);
      console.log('✅ Task completed successfully');
      toast({
        title: "Task completed",
        description: `Invoice ${action}d successfully`,
      });
      // onTaskUpdate now handles navigation to next task or back to list
      await onTaskUpdate();
    } catch (error) {
      console.error('❌ Error completing task:', error);
      toast({
        title: "Error",
        description: "Failed to complete task",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Field name mappings: Dutch name -> English PEPPOL alternatives
  const fieldMappings: Record<string, string[]> = {
    'Factuurnummer': ['InvoiceNumber', 'ID'],
    'Factuurdatum WF': ['InvoiceDate', 'IssueDate'],
    'Factuurbedrag': ['PayableAmount', 'TaxInclusiveAmount', 'TotalInvoiceAmount'],
    'Netto bedrag': ['TaxExclusiveAmount', 'LineExtensionAmount', 'TotalNetLineAmount'],
    'BTW bedrag': ['TaxAmount', 'VATAmount'],
    'Leverancier': ['SupplierName', 'AccountingSupplierParty'],
    'BTW nummer leverancier': ['SupplierVAT', 'SupplierVATNumber'],
    'Valuta': ['Currency', 'DocumentCurrencyCode'],
    'Vervaldatum': ['DueDate'],
    'Leverdatum': ['DeliveryDate', 'ActualDeliveryDate'],
    'IBAN': ['IBAN', 'PayeeFinancialAccount'],
    'Ordernummer': ['OrderReference', 'OrderID'],
    'Koper': ['CustomerName', 'BuyerName'],
    'Opmerking': ['description', 'Omschrijving', 'text_lines', 'Notes', 'Remark'],
    'Grootboek omschrijving': ['gl_workflow_description', 'WFOmschrijving'],
  };

  const getFieldValue = (fieldName: string): string => {
    const docData = task.workflow_instances.document_data;
    if (!docData) return '';
    
    // First check fields array
    if (docData.fields) {
      // Try exact match first
      const field = docData.fields.find((f: any) => f.name === fieldName);
      if (field?.value) return field.value;
      
      // Try alternative field names
      const alternatives = fieldMappings[fieldName] || [];
      for (const alt of alternatives) {
        const altField = docData.fields.find((f: any) => f.name === alt);
        if (altField?.value) return altField.value;
      }
    }
    
    // Also check direct document_data properties (for AGP/API imports)
    const directMappings: Record<string, string[]> = {
      // Invoice header fields
      'Factuurnummer': ['invoice_number', 'Factuurnummer'],
      'Factuurdatum WF': ['invoice_date', 'FactuurDatum'],
      'Datum': ['invoice_date', 'FactuurDatum'],
      'Vervaldatum': ['due_date', 'VervalDatum'],
      'Valuta': ['currency', 'ValutaCode'],
      'Ordernummer': ['payment_reference', 'BetaalKenmerk'],
      'Omschrijving': ['description', 'Omschrijving'],
      'UniqueID': ['unique_id', 'UniqueID'],
      'Soort': ['type', 'Soort'],
      
      // Supplier fields
      'Leverancier': ['MetaData08', 'supplier_name', 'sub_archive'],
      'Leveranciernummer': ['supplier_number', 'creditor_number', 'MetaData07'],
      'CrediteurNummer': ['creditor_number', 'CrediteurNummer'],
      
      // Financial fields
      'Factuurbedrag': ['total_amount', 'TotaalFactuurbedrag'],
      'Totaalbedrag': ['total_amount', 'TotaalFactuurbedrag'],
      'Netto bedrag': ['tax_base', 'GrondSlag'],
      'BTW bedrag': ['tax_amount', 'BTWBedrag'],
      'BTW percentage': ['tax_percentage'],
      'Bedrag factuurkorting': ['payment_discount', 'BetaalKortingBedrag'],
      
      // GL line fields
      'Grootboeknummer': ['gl_account'],
      'GL Bedrag': ['gl_amount'],
      'GL Omschrijving': ['gl_description', 'gl_workflow_description'],
      'Filiaal': ['gl_branch'],
      
      // Glyder/MetaData fields
      'Jaar': ['MetaData01', 'archive'],
      'Archief': ['sub_archive', 'MetaData02'],
      'Administratie': ['administration', 'MetaData03'],
      'Workflow functie': ['workflow_function', 'MetaData13'],
      'Glyder Invoice ID': ['glyder_invoice_id', 'MetaData11'],
      
      // Text fields
      'Tekst': ['text_lines'],
    };
    
    const directProps = directMappings[fieldName] || [];
    for (const prop of directProps) {
      if (docData[prop]) return docData[prop];
    }
    
    return '';
  };

  const getActionBadge = (actionTaken?: string, status?: string) => {
    if (actionTaken === 'approve') {
      return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
    }
    if (actionTaken === 'decline') {
      return <Badge className="bg-red-100 text-red-800">Declined</Badge>;
    }
    if (actionTaken === 'request_advice') {
      return <Badge className="bg-blue-100 text-blue-800">Advice Requested</Badge>;
    }
    if (status === 'pending') {
      return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  return (
    <div className="space-y-3">
      {/* Header with Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={onBack} size="sm" className="w-fit">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Terug
          </Button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold truncate">
              {getFieldValue('Factuurnummer') || getFieldValue('FileName')}
            </h1>
            <p className="text-xs text-muted-foreground truncate">
              {getFieldValue('Leverancier')} • €{getFieldValue('Factuurbedrag')}
            </p>
          </div>
        </div>
        
        {/* Quick Action Buttons in Header */}
        {!advisorMode && (task.status === 'pending' || adminMode) && !isFallbackDepartment && !adminMode && (
          <div className="flex items-center gap-2">
            <Button
              onClick={() => handleTaskAction('approve')}
              disabled={loading}
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Goedkeuren
            </Button>
            {companySettings.showDeclineButton !== false && (
              <Button
                onClick={() => handleTaskAction('decline')}
                disabled={loading}
                variant="destructive"
                size="sm"
              >
                <XCircle className="h-4 w-4 mr-1" />
                Afkeuren
              </Button>
            )}
            <Button
              onClick={() => setShowAdviceDialog(true)}
              variant="outline"
              size="sm"
            >
              <Users className="h-4 w-4 mr-1" />
              Advies
            </Button>
            <Dialog open={showEmailDialog} onOpenChange={(open) => {
              setShowEmailDialog(open);
              if (open) {
                const invoiceNumber = getFieldValue('Factuurnummer');
                if (invoiceNumber) {
                  setEmailSubject(invoiceNumber);
                }
              }
            }}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Mail className="h-4 w-4 mr-1" />
                  Email
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Send Document via Email</DialogTitle>
                  <DialogDescription>
                    Send this document to an email address using Office365
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="email-to">To</Label>
                    <Input
                      id="email-to"
                      type="email"
                      placeholder="recipient@example.com"
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email-subject">Subject</Label>
                    <Input
                      id="email-subject"
                      placeholder="Document from workflow"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email-body">Message</Label>
                    <Textarea
                      id="email-body"
                      placeholder="Enter your message..."
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      rows={4}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowEmailDialog(false)}
                    disabled={sendingEmail}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSendEmail}
                    disabled={sendingEmail}
                  >
                    {sendingEmail ? 'Sending...' : 'Send Email'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-3">
        {/* Left Column - Large PDF Viewer */}
        <div className="flex-1 min-w-0 order-2 lg:order-1">
          <Card className="h-[calc(100vh-12rem)]">
            <CardContent className="p-2 h-full">
              {(() => {
                // Check multiple locations for file URL
                const documentData = task.workflow_instances.document_data;
                let fileUrl = documentData?.fileUrl || getFieldValue('FileUrl');
                const fileName = documentData?.fileName || getFieldValue('FileName');
                const fileType = documentData?.fileType || getFieldValue('FileType');
                
                // NEW: If no direct fileUrl, check the files array for current file type
                if (!fileUrl && documentData?.files) {
                  const currentFile = documentData.files.find((f: any) => 
                    f.type === fileType || f.name === fileName
                  );
                  fileUrl = currentFile?.url;
                }
                
                // If we have a related PDF and current file is not PDF, show the PDF instead
                const displayUrl = (relatedPdfUrl && fileType !== 'application/pdf') ? relatedPdfUrl : fileUrl;
                const displayType = (relatedPdfUrl && fileType !== 'application/pdf') ? 'application/pdf' : fileType;
                
                console.log('Document viewer debug:', {
                  fileUrl,
                  fileName, 
                  fileType,
                  relatedPdfUrl,
                  displayUrl,
                  displayType
                });
                
                if (displayUrl && displayType === 'application/pdf') {
                  return (
                    <div className="h-full">
                      <PDFViewer 
                        url={displayUrl}
                        fileName={fileName}
                      />
                    </div>
                  );
                } else if (displayUrl && displayType?.startsWith('image/')) {
                  return (
                    <div className="bg-muted rounded-lg overflow-hidden h-[50vh] sm:h-[60vh] md:h-[80vh]">
                      <img
                        src={displayUrl}
                        alt="Document"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  );
                } else {
                  return (
                    <div className="bg-muted rounded-lg flex items-center justify-center h-[50vh] sm:h-[60vh] md:h-[80vh]">
                      <div className="text-center text-muted-foreground p-4">
                        <FileText className="h-10 w-10 md:h-12 md:w-12 mx-auto mb-2" />
                        <p>Document Viewer</p>
                        <p className="text-sm truncate max-w-[200px] mx-auto">{fileName || 'No file available'}</p>
                        {displayUrl && (
                          <a
                            href={displayUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline text-sm mt-2 block"
                          >
                            View Document
                          </a>
                        )}
                      </div>
                    </div>
                  );
                }
              })()}
            </CardContent>
          </Card>

          {/* Task Actions - Moved under PDF viewer */}
          {!advisorMode && (task.status === 'pending' || adminMode) && (
            <div className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="comments">Opmerkingen (optioneel)</Label>
                <Textarea
                  id="comments"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Voeg je opmerkingen toe..."
                  rows={3}
                />
              </div>
              
              {/* Show different actions based on whether this is a fallback department or admin mode */}
              {isFallbackDepartment || adminMode ? (
                // Fallback department or Admin mode - show only department routing (no approve/decline/email)
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="department">Stuur door naar afdeling</Label>
                    <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecteer afdeling..." />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.filter(d => d.id !== task.assigned_department_id).map((dept) => (
                          <SelectItem key={dept.id} value={dept.id}>
                            {dept.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Button
                    onClick={handleRouteToDeprtment}
                    disabled={loading || !selectedDepartment}
                    className="w-full"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Document doorsturen
                  </Button>
                  
                  {isFallbackDepartment && (
                    <div className="text-sm text-muted-foreground bg-blue-50 p-3 rounded-lg">
                      <p className="font-medium text-blue-800 mb-1">Fallback afdeling</p>
                      <p>Deze afdeling kan alleen documenten doorsturen naar andere afdelingen. Goedkeuren en afkeuren is niet mogelijk.</p>
                    </div>
                  )}
                  
                  {adminMode && (
                    <div className="text-sm text-muted-foreground bg-purple-50 p-3 rounded-lg">
                      <p className="font-medium text-purple-800 mb-1">Admin modus</p>
                      <p>In admin modus kun je alleen documenten doorsturen naar andere afdelingen.</p>
                    </div>
                  )}
                </div>
              ) : (
                // Regular department - show advice and email buttons
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleTaskAction('approve')}
                      disabled={loading}
                      className="bg-green-600 hover:bg-green-700 text-white flex-1"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Goedkeuren
                    </Button>
                    {companySettings.showDeclineButton !== false && (
                      <Button
                        onClick={() => handleTaskAction('decline')}
                        disabled={loading}
                        variant="destructive"
                        className="flex-1"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Afkeuren
                      </Button>
                    )}
                  </div>
                  <Button
                    onClick={() => setShowAdviceDialog(true)}
                    variant="outline"
                    className="w-full"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Advies vragen
                  </Button>
                  <Dialog open={showEmailDialog} onOpenChange={(open) => {
                    setShowEmailDialog(open);
                    if (open) {
                      const invoiceNumber = getFieldValue('Factuurnummer');
                      if (invoiceNumber) {
                        setEmailSubject(invoiceNumber);
                      }
                    }
                  }}>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full"
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        Email Document
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Send Document via Email</DialogTitle>
                        <DialogDescription>
                          Send this document to an email address using Office365
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="email-to-bottom">To</Label>
                          <Input
                            id="email-to-bottom"
                            type="email"
                            placeholder="recipient@example.com"
                            value={emailTo}
                            onChange={(e) => setEmailTo(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email-subject-bottom">Subject</Label>
                          <Input
                            id="email-subject-bottom"
                            placeholder="Document from workflow"
                            value={emailSubject}
                            onChange={(e) => setEmailSubject(e.target.value)}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email-body-bottom">Message</Label>
                          <Textarea
                            id="email-body-bottom"
                            placeholder="Enter your message..."
                            value={emailBody}
                            onChange={(e) => setEmailBody(e.target.value)}
                            rows={4}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setShowEmailDialog(false)}
                          disabled={sendingEmail}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleSendEmail}
                          disabled={sendingEmail}
                        >
                          {sendingEmail ? 'Sending...' : 'Send Email'}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          )}
          
          {/* Show message if in advisor or admin mode */}
          {advisorMode && !adminMode && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800 font-medium">
                You are viewing this document to provide advice only. You cannot approve or decline it.
              </p>
            </div>
          )}
          {adminMode && (
            <div className="mt-4 p-4 bg-purple-50 border border-purple-200 rounded-lg">
              <p className="text-sm text-purple-800 font-medium">
                Admin Mode: You can view and route documents to different departments, but cannot approve or decline them.
              </p>
            </div>
          )}
        </div>

          {/* Right Column - Compact Information Sections */}
          <div className="w-full lg:w-72 flex-shrink-0 space-y-3 order-1 lg:order-2">
            {/* Advice Requests */}
            {adviceRequests.length > 0 && (
              <AdviceRequestsPanel
                taskId={task.id}
                workflowInstanceId={task.workflow_instance_id}
              />
            )}

            {/* Invoice Header Information */}
          <Card>
            <CardHeader className="py-2 px-3">
              <CardTitle className="text-sm font-medium">Factuurinformatie</CardTitle>
            </CardHeader>
            <CardContent className="px-3 pb-3 pt-0">
              <div className="space-y-1.5 text-xs">
                {getFieldValue('Factuurnummer') && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Nr.</span>
                    <span className="font-medium">{getFieldValue('Factuurnummer')}</span>
                  </div>
                )}
                {(getFieldValue('Datum') || getFieldValue('Factuurdatum WF')) && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Datum</span>
                    <span>{getFieldValue('Datum') || getFieldValue('Factuurdatum WF')}</span>
                  </div>
                )}
                {getFieldValue('Vervaldatum') && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Vervaldatum</span>
                    <span>{getFieldValue('Vervaldatum')}</span>
                  </div>
                )}
                {getFieldValue('Factuurbedrag') && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bedrag</span>
                    <span className="font-medium">€{getFieldValue('Factuurbedrag')}</span>
                  </div>
                )}
                {getFieldValue('BTW bedrag') && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">BTW</span>
                    <span>€{getFieldValue('BTW bedrag')}</span>
                  </div>
                )}
                {getFieldValue('Grootboeknummer') && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Grootboek</span>
                    <span className="font-medium">{getFieldValue('Grootboeknummer')}</span>
                  </div>
                )}
                {getFieldValue('Grootboek omschrijving') && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-muted-foreground">Grootboek omschrijving</span>
                    <span className="text-foreground break-words">{getFieldValue('Grootboek omschrijving')}</span>
                  </div>
                )}
                {getFieldValue('Opmerking') && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-muted-foreground">Opmerking</span>
                    <span className="text-foreground break-words">{getFieldValue('Opmerking')}</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Supplier Info - Compact */}
          {getFieldValue('Leverancier') && (
            <Card>
              <CardHeader className="py-2 px-3">
                <CardTitle className="text-sm font-medium">Leverancier</CardTitle>
              </CardHeader>
              <CardContent className="px-3 pb-3 pt-0">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Naam</span>
                    <span className="font-medium truncate max-w-[140px]">{getFieldValue('Leverancier')}</span>
                  </div>
                  {getFieldValue('CrediteurNummer') && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Nr.</span>
                      <span>{getFieldValue('CrediteurNummer')}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Email History Panel */}
          <DocumentHistoryPanel 
            ref={documentHistoryRef}
            workflowInstanceId={task.workflow_instance_id}
            taskId={task.id}
          />

          {/* Workflow History - With Comments */}
          <Card>
            <CardHeader className="py-2 px-3">
              <CardTitle className="text-sm font-medium">Workflow Historie</CardTitle>
            </CardHeader>
            <CardContent className="px-3 pb-3 pt-0">
              <div className="space-y-2">
                {history.map((item) => (
                  <div key={item.id} className="border-l-2 pl-2 py-1 text-xs" style={{
                    borderColor: item.action_taken === 'approve' ? '#22c55e' :
                      item.action_taken === 'decline' ? '#ef4444' :
                      item.status === 'pending' ? '#eab308' : '#9ca3af'
                  }}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-medium truncate">{item.step_name}</span>
                      {item.action_taken && (
                        <Badge variant={item.action_taken === 'approve' ? 'default' : 'destructive'} className="text-[10px] px-1 py-0 h-4">
                          {item.action_taken === 'approve' ? 'Goedgekeurd' : 'Afgekeurd'}
                        </Badge>
                      )}
                    </div>
                    <div className="text-muted-foreground">
                      {item.department_name}
                      {item.user_email && <span className="ml-1">• {item.user_email}</span>}
                    </div>
                    {item.completed_at && (
                      <div className="text-muted-foreground">
                        {format(new Date(item.completed_at), 'dd-MM-yyyy HH:mm')}
                      </div>
                    )}
                    {item.comments && (
                      <div className="mt-1 p-1.5 bg-muted rounded text-foreground">
                        <div className="flex items-start gap-1">
                          <MessageSquare className="h-3 w-3 mt-0.5 flex-shrink-0" />
                          <span className="italic">{item.comments}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {history.length === 0 && (
                  <p className="text-muted-foreground text-center py-2">Geen historie beschikbaar</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <RequestAdviceDialog
        open={showAdviceDialog}
        onOpenChange={setShowAdviceDialog}
        workflowInstanceId={task.workflow_instance_id}
        taskId={task.id}
        onAdviceRequested={refreshAdviceRequests}
      />
    </div>
  );
};