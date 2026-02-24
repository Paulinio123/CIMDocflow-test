import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Download, FileText, Package, Table } from "lucide-react";
import { format } from "date-fns";

interface Workflow {
  id: string;
  name: string;
}

interface ExportCompletedDocumentsProps {
  workflows: Workflow[];
}

export const ExportCompletedDocuments = ({ workflows }: ExportCompletedDocumentsProps) => {
  const { toast } = useToast();
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>("ALL_WORKFLOWS");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [exportFormat, setExportFormat] = useState<string>("auto");
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      // Build query parameters
      const params = new URLSearchParams();
      if (selectedWorkflow && selectedWorkflow !== 'ALL_WORKFLOWS') {
        params.append('workflow_id', selectedWorkflow);
      }
      if (fromDate) params.append('from_date', fromDate);
      if (toDate) params.append('to_date', toDate);
      params.append('format', exportFormat);

      console.log('Starting export with params:', Object.fromEntries(params));

      // Call the export edge function with query parameters
      const exportUrl = `https://localhost:51244/functions/v1/export-completed-documents?${params.toString()}`;
      
      const response = await fetch(exportUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Export failed: ${response.status} ${response.statusText}`);
      }

      const exportData = await response.json();
      const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
      let filename = `completed_documents_${timestamp}`;
      let contentType = 'application/json';
      let content = JSON.stringify(exportData, null, 2);

      if (exportFormat === 'csv') {
        filename += '.csv';
        contentType = 'text/csv';
        // The CSV content would be returned directly from the function
        content = typeof exportData === 'string' ? exportData : JSON.stringify(exportData);
      } else {
        filename += '.json';
      }

      // Create and trigger download
      const blob = new Blob([content], { type: contentType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: `Downloaded ${exportData.total_documents || 'completed'} documents as ${exportFormat.toUpperCase()}`,
      });

    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export completed documents. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // For direct API URL access (when running locally)
  const handleDirectExport = async () => {
    const params = new URLSearchParams();
    if (selectedWorkflow && selectedWorkflow !== 'ALL_WORKFLOWS') {
      params.append('workflow_id', selectedWorkflow);
    }
    if (fromDate) params.append('from_date', fromDate);
    if (toDate) params.append('to_date', toDate);
    params.append('format', exportFormat);

    const exportUrl = `https://localhost:51244/functions/v1/export-completed-documents?${params.toString()}`;
    
    // Open in new window for download
    window.open(exportUrl, '_blank');
    
    toast({
      title: "Export Started",
      description: "Opening export URL in new window for download",
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          Export Completed Documents
        </CardTitle>
        <CardDescription>
          Download completed workflow documents including PDFs, XMLs, and processing history
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="workflow">Workflow (Optional)</Label>
            <Select value={selectedWorkflow} onValueChange={setSelectedWorkflow}>
              <SelectTrigger>
                <SelectValue placeholder="All workflows" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL_WORKFLOWS">All workflows</SelectItem>
                {workflows.map((workflow) => (
                  <SelectItem key={workflow.id} value={workflow.id}>
                    {workflow.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="format">Export Format</Label>
            <Select value={exportFormat} onValueChange={setExportFormat}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-emerald-500" />
                    <span>Auto Export to Docflowuit (Recommended)</span>
                  </div>
                </SelectItem>
                <SelectItem value="json">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-500" />
                    <span>JSON (Detailed)</span>
                  </div>
                </SelectItem>
                <SelectItem value="csv">
                  <div className="flex items-center gap-2">
                    <Table className="h-4 w-4 text-green-500" />
                    <span>CSV (Summary)</span>
                  </div>
                </SelectItem>
                <SelectItem value="zip">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-purple-500" />
                    <span>ZIP Package (Legacy)</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="from-date">From Date (Optional)</Label>
            <Input
              id="from-date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="to-date">To Date (Optional)</Label>
            <Input
              id="to-date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>

        {/* Export Information */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h4 className="font-medium mb-2">
            {exportFormat === 'auto' 
              ? 'Auto Export to Docflowuit includes:' 
              : "What's included in the export:"
            }
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
            {exportFormat === 'auto' ? (
              <>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-500" />
                  <span>Original file names from import</span>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-emerald-500" />
                  <span>Automatic Docflowuit export</span>
                </div>
                <div className="flex items-center gap-2">
                  <Table className="h-4 w-4 text-emerald-500" />
                  <span>Complete workflow history in XML</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-500" />
                  <span>Original PDF/XML files</span>
                </div>
                <div className="flex items-center gap-2">
                  <Table className="h-4 w-4 text-green-500" />
                  <span>Complete workflow history</span>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-purple-500" />
                  <span>Comments & approvals</span>
                </div>
              </>
            )}
          </div>
          {exportFormat === 'auto' && (
            <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded text-sm">
              <p className="font-medium text-amber-800 dark:text-amber-200 mb-1">
                ⚠️ Important: Export Process
              </p>
              <div className="text-amber-700 dark:text-amber-300 space-y-1 text-xs">
                <p>• Downloads JSON file with file contents and paths</p>
                <p>• Contains PDF data and XML with complete workflow history</p>
                <p>• Target path: E:\KCN_Share\Docflowuit\[workflow_folder]\</p>
                <p>• You need to extract the files from JSON to your server directory</p>
                <p>• Files maintain original import names (e.g., 77.pdf, 77.xml)</p>
              </div>
            </div>
          )}
        </div>

        {/* Export Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button 
            onClick={handleExport} 
            disabled={loading}
            className="flex-1"
          >
            {loading ? "Exporting..." : "Export via Function"}
          </Button>
          
          <Button 
            onClick={handleDirectExport} 
            variant="outline"
            className="flex-1"
          >
            Direct Download URL
          </Button>
        </div>

        {/* Usage Instructions */}
        <div className="text-xs text-muted-foreground bg-blue-50 dark:bg-blue-950/20 p-3 rounded">
          <p className="font-medium mb-1">For Local Development:</p>
          <p>Use "Direct Download URL" to open the export API endpoint directly in your browser. 
          This is useful when running locally as it bypasses any CORS restrictions.</p>
        </div>
      </CardContent>
    </Card>
  );
};