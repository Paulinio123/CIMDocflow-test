/**
 * Client-side Unified Field Mapper
 * 
 * Helper functions to access document data fields using unified names.
 * This ensures consistent field access regardless of XML format.
 */

// Standard unified field names
export const UNIFIED_FIELDS = {
  INVOICE_NUMBER: 'invoice_number',
  INVOICE_DATE: 'invoice_date',
  DUE_DATE: 'due_date',
  SUPPLIER_NAME: 'supplier_name',
  SUPPLIER_CODE: 'supplier_code',
  CUSTOMER_NAME: 'customer_name',
  TOTAL_AMOUNT: 'total_amount',
  NET_AMOUNT: 'net_amount',
  TAX_AMOUNT: 'tax_amount',
  CURRENCY: 'currency',
  ORDER_REFERENCE: 'order_reference',
  DESCRIPTION: 'description',
  IBAN: 'iban',
  VAT_NUMBER: 'vat_number',
  DELIVERY_DATE: 'delivery_date',
} as const;

// Unified field mappings - maps unified name to all possible format-specific names
// This MUST stay in sync with supabase/functions/_shared/evaluateCompoundConditions.ts
export const UNIFIED_FIELD_ALIASES: Record<string, string[]> = {
  'total_amount': [
    'total_amount', 'Factuurbedrag', 'Bruto bedrag', 'PayableAmount', 
    'TaxInclusiveAmount', 'TotalInvoiceAmount', 'InvoiceTotals/TotalInvoiceAmount',
    'Totaal'
  ],
  'net_amount': [
    'net_amount', 'Netto bedrag', 'TaxExclusiveAmount', 'LineExtensionAmount',
    'TotalNetLineAmount', 'InvoiceTotals/TotalNetLineAmount'
  ],
  'tax_amount': [
    'tax_amount', 'BTW bedrag', 'TaxAmount', 'VATAmount',
    'VATSubTotal/VATInformation/VATBaseAmount'
  ],
  'invoice_number': [
    'invoice_number', 'Factuurnummer', 'InvoiceNumber', 'ID', 'Boekstuknummer'
  ],
  'invoice_date': [
    'invoice_date', 'Factuurdatum', 'Factuurdatum WF', 'InvoiceDate', 'IssueDate', 
    'Datum', 'Boekdatum'
  ],
  'due_date': [
    'due_date', 'Vervaldatum', 'VervalDatum', 'DueDate'
  ],
  'supplier_name': [
    'supplier_name', 'Crediteur naam', 'SupplierName', 'AccountingSupplierParty',
    'MetaData08', 'sub_archive', 'Leverancier'
  ],
  'supplier_code': [
    'supplier_code', 'Crediteur code', 'SupplierVAT', 'CrediteurNummer',
    'creditor_number', 'MetaData07'
  ],
  'customer_name': [
    'customer_name', 'Klant naam', 'CustomerName', 'AccountingCustomerParty',
    'Buyer/Name'
  ],
  'currency': [
    'currency', 'Valuta', 'ValutaCode', 'Currency', 'DocumentCurrencyCode'
  ],
  'order_reference': [
    'order_reference', 'Ordernummer', 'OrderReference', 'BuyerOrderReference'
  ],
  'description': [
    'description', 'Omschrijving', 'Note', 'InvoiceDescription'
  ],
  'iban': [
    'iban', 'IBAN', 'PayeeFinancialAccount', 'Supplier/AccountInformation/IBAN'
  ],
  'vat_number': [
    'vat_number', 'BTW nummer', 'BTW nummer leverancier', 'SupplierVAT',
    'Supplier/VATRegistrationNumber', 'CompanyID'
  ],
  'delivery_date': [
    'delivery_date', 'Leverdatum', 'DeliveryDate', 'ActualDeliveryDate'
  ],
  'wf_function': [
    'wf_function', 'WF_Functie', 'Glyder_WFFunction', 'WFFunction'
  ],
  'wf_gebruiker': [
    'wf_gebruiker', 'WF_gebruiker', 'WF_Gebruiker', 'Gebruiker'
  ],
  'matched_invoice': [
    'matched_invoice', 'MatchedFactuur', 'InvoiceMatched'
  ],
  // Kombi-specific fields
  'administratie': [
    'administratie', 'Administratie'
  ],
  'dagboek': [
    'dagboek', 'Dagboek'
  ],
  'boekdatum': [
    'boekdatum', 'Boekdatum', 'Boekdatum WF'
  ],
  'afdeling': [
    'afdeling', 'Afdeling'
  ],
  'vestiging': [
    'vestiging', 'Vestiging'
  ],
  'boekjaar': [
    'boekjaar', 'Boekjaar'
  ],
  'periode': [
    'periode', 'Periode'
  ],
  'soort_factuur': [
    'soort_factuur', 'SoortFactuur', 'Factuur soort'
  ],
  'bedrag_kb': [
    'bedrag_kb', 'Bedrag KB'
  ],
  'bedrag_factuurkorting': [
    'bedrag_factuurkorting', 'Bedrag factuurkorting'
  ],
  'bedrag_delcredere': [
    'bedrag_delcredere', 'Bedrag delcredere'
  ],
  'opmerkingen': [
    'opmerkingen', 'Opmerkingen', 'Opmerking', 'description', 'Omschrijving', 'text_lines', 'Notes', 'Remark'
  ],
  'post_blokkeren': [
    'post_blokkeren', 'Post blokkeren Dibis'
  ],
  'reden_blokkade': [
    'reden_blokkade', 'Reden blokkade'
  ],
  'grootboeknummer': [
    'grootboeknummer', 'Grootboeknummer', 'gl_account', 'Grootboek', 'LedgerNumber', 'GeneralLedger'
  ],
  'grootboek_omschrijving': [
    'grootboek_omschrijving', 'Grootboek omschrijving', 'gl_workflow_description', 'WFOmschrijving', 'GLDescription'
  ],
};

interface ParsedField {
  name: string;
  value: string;
}

/**
 * Get a field value from document data using unified field lookup
 * Checks all possible aliases for the field name
 */
export function getFieldValue(documentData: any, fieldName: string): string | undefined {
  if (!documentData) return undefined;
  
  // Get all possible aliases for this field
  const aliases = UNIFIED_FIELD_ALIASES[fieldName] || [fieldName];
  
  // Check top-level properties first
  for (const alias of aliases) {
    if (documentData[alias] !== undefined && documentData[alias] !== null) {
      return String(documentData[alias]);
    }
  }
  
  // Check fields array
  if (documentData.fields && Array.isArray(documentData.fields)) {
    for (const alias of aliases) {
      const field = documentData.fields.find((f: ParsedField) => f.name === alias);
      if (field?.value !== undefined && field?.value !== null) {
        return field.value;
      }
    }
  }
  
  return undefined;
}

/**
 * Get invoice number from document data
 */
export function getInvoiceNumber(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.INVOICE_NUMBER);
}

/**
 * Get supplier name from document data
 */
export function getSupplierName(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.SUPPLIER_NAME);
}

/**
 * Get total amount from document data
 */
export function getTotalAmount(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.TOTAL_AMOUNT);
}

/**
 * Get invoice date from document data
 */
export function getInvoiceDate(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.INVOICE_DATE);
}

/**
 * Get currency from document data
 */
export function getCurrency(documentData: any): string | undefined {
  return getFieldValue(documentData, UNIFIED_FIELDS.CURRENCY);
}

/**
 * Get a display name for a document (invoice number or filename)
 */
export function getDocumentDisplayName(documentData: any): string {
  return getInvoiceNumber(documentData) || 
         documentData?.fileName || 
         'Document';
}
