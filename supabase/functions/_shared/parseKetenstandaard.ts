// Shared ketenstandaard XML parser for Deno edge functions
import { DOMParser, Element, Document } from 'https://deno.land/x/deno_dom@v0.1.38/deno-dom-wasm.ts';

export function parseKetenstandaardXML(xmlContent: string): any[] {
  const fields: any[] = [];
  
  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlContent, 'text/xml');
    
    if (!xmlDoc) {
      console.error('Failed to parse XML document');
      return fields;
    }
    
    // Helper functions
    const text = (el?: Element | null) => (el?.textContent || '').trim();
    const first = (tag: string, root: Document | Element = xmlDoc) => 
      root.getElementsByTagName(tag)?.[0];
    
    // Extract fields from ketenstandaard format
    const invoiceNumber = text(first('InvoiceNumber'));
    const invoiceDate = text(first('InvoiceDate'));
    const deliveryDate = text(first('DeliveryDate'));
    const currency = text(first('Currency'));
    const projectNumber = text(first('ProjectNumber'));
    
    // Supplier information
    const supplier = first('Supplier');
    const supplierVat = text(supplier?.getElementsByTagName('VATRegistrationNumber')?.[0]);
    const supplierIban = text(supplier?.getElementsByTagName('IBAN')?.[0]);
    
    // Buyer information
    const buyer = first('Buyer');
    const buyerGLN = text(buyer?.getElementsByTagName('GLN')?.[0]);
    const buyerCountry = text(buyer?.getElementsByTagName('Country')?.[0]);
    
    // Invoice totals
    const invoiceTotals = first('InvoiceTotals');
    const totalAmount = text(invoiceTotals?.getElementsByTagName('TotalInvoiceAmount')?.[0]);
    const netAmount = text(invoiceTotals?.getElementsByTagName('TotalNetLineAmount')?.[0]);
    const vatAmount = text(invoiceTotals?.getElementsByTagName('TotalVATAmount')?.[0]);
    
    // VAT information
    const vatSubTotal = first('VATSubTotal');
    const vatInfo = vatSubTotal?.getElementsByTagName('VATInformation')?.[0];
    const vatPercentage = text(vatInfo?.getElementsByTagName('VATPercentage')?.[0]);
    const vatBaseAmount = text(vatInfo?.getElementsByTagName('VATBaseAmount')?.[0]);
    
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
    
    // Map to field format
    const push = (name: string, value?: string) => { 
      if (value) fields.push({ name, value }); 
    };
    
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
    
    console.log('✅ Total ketenstandaard fields extracted:', fields.length);
  } catch (error) {
    console.error('Error parsing ketenstandaard XML:', error);
  }
  
  return fields;
}

// Helper to get field value by XPath-like selector
export function getKetenstandaardFieldValue(fields: any[], xpath: string): string | undefined {
  // For ketenstandaard, the xpath is the tag path (e.g., 'InvoiceNumber' or 'Supplier/VATRegistrationNumber')
  // We map this to field names
  const fieldMappings: Record<string, string> = {
    'InvoiceNumber': 'Factuurnummer',
    'InvoiceDate': 'Factuurdatum WF',
    'DeliveryDate': 'Leverdatum',
    'Currency': 'Valuta',
    'ProjectNumber': 'Projectnummer',
    'Supplier/VATRegistrationNumber': 'BTW nummer leverancier',
    'Supplier/AccountInformation/IBAN': 'IBAN',
    'Buyer/GLN': 'Koper GLN',
    'Buyer/Country': 'Koper land',
    'InvoiceTotals/TotalInvoiceAmount': 'Factuurbedrag',
    'InvoiceTotals/TotalNetLineAmount': 'Netto bedrag',
    'InvoiceTotals/TotalVATAmount': 'BTW bedrag',
    'VATSubTotal/VATInformation/VATPercentage': 'BTW percentage',
    'VATSubTotal/VATInformation/VATBaseAmount': 'BTW basis',
  };
  
  const fieldName = fieldMappings[xpath];
  if (!fieldName) return undefined;
  
  const field = fields.find((f: any) => f.name === fieldName);
  return field?.value;
}
