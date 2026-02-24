import React, { useState, useEffect, useRef } from 'react';
import { Download, Eye, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useIsMobile } from '@/hooks/use-mobile';

interface PDFViewerProps {
  url: string;
  fileName?: string;
}

export const PDFViewer: React.FC<PDFViewerProps> = ({ url, fileName }) => {
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<'iframe' | 'download'>('iframe');
  const [loadError, setLoadError] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  // Use ref to track blob URL for proper cleanup (avoids stale closure)
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchPDF = async () => {
      try {
        setLoading(true);
        setFetchError(null);
        setLoadError(false);
        
        // Revoke previous blob URL before creating a new one
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
          setBlobUrl(null);
        }
        
        // Extract storage path from URL
        const urlParts = url.split('/documents/');
        if (urlParts.length !== 2) {
          throw new Error('Invalid storage URL format');
        }
        const storagePath = urlParts[1];
        
        console.log('Fetching PDF from storage:', storagePath);
        
        // Download file from Supabase Storage
        const { data, error } = await supabase.storage
          .from('documents')
          .download(storagePath);
        
        if (cancelled) return;
        
        if (error) {
          throw error;
        }
        
        if (!data) {
          throw new Error('No data received from storage');
        }
        
        // Create blob URL
        const blob = new Blob([data], { type: 'application/pdf' });
        const newBlobUrl = URL.createObjectURL(blob);
        blobUrlRef.current = newBlobUrl;
        setBlobUrl(newBlobUrl);
        
      } catch (error) {
        if (cancelled) return;
        console.error('Error fetching PDF:', error);
        setFetchError(error instanceof Error ? error.message : 'Failed to load PDF');
        setLoadError(true);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    
    if (url && viewMode === 'iframe') {
      fetchPDF();
    }
    
    // Cleanup blob URL on unmount or URL change
    return () => {
      cancelled = true;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [url, viewMode]);

  const downloadPDF = () => {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'document.pdf';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const openInNewTab = () => {
    window.open(url, '_blank');
  };

  const handleIframeError = () => {
    setLoadError(true);
    setViewMode('download');
  };

  if (loading && !isMobile) {
    return (
      <div className="bg-muted rounded-lg flex items-center justify-center h-full min-h-[300px]">
        <div className="text-center">
          <Loader2 className="h-6 w-6 md:h-8 md:w-8 animate-spin mx-auto mb-2 text-primary" />
          <p className="text-sm text-muted-foreground">Loading PDF...</p>
        </div>
      </div>
    );
  }

  // On mobile, show download/open buttons prominently since iframe doesn't work well
  if (isMobile || viewMode === 'download' || loadError) {
    return (
      <div className="bg-muted rounded-lg p-4 sm:p-6 h-full flex flex-col">
        <Alert className="mb-4">
          <AlertDescription>
            {isMobile 
              ? "Tik op een knop hieronder om de PDF te bekijken." 
              : loadError 
                ? "PDF kon niet inline worden weergegeven. Je kunt het downloaden of openen in een nieuw tabblad." 
                : "Download of open de PDF om deze te bekijken."}
          </AlertDescription>
        </Alert>
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <Button onClick={openInNewTab} className="flex-1 h-16 sm:h-auto text-base" size="lg">
            <ExternalLink className="h-5 w-5 mr-2" />
            Open PDF
          </Button>
          <Button onClick={downloadPDF} variant="outline" className="flex-1 h-16 sm:h-auto text-base" size="lg">
            <Download className="h-5 w-5 mr-2" />
            Download PDF
          </Button>
        </div>
        {(loadError && !isMobile) && (
          <Button onClick={() => { setLoadError(false); setViewMode('iframe'); }} variant="ghost" size="sm" className="mt-4">
            <Eye className="h-4 w-4 mr-2" />
            Probeer inline weergave
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-muted rounded-lg overflow-hidden flex flex-col h-full">
      {/* PDF Controls */}
      <div className="flex items-center justify-between p-2 sm:p-3 bg-background border-b flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-medium truncate">
            {fileName || 'Document.pdf'}
          </span>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          <Button onClick={downloadPDF} variant="ghost" size="sm" className="h-8 w-8 p-0 sm:h-auto sm:w-auto sm:px-3">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline ml-2">Download</span>
          </Button>
          <Button onClick={openInNewTab} variant="ghost" size="sm" className="h-8 w-8 p-0 sm:h-auto sm:w-auto sm:px-3">
            <ExternalLink className="h-4 w-4" />
            <span className="hidden sm:inline ml-2">Open</span>
          </Button>
        </div>
      </div>

      {/* PDF Document - uses flex-1 to fill available space */}
      <div className="flex-1 min-h-0 overflow-auto">
        <iframe
          src={blobUrl ? `${blobUrl}#view=FitH` : `${url}#view=FitH`}
          width="100%"
          height="100%"
          title={fileName || 'PDF Document'}
          onError={handleIframeError}
          className="border-0 min-h-full"
          style={{ minHeight: '100%' }}
        />
      </div>
    </div>
  );
};