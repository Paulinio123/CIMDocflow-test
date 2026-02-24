import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, BookOpen, FileCheck, Printer } from "lucide-react";
import { exportToPdf } from "@/utils/pdfExport";
import { toast } from "sonner";

export const DownloadOptions = () => {
  const handleExportFull = async () => {
    toast.info("Genereren...", { description: "Volledige handleiding wordt gegenereerd" });
    try {
      await exportToPdf('user-guide-full-export', {
        filename: 'CIM-Docflow-Handleiding-Volledig.pdf',
        format: 'full'
      });
      toast.success("PDF gegenereerd", { description: "Download wordt gestart" });
    } catch (error) {
      toast.error("Fout bij genereren PDF", { description: "Probeer het opnieuw" });
      console.error(error);
    }
  };

  const handleExportLeaflet = async () => {
    toast.info("Genereren...", { description: "Compact leaflet wordt gegenereerd" });
    try {
      await exportToPdf('user-guide-full-export', {
        filename: 'CIM-Docflow-Leaflet.pdf',
        format: 'leaflet',
        margin: 5
      });
      toast.success("PDF gegenereerd", { description: "Download wordt gestart" });
    } catch (error) {
      toast.error("Fout bij genereren PDF", { description: "Probeer het opnieuw" });
      console.error(error);
    }
  };

  const handleExportFunctionGuide = async () => {
    toast.info("Genereren...", { description: "Function Guide wordt gegenereerd" });
    try {
      await exportToPdf('function-screenshot-guide-export', {
        filename: 'CIM-Docflow-Function-Guide.pdf',
        format: 'full'
      });
      toast.success("PDF gegenereerd", { description: "Download wordt gestart" });
    } catch (error) {
      toast.error("Fout bij genereren PDF", { description: "Probeer het opnieuw" });
      console.error(error);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Download Opties</CardTitle>
        <CardDescription>
          Exporteer de handleiding in verschillende formats voor offline gebruik
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Button onClick={handleExportFull} className="h-auto py-4 flex-col items-start gap-2">
            <div className="flex items-center gap-2 w-full">
              <FileText className="h-5 w-5" />
              <span className="font-semibold">Volledige Handleiding</span>
            </div>
            <span className="text-xs text-left opacity-90">
              Alle secties, ~15-20 pagina's, gedetailleerd
            </span>
          </Button>

          <Button onClick={handleExportLeaflet} variant="outline" className="h-auto py-4 flex-col items-start gap-2">
            <div className="flex items-center gap-2 w-full">
              <BookOpen className="h-5 w-5" />
              <span className="font-semibold">Compact Leaflet</span>
            </div>
            <span className="text-xs text-left opacity-90">
              Highlights, ~6-8 pagina's, beknopt
            </span>
          </Button>

          <Button onClick={handleExportFunctionGuide} variant="secondary" className="h-auto py-4 flex-col items-start gap-2">
            <div className="flex items-center gap-2 w-full">
              <FileCheck className="h-5 w-5" />
              <span className="font-semibold">Function Guide</span>
            </div>
            <span className="text-xs text-left opacity-90">
              Visuele gids, ~10-12 pagina's, screenshots
            </span>
          </Button>

          <Button onClick={handlePrint} variant="outline" className="h-auto py-4 flex-col items-start gap-2 md:col-span-3">
            <div className="flex items-center gap-2 w-full justify-center">
              <Printer className="h-5 w-5" />
              <span className="font-semibold">Print Handleiding</span>
            </div>
            <span className="text-xs text-center opacity-90">
              Gebruik browser print functie voor direct printen
            </span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
