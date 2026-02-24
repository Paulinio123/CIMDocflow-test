import html2pdf from 'html2pdf.js';

export interface PdfExportOptions {
  filename: string;
  format: 'full' | 'leaflet' | 'quick-ref';
  margin?: number;
}

export const exportToPdf = (elementId: string, options: PdfExportOptions) => {
  const element = document.getElementById(elementId);
  if (!element) {
    console.error(`Element with id "${elementId}" not found`);
    return Promise.reject(new Error(`Element not found: ${elementId}`));
  }

  // Add format-specific class for leaflet (hides screenshots)
  const isLeaflet = options.format === 'leaflet';
  if (isLeaflet) {
    element.classList.add('pdf-leaflet-format');
  }

  const pdfOptions = {
    margin: options.margin || 10,
    filename: options.filename,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff',
      imageTimeout: 15000,
      removeContainer: true,
      scrollY: -window.scrollY,
      scrollX: -window.scrollX,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight
    },
    jsPDF: { 
      unit: 'mm' as const, 
      format: 'a4' as const, 
      orientation: 'portrait' as const,
      compress: true
    },
    pagebreak: { 
      mode: ['avoid-all', 'css', 'legacy'],
      before: '.page-break-before',
      after: '.page-break-after',
      avoid: ['.screenshot-container', 'img']
    }
  };

  return html2pdf()
    .set(pdfOptions)
    .from(element)
    .save()
    .then(() => {
      // Remove the class after export
      if (isLeaflet) {
        element.classList.remove('pdf-leaflet-format');
      }
    })
    .catch((error: Error) => {
      // Remove the class on error too
      if (isLeaflet) {
        element.classList.remove('pdf-leaflet-format');
      }
      throw error;
    });
};
