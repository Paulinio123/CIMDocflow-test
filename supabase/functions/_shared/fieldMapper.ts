/**
 * Unified Field Mapper
 * 
 * Maps different XML format field names to a standardized internal format.
 * This ensures consistent field names regardless of import source.
 */

// Standard unified field names used throughout the application
export const UNIFIED_FIELDS = {
  // Identifiers
  INVOICE_NUMBER: 'invoice_number',
  ORDER_REFERENCE: 'order_reference',
  INVOICE_TYPE: 'invoice_type',
  
  // Dates
  INVOICE_DATE: 'invoice_date',
  DUE_DATE: 'due_date',
  DELIVERY_DATE: 'delivery_date',
  BOOKING_DATE: 'booking_date',
  
  // Supplier info
  SUPPLIER_NAME: 'supplier_name',
  SUPPLIER_VAT: 'supplier_vat',
  SUPPLIER_CODE: 'supplier_code',
  SUPPLIER_STREET: 'supplier_street',
  SUPPLIER_CITY: 'supplier_city',
  SUPPLIER_POSTAL_CODE: 'supplier_postal_code',
  SUPPLIER_COUNTRY: 'supplier_country',
  SUPPLIER_IBAN: 'supplier_iban',
  
  // Customer info
  CUSTOMER_NAME: 'customer_name',
  CUSTOMER_VAT: 'customer_vat',
  CUSTOMER_CODE: 'customer_code',
  
  // Amounts
  NET_AMOUNT: 'net_amount',
  TAX_AMOUNT: 'tax_amount',
  TOTAL_AMOUNT: 'total_amount',
  
  // General
  CURRENCY: 'currency',
  DESCRIPTION: 'description',
  ADMINISTRATION: 'administration',
  JOURNAL: 'journal',
  PERIOD: 'period',
  YEAR: 'year',
} as const;

