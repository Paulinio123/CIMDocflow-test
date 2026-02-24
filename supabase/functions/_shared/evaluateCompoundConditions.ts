// Helper function to evaluate compound conditions with unified field mapping

interface Condition {
  xpath: string;
  operator: string;
  value: string;
  logic_operator?: 'AND' | 'OR'; // Connects this condition to the NEXT condition
}

interface CompoundConditions {
  conditions: Condition[];
}

// Unified field mappings - maps unified name to all possible format-specific names
const UNIFIED_FIELD_ALIASES: Record<string, string[]> = {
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
    'supplier_name', 'Crediteur naam', 'SupplierName', 'AccountingSupplierParty'
  ],
  'supplier_code': [
    'supplier_code', 'Crediteur code', 'SupplierVAT', 'CrediteurNummer'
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
    'wf_function', 'WF_Functie', 'Glyder_WFFunction', 'WFFunction', 'workflow_function', 'MetaData13'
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
    'boekjaar', 'Boekjaar', 'Jaar', 'jaar', 'year', 'Year'
  ],
  'year': [
    'year', 'Year', 'Jaar', 'jaar', 'boekjaar', 'Boekjaar'
  ],
  'periode': [
    'periode', 'Periode', 'period', 'Period'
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
    'opmerkingen', 'Opmerkingen'
  ],
  'post_blokkeren': [
    'post_blokkeren', 'Post blokkeren Dibis'
  ],
  'reden_blokkade': [
    'reden_blokkade', 'Reden blokkade'
  ],
  // MetaData fields - support various formats
  'metadata_01': ['metadata_01', 'MetaData01', 'Metadata01', 'metadata01'],
  'metadata_02': ['metadata_02', 'MetaData02', 'Metadata02', 'metadata02'],
  'metadata_03': ['metadata_03', 'MetaData03', 'Metadata03', 'metadata03'],
  'metadata_04': ['metadata_04', 'MetaData04', 'Metadata04', 'metadata04'],
  'metadata_05': ['metadata_05', 'MetaData05', 'Metadata05', 'metadata05'],
  'metadata_06': ['metadata_06', 'MetaData06', 'Metadata06', 'metadata06'],
  'metadata_07': ['metadata_07', 'MetaData07', 'Metadata07', 'metadata07'],
  'metadata_08': ['metadata_08', 'MetaData08', 'Metadata08', 'metadata08'],
  'metadata_09': ['metadata_09', 'MetaData09', 'Metadata09', 'metadata09'],
  'metadata_10': ['metadata_10', 'MetaData10', 'Metadata10', 'metadata10'],
  'metadata_11': ['metadata_11', 'MetaData11', 'Metadata11', 'metadata11'],
  'metadata_12': ['metadata_12', 'MetaData12', 'Metadata12', 'metadata12'],
  'metadata_13': ['metadata_13', 'MetaData13', 'Metadata13', 'metadata13'],
  'metadata_14': ['metadata_14', 'MetaData14', 'Metadata14', 'metadata14'],
  'metadata_15': ['metadata_15', 'MetaData15', 'Metadata15', 'metadata15'],
};

/**
 * Get field value from document data using unified field name
 * Checks all possible aliases for the unified field name
 */
function getUnifiedFieldValue(documentData: any, unifiedFieldName: string): string {
  if (!documentData) {
    console.log(`[Decision] getUnifiedFieldValue: documentData is null/undefined`);
    return '';
  }
  
  // Get all possible aliases for this unified field
  const aliases = UNIFIED_FIELD_ALIASES[unifiedFieldName] || [unifiedFieldName];
  console.log(`[Decision] Looking for field "${unifiedFieldName}" with aliases: ${JSON.stringify(aliases)}`);
  
  // Check top-level properties first
  for (const alias of aliases) {
    if (documentData[alias] !== undefined && documentData[alias] !== null) {
      console.log(`[Decision] Found top-level match: ${alias} = "${documentData[alias]}"`);
      return String(documentData[alias]);
    }
  }
  
  // Check fields array
  if (documentData.fields && Array.isArray(documentData.fields)) {
    console.log(`[Decision] Checking fields array (${documentData.fields.length} fields)`);
    for (const alias of aliases) {
      const field = documentData.fields.find((f: any) => f.name === alias);
      if (field?.value !== undefined && field?.value !== null) {
        console.log(`[Decision] Found field array match: ${alias} = "${field.value}"`);
        return String(field.value);
      }
    }
  }
  
  console.log(`[Decision] No match found for "${unifiedFieldName}"`);
  return '';
}

