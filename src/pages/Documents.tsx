import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Upload, FileText, CheckCircle, Clock, AlertCircle, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { workflowApi } from "@/services/workflowApi";
import { useAuth } from "@/hooks/useAuth";
import { useWorkflowEngine } from "@/hooks/useWorkflowEngine";
import { supabase } from "@/integrations/supabase/client";
import { WorkflowTasks } from "@/components/WorkflowTasks";
import { ExportCompletedDocuments } from "@/components/ExportCompletedDocuments";

interface Workflow {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
}

interface WorkflowInstance {
  id: string;
  workflow_id: string;
  document_data: any;
  status: string;
  created_at: string;
  workflows: {
    name: string;
  };
}

const Documents = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { startWorkflow } = useWorkflowEngine();
  const navigate = useNavigate();
  // Remove the useSupabaseToken line
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>("");
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [workflowInstances, setWorkflowInstances] = useState<WorkflowInstance[]>([]);
  const [loading, setLoading] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    const validFiles = files.filter(file => 
      file.type === 'application/pdf' || 
      file.type.startsWith('image/') ||
      file.name.endsWith('.xml')
    );
    
    if (validFiles.length !== files.length) {
      toast({
        title: "Invalid file type",
        description: "Only PDF, image, and XML files are supported",
        variant: "destructive",
      });
    }
    
    setUploadedFiles(prev => [...prev, ...validFiles]);
    
    if (validFiles.length > 0) {
      toast({
        title: "Files uploaded",
        description: `${validFiles.length} file(s) added for processing`,
      });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setUploadedFiles(prev => [...prev, ...files]);
      
      toast({
        title: "Files selected",
        description: `${files.length} file(s) added for processing`,
      });
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    loadWorkflows();
    loadWorkflowInstances();
  }, []);

  const loadWorkflows = async () => {
    try {
      const data = await workflowApi.getWorkflows();
      setWorkflows(data || []);
    } catch (error) {
      console.error('Error loading workflows:', error);
      toast({
        title: "Error",
        description: "Failed to load workflows: " + (error instanceof Error ? error.message : "Unknown error"),
        variant: "destructive",
      });
    }
  };

  const loadWorkflowInstances = async () => {
    try {
      // For now, just set empty array since we removed getWorkflowInstances
      setWorkflowInstances([]);
    } catch (error) {
      console.error('Error loading workflow instances:', error);
    }
  };

  // Parse XML content to extract field data
  const parseXMLContent = async (file: File): Promise<any[]> => {
    return new Promise((resolve) => {
      if (!file.name.endsWith('.xml')) {
        resolve([]);
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const isPeppol = content.includes('urn:oasis:names:specification:ubl') || content.includes('xmlns:cbc');
          const isKetenstandaard = content.includes('ketenstandaard.nl');

          const fields: any[] = [];

          if (isKetenstandaard) {
            // Parse ketenstandaard format
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(content, 'text/xml');
            
            const text = (el?: Element | null) => (el?.textContent || '').trim();
            const first = (tag: string, root: ParentNode = xmlDoc) => (root as Document).getElementsByTagName(tag)?.[0] as Element | undefined;
            
            // Extract fields from ketenstandaard format
            const invoiceNumber = text(first('InvoiceNumber'));
            const invoiceDate = text(first('InvoiceDate'));
            const deliveryDate = text(first('DeliveryDate'));
            const currency = text(first('Currency'));
            const projectNumber = text(first('ProjectNumber'));
            
            // Supplier information
            const supplier = first('Supplier');
            const supplierVat = text(supplier?.getElementsByTagName('VATRegistrationNumber')?.[0] as Element);
            const supplierIban = text(supplier?.getElementsByTagName('IBAN')?.[0] as Element);
            
            // Buyer information
            const buyer = first('Buyer');
            const buyerGLN = text(buyer?.getElementsByTagName('GLN')?.[0] as Element);
            const buyerCountry = text(buyer?.getElementsByTagName('Country')?.[0] as Element);
            
            // Invoice totals
            const invoiceTotals = first('InvoiceTotals');
            const totalAmount = text(invoiceTotals?.getElementsByTagName('TotalInvoiceAmount')?.[0] as Element);
            const netAmount = text(invoiceTotals?.getElementsByTagName('TotalNetLineAmount')?.[0] as Element);
            const vatAmount = text(invoiceTotals?.getElementsByTagName('TotalVATAmount')?.[0] as Element);
            
            // VAT information
            const vatSubTotal = first('VATSubTotal');
            const vatInfo = vatSubTotal?.getElementsByTagName('VATInformation')?.[0];
            const vatPercentage = text(vatInfo?.getElementsByTagName('VATPercentage')?.[0] as Element);
            const vatBaseAmount = text(vatInfo?.getElementsByTagName('VATBaseAmount')?.[0] as Element);
            
            console.log('🔍 Ketenstandaard XML Data Extracted:', {
              invoiceNumber,
              invoiceDate,
              deliveryDate,
              currency,
              projectNumber,
              supplierVat,
              supplierIban,
              buyerGLN,
              totalAmount,
              netAmount,
              vatPercentage
            });
            
            // Map to existing field labels
            const push = (name: string, value?: string) => { if (value) fields.push({ name, value }); };
            push('Factuurnummer', invoiceNumber);
            push('Factuurdatum WF', invoiceDate);
            push('Leverdatum', deliveryDate);
            push('Valuta', currency);
            push('Projectnummer', projectNumber);
            push('BTW nummer leverancier', supplierVat);
            push('IBAN', supplierIban);
            push('Koper GLN', buyerGLN);
            push('Koper land', buyerCountry);
            push('Factuurbedrag', totalAmount);
            push('Netto bedrag', netAmount);
            push('BTW bedrag', vatAmount);
            push('BTW percentage', vatPercentage);
            push('BTW basis', vatBaseAmount);
            
            console.log('✅ Total ketenstandaard fields extracted:', fields.length, fields);
          } else if (isPeppol) {
            // Parse PEPPOL UBL Invoice
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(content, 'text/xml');

            const text = (el?: Element | null) => (el?.textContent || '').trim();
            
            // Helper to find element by local name (ignoring namespace prefix)
            const findByLocalName = (localName: string, root: ParentNode = xmlDoc): Element | undefined => {
              // Try with common prefixes first
              for (const prefix of ['cbc:', 'cac:', '']) {
                const elements = (root as Document).getElementsByTagName(prefix + localName);
                if (elements.length > 0) return elements[0] as Element;
              }
              // Fallback: search all elements by local name
              const allElements = (root as Document).getElementsByTagName('*');
              for (let i = 0; i < allElements.length; i++) {
                if (allElements[i].localName === localName) return allElements[i] as Element;
              }
              return undefined;
            };

            // Top-level basics
            const invoiceNumber = text(findByLocalName('ID'));
            const issueDate = text(findByLocalName('IssueDate'));
            const dueDate = text(findByLocalName('DueDate'));
            const currency = text(findByLocalName('DocumentCurrencyCode'));

            // Supplier
            const supplierParty = findByLocalName('AccountingSupplierParty');
            const supplierName = supplierParty ? text(findByLocalName('Name', supplierParty)) : '';
            const supplierVat = supplierParty ? text(findByLocalName('CompanyID', supplierParty)) : '';

            // Customer
            const customerParty = findByLocalName('AccountingCustomerParty');
            const customerName = customerParty ? text(findByLocalName('Name', customerParty)) : '';

            // Amounts
            const taxTotal = findByLocalName('TaxTotal');
            const taxAmount = taxTotal ? text(findByLocalName('TaxAmount', taxTotal)) : '';
            const netAmount = text(findByLocalName('TaxExclusiveAmount'));
            const grossAmount = text(findByLocalName('TaxInclusiveAmount'));
            const payableAmount = text(findByLocalName('PayableAmount'));

            // Log extracted data
            console.log('🔍 PEPPOL XML Data Extracted:', {
              invoiceNumber,
              issueDate,
              dueDate,
              currency,
              supplierName,
              supplierVat,
              customerName,
              taxAmount,
              netAmount,
              grossAmount,
              payableAmount
            });

            // Map to existing field labels used in UI
            const push = (name: string, value?: string) => { if (value) fields.push({ name, value }); };
            push('Crediteur naam', supplierName);
            push('Crediteur code', supplierVat);
            push('Factuurnummer', invoiceNumber);
            push('Datum', issueDate);
            push('Vervaldatum', dueDate);
            push('Valuta', currency);
            push('BTW bedrag', taxAmount);
            push('Netto bedrag', netAmount);
            // Keep both to support lists and detail cards
            push('Factuurbedrag', payableAmount || grossAmount);
            push('Totaal', payableAmount || grossAmount);
            // Optional extras
            push('Klant naam', customerName);
            
            console.log('✅ Total PEPPOL fields extracted:', fields.length, fields);
          } else {
            // Check for AGP format (custom format with Header/Factuurnummer etc.)
            const isAGP = content.includes('<AGP>') || content.includes('<Header>') && content.includes('<Factuurnummer>');
            
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(content, 'text/xml');

            // Check for parsing errors
            const parseError = xmlDoc.querySelector('parsererror');
            if (parseError) {
              console.error('XML parsing error:', parseError.textContent);
              resolve([]);
              return;
            }

            if (isAGP) {
              // Parse AGP format
              const text = (el?: Element | null) => (el?.textContent || '').trim();
              const first = (tag: string) => xmlDoc.getElementsByTagName(tag)?.[0] as Element | undefined;

              // Extract fields from AGP format
              const invoiceNumber = text(first('Factuurnummer'));
              const creditorNumber = text(first('CrediteurNummer'));
              const invoiceDate = text(first('FactuurDatum'));
              const dueDate = text(first('VervalDatum'));
              const description = text(first('Omschrijving'));
              const paymentRef = text(first('BetaalKenmerk'));
              const currency = text(first('ValutaCode'));
              const totalAmount = text(first('TotaalFactuurbedrag'));
              const supplierNumber = text(first('Leveranciernummer'));
              const uniqueId = text(first('UniqueID'));
              const supplierName = text(first('MetaData08')); // Supplier name from metadata
              
              // Extract Glyder workflow fields
              const wfFunction = text(first('Glyder_WFFunction'));
              const archive = text(first('Archive'));
              const subArchive = text(first('SubArchive'));
              const invoiceId = text(first('InvoiceID'));
              
              // Extract all MetaData fields (MetaData01 through MetaData16)
              const metaData01 = text(first('MetaData01'));
              const metaData02 = text(first('MetaData02'));
              const metaData03 = text(first('MetaData03'));
              const metaData04 = text(first('MetaData04'));
              const metaData05 = text(first('MetaData05'));
              const metaData06 = text(first('MetaData06'));
              const metaData07 = text(first('MetaData07'));
              const metaData08 = text(first('MetaData08'));
              const metaData09 = text(first('MetaData09'));
              const metaData10 = text(first('MetaData10'));
              const metaData11 = text(first('MetaData11'));
              const metaData12 = text(first('MetaData12'));
              const metaData13 = text(first('MetaData13'));
              const metaData14 = text(first('MetaData14'));
              const metaData15 = text(first('MetaData15'));
              const metaData16 = text(first('MetaData16'));

              console.log('🔍 AGP XML Data Extracted:', {
                invoiceNumber,
                creditorNumber,
                invoiceDate,
                dueDate,
                description,
                currency,
                totalAmount,
                supplierName,
                wfFunction,
                metaData02
              });

              // Map to unified field names
              const push = (name: string, value?: string) => { if (value) fields.push({ name, value }); };
              push('Factuurnummer', invoiceNumber);
              push('Crediteur naam', supplierName);
              push('Crediteur code', creditorNumber);
              push('Datum', invoiceDate);
              push('Vervaldatum', dueDate);
              push('Omschrijving', description);
              push('Valuta', currency);
              push('Factuurbedrag', totalAmount);
              push('Totaal', totalAmount);
              push('BetaalKenmerk', paymentRef);
              push('Leveranciernummer', supplierNumber);
              push('UniqueID', uniqueId);
              
              // Glyder workflow fields
              push('wf_function', wfFunction);
              push('Archive', archive);
              push('SubArchive', subArchive);
              push('InvoiceID', invoiceId);
              
              // MetaData fields
              push('MetaData01', metaData01);
              push('MetaData02', metaData02);
              push('MetaData03', metaData03);
              push('MetaData04', metaData04);
              push('MetaData05', metaData05);
              push('MetaData06', metaData06);
              push('MetaData07', metaData07);
              push('MetaData08', metaData08);
              push('MetaData09', metaData09);
              push('MetaData10', metaData10);
              push('MetaData11', metaData11);
              push('MetaData12', metaData12);
              push('MetaData13', metaData13);
              push('MetaData14', metaData14);
              push('MetaData15', metaData15);
              push('MetaData16', metaData16);

              console.log('✅ Total AGP fields extracted:', fields.length, fields);
            } else {
              // Legacy format with Field elements
              const fieldElements = xmlDoc.querySelectorAll('Field[Name]');
              fieldElements.forEach(field => {
                const name = field.getAttribute('Name');
                const valueElement = field.querySelector('Value');
                const value = valueElement?.textContent || '';
                if (name) fields.push({ name: name.trim(), value: value.trim() });
              });
            }
          }

          resolve(fields);
        } catch (error) {
          console.error('Error parsing XML:', error);
          resolve([]);
        }
      };

      reader.onerror = () => {
        console.error('Error reading file');
        resolve([]);
      };

      reader.readAsText(file);
    });
  };
  const processFiles = async () => {
    console.log('🔍 processFiles called with files:', uploadedFiles.map(f => f.name));
    
    if (uploadedFiles.length === 0) {
      toast({
        title: "No files selected",
        description: "Please select files to process",
        variant: "destructive",
      });
      return;
    }

    if (!selectedWorkflow) {
      toast({
        title: "No workflow selected",
        description: "Please select a workflow to process the documents",
        variant: "destructive",
      });
      return;
    }

    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to process documents",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    
    try {
      // Group files by base name (e.g., "invoice.xml" and "invoice.pdf" become one group)
      const fileGroups = new Map<string, File[]>();
      
      for (const file of uploadedFiles) {
        const baseName = file.name.replace(/\.[^/.]+$/, ''); // Remove file extension
        console.log(`📁 File ${file.name} -> Group ${baseName}`);
        if (!fileGroups.has(baseName)) {
          fileGroups.set(baseName, []);
        }
        fileGroups.get(baseName)!.push(file);
      }

      console.log(`📦 Created ${fileGroups.size} file groups:`, Array.from(fileGroups.keys()));

      // Process each file group as one workflow instance
      for (const [baseName, files] of fileGroups) {
        console.log(`🚀 Processing group "${baseName}" with ${files.length} files:`, files.map(f => f.name));
        
        // Upload all files to storage first
        const storageFiles: any[] = [];
        
        for (const file of files) {
          const timestamp = Date.now();
          const fileName = `${timestamp}-${file.name}`;
          
          // Upload file to Supabase storage
          const { data: storageData, error: storageError } = await supabase.storage
            .from('documents')
            .upload(fileName, file);
            
          if (storageError) {
            console.error(`Failed to upload ${file.name}:`, storageError);
            toast({
              title: "Upload failed",
              description: `Failed to upload ${file.name}`,
              variant: "destructive",
            });
            continue;
          }
          
          // Get public URL
          const { data: urlData } = supabase.storage
            .from('documents')
            .getPublicUrl(fileName);
            
          storageFiles.push({
            name: file.name,
            type: file.type,
            size: file.size,
            storagePath: fileName,
            url: urlData.publicUrl
          });
        }
        
        // Find the XML file for parsing (if any)
        const xmlFile = files.find(f => f.name.toLowerCase().endsWith('.xml'));
        const primaryFile = xmlFile || files[0]; // Use XML file as primary, or first file if no XML
        const primaryStorageFile = storageFiles.find(f => f.name === primaryFile.name);
        
        const documentData = {
          fileName: baseName, // Use base name instead of primary file name
          fileType: primaryFile.type,
          fileSize: primaryFile.size,
          fileUrl: primaryStorageFile?.url, // Add the storage URL
          uploadedBy: user.email,
          uploadedAt: new Date().toISOString(),
        };

        // Parse XML content if we have an XML file
        const xmlFields = xmlFile ? await parseXMLContent(xmlFile) : [];
        
        // Show extracted data in toast
        if (xmlFields.length > 0) {
          console.log('📋 XML Fields for workflow:', xmlFields);
          toast({
            title: "XML Data Extracted",
            description: `Found ${xmlFields.length} fields: ${xmlFields.slice(0, 3).map(f => f.name).join(', ')}${xmlFields.length > 3 ? '...' : ''}`,
          });
        }
        
        const fullDocumentData = {
          ...documentData,
          files: storageFiles, // Include all uploaded files with URLs
          // Combine basic metadata with extracted XML fields
          fields: [
            { name: 'FileName', value: baseName }, // Use base name
            { name: 'FileType', value: primaryFile.type },
            { name: 'FileSize', value: `${(primaryFile.size / 1024 / 1024).toFixed(2)} MB` },
            { name: 'FileUrl', value: primaryStorageFile?.url }, // Add URL to fields
            { name: 'RelatedFiles', value: storageFiles.map(f => f.name).join(', ') },
            ...xmlFields
          ],
          metadata: {
            submittedBy: user.email,
            description: `Document: ${baseName}`,
            relatedFiles: storageFiles.map(f => ({
              name: f.name,
              size: f.size,
              type: f.type
            }))
          }
        };

        console.log(`📄 Document data for ${baseName}:`, {
          fileName: fullDocumentData.fileName,
          fileUrl: fullDocumentData.fileUrl,
          files: fullDocumentData.files
        });

        const instanceId = await startWorkflow(selectedWorkflow, fullDocumentData);
        console.log(`✅ Workflow instance created: ${instanceId} for group ${baseName}`);
        
        if (instanceId) {
          toast({
            title: "Workflow started",
            description: `Document group "${baseName}" is being processed through the workflow`,
          });
        } else {
          toast({
            title: "Processing failed",
            description: `Failed to process document group "${baseName}"`,
            variant: "destructive",
          });
        }
      }

      // Clear uploaded files and reload instances
      setUploadedFiles([]);
      setSelectedWorkflow("");
      loadWorkflowInstances();
      
    } catch (error) {
      console.error('Error processing files:', error);
      toast({
        title: "Processing failed",
        description: "An error occurred while processing the documents",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'active':
        return { icon: <Clock className="h-4 w-4 text-yellow-500" />, text: 'In Progress', color: 'text-yellow-600' };
      case 'completed':
        return { icon: <CheckCircle className="h-4 w-4 text-green-500" />, text: 'Completed', color: 'text-green-600' };
      case 'failed':
        return { icon: <AlertCircle className="h-4 w-4 text-red-500" />, text: 'Failed', color: 'text-red-600' };
      case 'cancelled':
        return { icon: <AlertCircle className="h-4 w-4 text-gray-500" />, text: 'Cancelled', color: 'text-gray-600' };
      default:
        return { icon: <FileText className="h-4 w-4" />, text: status, color: 'text-muted-foreground' };
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'processing':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-background p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 md:space-y-8">
        {/* Header */}
        <div className="dashboard-card rounded-2xl p-4 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="p-2 md:p-3 bg-blue-100 rounded-xl flex-shrink-0">
                <Upload className="h-6 w-6 md:h-8 md:w-8 text-blue-600" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-foreground">Document Processing</h1>
                <p className="text-muted-foreground text-sm md:text-lg">Upload and process documents</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={() => navigate('/')}
              className="flex items-center gap-2 hover:bg-primary hover:text-primary-foreground transition-colors w-fit"
              size="sm"
            >
              <Home className="h-4 w-4" />
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Home</span>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="upload" className="space-y-4 sm:space-y-6 md:space-y-8">
          <div className="flex justify-center">
            <TabsList className="grid w-full grid-cols-2 max-w-[400px] h-10 md:h-12 p-1">
              <TabsTrigger value="upload" className="text-xs sm:text-sm font-medium">Upload Documents</TabsTrigger>
              <TabsTrigger value="export" className="text-xs sm:text-sm font-medium">Export Completed</TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="upload" className="space-y-4 sm:space-y-6 md:space-y-8">
            <Card className="dashboard-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl">Upload Documents</CardTitle>
                <CardDescription className="text-base">
                  Drag and drop files or click to select. Supports PDF, images, and XML files.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6">
                <div
                  className={`border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 ${
                    isDragging
                      ? 'border-primary bg-primary/5 shadow-lg scale-105'
                      : 'border-muted-foreground/25 hover:border-primary/50'
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl w-fit mx-auto mb-6">
                    <Upload className="h-12 w-12 text-blue-600" />
                  </div>
                  <p className="text-xl font-semibold mb-3">
                    Drop files here or click to browse
                  </p>
                  <p className="text-base text-muted-foreground mb-6">
                    PDF, PNG, JPG, XML files up to 10MB each
                  </p>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,.xml"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload">
                    <Button 
                      variant="default" 
                      className="cursor-pointer bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg"
                      size="lg"
                    >
                      Browse Files
                    </Button>
                  </label>
                </div>

                {uploadedFiles.length > 0 && (
                  <div className="mt-8 space-y-6">
                    <h3 className="text-xl font-semibold">Selected Files ({uploadedFiles.length})</h3>
                    
                    <div className="space-y-2">
                      <Label htmlFor="workflow-select" className="text-base font-medium">Select Workflow</Label>
                      <Select value={selectedWorkflow} onValueChange={setSelectedWorkflow}>
                        <SelectTrigger className="h-12 text-base">
                          <SelectValue placeholder="Choose a workflow to process these documents" />
                        </SelectTrigger>
                        <SelectContent>
                          {workflows.map((workflow) => (
                            <SelectItem key={workflow.id} value={workflow.id}>
                              {workflow.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {selectedWorkflow && (
                        <p className="text-sm text-muted-foreground mt-2">
                          Documents will be processed through the selected workflow
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      {uploadedFiles.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <div className="flex items-center gap-3">
                            <FileText className="h-4 w-4" />
                            <div>
                              <p className="text-sm font-medium">{file.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {(file.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFile(index)}
                            disabled={loading}
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button 
                        onClick={processFiles} 
                        className="flex-1"
                        disabled={loading || !selectedWorkflow}
                      >
                        {loading ? "Processing..." : "Process Documents"}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => setUploadedFiles([])}
                        disabled={loading}
                      >
                        Clear All
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="export" className="space-y-4">
            <ExportCompletedDocuments workflows={workflows} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Documents;