// Field mappings from various formats to unified format
const FIELD_MAPPINGS: Record<string, string> = {
  // PEPPOL format mappings
  'InvoiceNumber': UNIFIED_FIELDS.INVOICE_NUMBER,
  'InvoiceDate': UNIFIED_FIELDS.INVOICE_DATE,
  'IssueDate': UNIFIED_FIELDS.INVOICE_DATE,
  'DueDate': UNIFIED_FIELDS.DUE_DATE,
  'DeliveryDate': UNIFIED_FIELDS.DELIVERY_DATE,
  'ActualDeliveryDate': UNIFIED_FIELDS.DELIVERY_DATE,
  'InvoiceTypeCode': UNIFIED_FIELDS.INVOICE_TYPE,
  'DocumentCurrencyCode': UNIFIED_FIELDS.CURRENCY,
  'Currency': UNIFIED_FIELDS.CURRENCY,
  'OrderReference': UNIFIED_FIELDS.ORDER_REFERENCE,
  'SupplierName': UNIFIED_FIELDS.SUPPLIER_NAME,
  'SupplierVAT': UNIFIED_FIELDS.SUPPLIER_VAT,
  'SupplierStreet': UNIFIED_FIELDS.SUPPLIER_STREET,
  'SupplierCity': UNIFIED_FIELDS.SUPPLIER_CITY,
  'SupplierPostalCode': UNIFIED_FIELDS.SUPPLIER_POSTAL_CODE,
  'SupplierCountry': UNIFIED_FIELDS.SUPPLIER_COUNTRY,
  'CustomerName': UNIFIED_FIELDS.CUSTOMER_NAME,
  'CustomerVAT': UNIFIED_FIELDS.CUSTOMER_VAT,
  'LineExtensionAmount': UNIFIED_FIELDS.NET_AMOUNT,
  'TaxExclusiveAmount': UNIFIED_FIELDS.NET_AMOUNT,
  'TaxAmount': UNIFIED_FIELDS.TAX_AMOUNT,
  'TaxInclusiveAmount': UNIFIED_FIELDS.TOTAL_AMOUNT,
  'PayableAmount': UNIFIED_FIELDS.TOTAL_AMOUNT,
  'IBAN': UNIFIED_FIELDS.SUPPLIER_IBAN,
  
  // Legacy (Dutch) format mappings
  'Factuurnummer': UNIFIED_FIELDS.INVOICE_NUMBER,
  'Factuurdatum': UNIFIED_FIELDS.INVOICE_DATE,
  'Factuurdatum WF': UNIFIED_FIELDS.INVOICE_DATE,
  'Vervaldatum': UNIFIED_FIELDS.DUE_DATE,
  'Boekdatum': UNIFIED_FIELDS.BOOKING_DATE,
  'Crediteur naam': UNIFIED_FIELDS.SUPPLIER_NAME,
  'Crediteur code': UNIFIED_FIELDS.SUPPLIER_CODE,
  'Klant naam': UNIFIED_FIELDS.CUSTOMER_NAME,
  'Klant code': UNIFIED_FIELDS.CUSTOMER_CODE,
  'Netto bedrag': UNIFIED_FIELDS.NET_AMOUNT,
  'BTW bedrag': UNIFIED_FIELDS.TAX_AMOUNT,
  'BTW Bedrag': UNIFIED_FIELDS.TAX_AMOUNT,
  'Bruto bedrag': UNIFIED_FIELDS.TOTAL_AMOUNT,
  'Factuurbedrag': UNIFIED_FIELDS.TOTAL_AMOUNT,
  'Valuta': UNIFIED_FIELDS.CURRENCY,
  'Omschrijving': UNIFIED_FIELDS.DESCRIPTION,
  'Opmerkingen': UNIFIED_FIELDS.DESCRIPTION,
  'Administratie': UNIFIED_FIELDS.ADMINISTRATION,
  'Dagboek': UNIFIED_FIELDS.JOURNAL,
  'Periode': UNIFIED_FIELDS.PERIOD,
  'Jaar': UNIFIED_FIELDS.YEAR,
  'boekjaar': UNIFIED_FIELDS.YEAR,
  'Boekjaar': UNIFIED_FIELDS.YEAR,
  'jaar': UNIFIED_FIELDS.YEAR,
  'Factuur soort': UNIFIED_FIELDS.INVOICE_TYPE,
  'Boekstuknummer': UNIFIED_FIELDS.ORDER_REFERENCE,
  'OrderNummer': UNIFIED_FIELDS.ORDER_REFERENCE,
  'IBANNummer': UNIFIED_FIELDS.SUPPLIER_IBAN,
  'BTWNummer': UNIFIED_FIELDS.SUPPLIER_VAT,
  'WF_gebruiker': 'wf_gebruiker',
  
  // Ketenstandaard format mappings
  'InvoiceTotals/TotalInvoiceAmount': UNIFIED_FIELDS.TOTAL_AMOUNT,
  'InvoiceTotals/TotalNetLineAmount': UNIFIED_FIELDS.NET_AMOUNT,
  'VATSubTotal/VATInformation/VATAmount': UNIFIED_FIELDS.TAX_AMOUNT,
  'Supplier/VATRegistrationNumber': UNIFIED_FIELDS.SUPPLIER_VAT,
  'Supplier/AccountInformation/IBAN': UNIFIED_FIELDS.SUPPLIER_IBAN,
  'Buyer/Name': UNIFIED_FIELDS.CUSTOMER_NAME,
  'Buyer/GLN': UNIFIED_FIELDS.CUSTOMER_CODE,
  'ProjectNumber': UNIFIED_FIELDS.ORDER_REFERENCE,
};

export interface ParsedField {
  name: string;
  value: string;
}

export interface NormalizedDocumentData {
  // Top-level unified fields for easy access
  invoice_number?: string;
  invoice_date?: string;
  due_date?: string;
  supplier_name?: string;
  supplier_code?: string;
  customer_name?: string;
  total_amount?: string;
  net_amount?: string;
  tax_amount?: string;
  currency?: string;
  order_reference?: string;
  description?: string;
  
  // Original fields array (preserved for backwards compatibility)
  fields: ParsedField[];
  
  // File information
  fileName?: string;
  fileType?: string;
  fileUrl?: string;
  files?: any[];
  