/**
 * Parse field name from legacy xpath format
 */
function parseXpathFieldName(xpath: string): string {
  // Legacy format: /Fields/Field[@Name="fieldname"]
  if (xpath.includes('@Name=')) {
    const nameMatch = xpath.match(/@Name="([^"]+)"/);
    if (nameMatch) {
      return nameMatch[1];
    }
  }
  // Return as-is for unified or simple field names
  return xpath;
}

export function evaluateCompoundConditions(
  compoundConditions: CompoundConditions,
  documentData: any
): boolean {
  const { conditions } = compoundConditions;

  if (!conditions || conditions.length === 0) {
    return false;
  }

  // Evaluate first condition
  let result = evaluateSingleCondition(conditions[0], documentData);

  // Process remaining conditions with their operators
  for (let i = 0; i < conditions.length - 1; i++) {
    const currentCondition = conditions[i];
    const nextCondition = conditions[i + 1];
    const nextResult = evaluateSingleCondition(nextCondition, documentData);
    
    const operator = currentCondition.logic_operator || 'AND';
    
    if (operator === 'AND') {
      result = result && nextResult;
    } else {
      // OR
      result = result || nextResult;
    }
  }

  return result;
}

/**
 * Parse a number string handling both US (1,234.56) and European (1.234,56) formats
 */
function parseNumber(value: string): number {
  if (!value || value.trim() === '') return NaN;
  
  let normalized = value.trim();
  
  // Check if it's European format (comma as decimal separator)
  // European: 1.234,56 or 1234,56
  // US: 1,234.56 or 1234.56
  
  const lastComma = normalized.lastIndexOf(',');
  const lastDot = normalized.lastIndexOf('.');
  
  if (lastComma > lastDot) {
    // European format: comma is the decimal separator
    // Remove thousand separators (dots) and replace comma with dot
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (lastDot > lastComma) {
    // US format: dot is the decimal separator
    // Remove thousand separators (commas)
    normalized = normalized.replace(/,/g, '');
  } else if (lastComma !== -1 && lastDot === -1) {
    // Only comma present - assume European decimal separator
    normalized = normalized.replace(',', '.');
  }
  // If only dot or neither, keep as is
  
  const result = Number(normalized);
  console.log(`[Decision] Parsed "${value}" -> ${result}`);
  return result;
}

function evaluateSingleCondition(
  condition: Condition,
  documentData: any
): boolean {
  // Parse the field name (handle legacy xpath format)
  const fieldName = parseXpathFieldName(condition.xpath);
  
  // Get field value using unified lookup
  const fieldValue = getUnifiedFieldValue(documentData, fieldName);
  
  console.log(`[Decision] Evaluating: ${fieldName} ${condition.operator} ${condition.value}`);
  console.log(`[Decision] Found value: "${fieldValue}"`);

  // Evaluate condition based on operator
  const operator = condition.operator;
  const expectedValue = condition.value;

  let result = false;
  
  switch (operator) {
    case '=':
      result = fieldValue === expectedValue;
      break;
    case '!=':
      result = fieldValue !== expectedValue;
      break;
    case '>':
      result = parseNumber(fieldValue) > parseNumber(expectedValue);
      break;
    case '<':
      result = parseNumber(fieldValue) < parseNumber(expectedValue);
      break;
    case '>=':
      result = parseNumber(fieldValue) >= parseNumber(expectedValue);
      break;
    case '<=':
      result = parseNumber(fieldValue) <= parseNumber(expectedValue);
      break;
    case 'contains':
      result = fieldValue.toLowerCase().includes(expectedValue.toLowerCase());
      break;
    case 'starts_with':
      result = fieldValue.toLowerCase().startsWith(expectedValue.toLowerCase());
      break;
    case 'ends_with':
      result = fieldValue.toLowerCase().endsWith(expectedValue.toLowerCase());
      break;
    case 'is_empty':
      result = fieldValue === '' || fieldValue === null || fieldValue === undefined;
      break;
    case 'is_not_empty':
      result = fieldValue !== '' && fieldValue !== null && fieldValue !== undefined;
      break;
    default:
      result = false;
  }
  
  console.log(`[Decision] Result: ${result}`);
  return result;
}