  // Import metadata
  import_source?: string;
  imported_at?: string;
  xml_content?: string;
  
  // Any other properties
  [key: string]: any;
}

/**
 * Get the unified field name for a given original field name
 */
export function getUnifiedFieldName(originalName: string): string {
  return FIELD_MAPPINGS[originalName] || originalName;
}

/**
 * Normalize parsed fields to unified format
 * - Maps original field names to unified names
 * - Preserves original fields array for backwards compatibility
 * - Adds top-level properties for common fields
 */
export function normalizeFields(fields: ParsedField[]): { 
  normalizedFields: ParsedField[], 
  topLevelFields: Record<string, string> 
} {
  const normalizedFields: ParsedField[] = [];
  const topLevelFields: Record<string, string> = {};
  const seenUnifiedNames = new Set<string>();

  for (const field of fields) {
    const unifiedName = getUnifiedFieldName(field.name);
    
    // Add to normalized fields array with unified name
    normalizedFields.push({
      name: unifiedName,
      value: field.value
    });
    
    // Also keep original field name if different (for backwards compatibility)
    if (unifiedName !== field.name) {
      normalizedFields.push({
        name: field.name,
        value: field.value
      });
    }
    
    // Add to top-level fields (first value wins for duplicates)
    if (!seenUnifiedNames.has(unifiedName)) {
      topLevelFields[unifiedName] = field.value;
      seenUnifiedNames.add(unifiedName);
    }
  }

  return { normalizedFields, topLevelFields };
}

/**
 * Create a normalized document data object from parsed fields and file info
 */
export function createNormalizedDocumentData(
  parsedFields: ParsedField[],
  fileInfo: {
    fileName?: string;
    fileType?: string;
    fileUrl?: string;
    files?: any[];
    xmlContent?: string;
    importSource?: string;
  }
): NormalizedDocumentData {
  const { normalizedFields, topLevelFields } = normalizeFields(parsedFields);

  return {
    // Spread top-level unified fields
    ...topLevelFields,
    
    // Original fields array for backwards compatibility
    fields: normalizedFields,
    
    // File information
    fileName: fileInfo.fileName,
    fileType: fileInfo.fileType,
    fileUrl: fileInfo.fileUrl,
    files: fileInfo.files,
    
    // Import metadata
    import_source: fileInfo.importSource || 'api',
    imported_at: new Date().toISOString(),
    xml_content: fileInfo.xmlContent,
  };
}

/**
 * Get a field value from document data using unified or original field name
 * Checks both top-level properties and fields array
 */
export function getFieldValue(documentData: any, fieldName: string): string | undefined {
  if (!documentData) return undefined;
  
  // First check if there's a top-level property
  const unifiedName = getUnifiedFieldName(fieldName);
  if (documentData[unifiedName] !== undefined) {
    return documentData[unifiedName];
  }
  
  // Check original field name as top-level property
  if (documentData[fieldName] !== undefined) {
    return documentData[fieldName];
  }
  
  // Check fields array with unified name
  if (documentData.fields && Array.isArray(documentData.fields)) {
    const field = documentData.fields.find((f: ParsedField) => 
      f.name === unifiedName || f.name === fieldName
    );
    if (field) return field.value;
  }
  
  return undefined;
}

/**
 * Get invoice number from document data (convenience function)
 */
export function getInvoiceNumber(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.INVOICE_NUMBER) ||
         getFieldValue(documentData, 'InvoiceNumber') ||
         getFieldValue(documentData, 'Factuurnummer');
}

/**
 * Get supplier name from document data (convenience function)
 */
export function getSupplierName(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.SUPPLIER_NAME) ||
         getFieldValue(documentData, 'SupplierName') ||
         getFieldValue(documentData, 'Crediteur naam');
}

/**
 * Get total amount from document data (convenience function)
 */
export function getTotalAmount(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.TOTAL_AMOUNT) ||
         getFieldValue(documentData, 'PayableAmount') ||
         getFieldValue(documentData, 'TaxInclusiveAmount') ||
         getFieldValue(documentData, 'Factuurbedrag') ||
         getFieldValue(documentData, 'Bruto bedrag');
}
