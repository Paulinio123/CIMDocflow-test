import React, { useMemo } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface XmlFieldSelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  xmlData?: string;
  xmlFormat?: 'peppol' | 'legacy' | 'ketenstandaard' | 'agp';
}

// Unified field definitions - format-independent
const UNIFIED_FIELDS = [
  { 
    name: 'total_amount', 
    displayName: 'Total Amount', 
    description: 'Invoice total (Factuurbedrag, PayableAmount, TotalInvoiceAmount, TotaalFactuurbedrag)',
    group: 'Amounts' 
  },
  { 
    name: 'net_amount', 
    displayName: 'Net Amount', 
    description: 'Amount excl. tax (Netto bedrag, TaxExclusiveAmount, GrondSlag)',
    group: 'Amounts' 
  },
  { 
    name: 'tax_amount', 
    displayName: 'Tax Amount', 
    description: 'VAT/BTW amount (BTW bedrag, TaxAmount, BTWBedrag)',
    group: 'Amounts' 
  },
  { 
    name: 'invoice_number', 
    displayName: 'Invoice Number', 
    description: 'Invoice ID (Factuurnummer, InvoiceNumber)',
    group: 'Identifiers' 
  },
  { 
    name: 'invoice_date', 
    displayName: 'Invoice Date', 
    description: 'Issue date (Factuurdatum, IssueDate, FactuurDatum)',
    group: 'Dates' 
  },
  { 
    name: 'due_date', 
    displayName: 'Due Date', 
    description: 'Payment due date (Vervaldatum, DueDate, VervalDatum)',
    group: 'Dates' 
  },
  { 
    name: 'supplier_name', 
    displayName: 'Supplier Name', 
    description: 'Vendor name (Crediteur naam, SupplierName)',
    group: 'Parties' 
  },
  { 
    name: 'supplier_code', 
    displayName: 'Supplier Code', 
    description: 'Vendor ID (Crediteur code, CrediteurNummer, Leveranciernummer)',
    group: 'Parties' 
  },
  { 
    name: 'customer_name', 
    displayName: 'Customer Name', 
    description: 'Buyer name (Klant naam, CustomerName)',
    group: 'Parties' 
  },
  { 
    name: 'currency', 
    displayName: 'Currency', 
    description: 'Currency code (Valuta, DocumentCurrencyCode, ValutaCode)',
    group: 'General' 
  },
  { 
    name: 'order_reference', 
    displayName: 'Order Reference', 
    description: 'PO number (Ordernummer, OrderReference, OrderNummer)',
    group: 'Identifiers' 
  },
  { 
    name: 'description', 
    displayName: 'Description', 
    description: 'Invoice description (Omschrijving)',
    group: 'General' 
  },
  { 
    name: 'iban', 
    displayName: 'IBAN', 
    description: 'Bank account (IBAN)',
    group: 'Payment' 
  },
  { 
    name: 'vat_number', 
    displayName: 'VAT Number', 
    description: 'Supplier VAT (BTW nummer, SupplierVAT)',
    group: 'Identifiers' 
  },
  { 
    name: 'delivery_date', 
    displayName: 'Delivery Date', 
    description: 'Goods delivery date (Leverdatum, DeliveryDate)',
    group: 'Dates' 
  },
  { 
    name: 'wf_function', 
    displayName: 'WF Function', 
    description: 'Workflow function (WF_Functie, Glyder_WFFunction)',
    group: 'Workflow' 
  },
  { 
    name: 'wf_gebruiker', 
    displayName: 'WF Gebruiker', 
    description: 'Workflow user (WF_gebruiker, WF_Gebruiker)',
    group: 'Workflow' 
  },
  { 
    name: 'matched_invoice', 
    displayName: 'Matched Invoice', 
    description: 'Invoice matched (MatchedFactuur)',
    group: 'Workflow' 
  },
  // Kombi-specific fields
  { 
    name: 'administratie', 
    displayName: 'Administratie', 
    description: 'Administration code',
    group: 'Organization' 
  },
  { 
    name: 'dagboek', 
    displayName: 'Dagboek', 
    description: 'Journal code',
    group: 'Organization' 
  },
  { 
    name: 'boekdatum', 
    displayName: 'Boekdatum', 
    description: 'Booking date (Boekdatum WF)',
    group: 'Dates' 
  },
  { 
    name: 'afdeling', 
    displayName: 'Afdeling', 
    description: 'Department',
    group: 'Organization' 
  },
  { 
    name: 'vestiging', 
    displayName: 'Vestiging', 
    description: 'Branch/Location',
    group: 'Organization' 
  },
  { 
    name: 'boekjaar', 
    displayName: 'Boekjaar', 
    description: 'Fiscal year',
    group: 'Organization' 
  },
  { 
    name: 'periode', 
    displayName: 'Periode', 
    description: 'Period',
    group: 'Organization' 
  },
  { 
    name: 'soort_factuur', 
    displayName: 'Soort Factuur', 
    description: 'Invoice type (SoortFactuur, Factuur soort, Soort)',
    group: 'General' 
  },
  { 
    name: 'bedrag_kb', 
    displayName: 'Bedrag KB', 
    description: 'KB Amount (KredietBeperkingBedrag)',
    group: 'Amounts' 
  },
  { 
    name: 'bedrag_factuurkorting', 
    displayName: 'Bedrag Factuurkorting', 
    description: 'Invoice discount amount (BetaalKortingBedrag)',
    group: 'Amounts' 
  },
  { 
    name: 'bedrag_delcredere', 
    displayName: 'Bedrag Delcredere', 
    description: 'Delcredere amount',
    group: 'Amounts' 
  },
  { 
    name: 'opmerkingen', 
    displayName: 'Opmerkingen', 
    description: 'Comments/Remarks (TekstRegels)',
    group: 'General' 
  },
  { 
    name: 'post_blokkeren', 
    displayName: 'Post Blokkeren', 
    description: 'Post blocking (Post blokkeren Dibis)',
    group: 'Workflow' 
  },
  { 
    name: 'reden_blokkade', 
    displayName: 'Reden Blokkade', 
    description: 'Block reason',
    group: 'Workflow' 
  },
  // AGP-specific fields
  { 
    name: 'betaal_kenmerk', 
    displayName: 'Betaal Kenmerk', 
    description: 'Payment reference (BetaalKenmerk)',
    group: 'Payment' 
  },
  { 
    name: 'unique_id', 
    displayName: 'Unique ID', 
    description: 'Unique document identifier (UniqueID)',
    group: 'Identifiers' 
  },
  { 
    name: 'url', 
    displayName: 'Document URL', 
    description: 'Path to document file (URL)',
    group: 'General' 
  },
  { 
    name: 'archive', 
    displayName: 'Archive', 
    description: 'Archive year (Glyder Archive)',
    group: 'Glyder' 
  },
  { 
    name: 'sub_archive', 
    displayName: 'Sub Archive', 
    description: 'Sub archive / Supplier (Glyder SubArchive)',
    group: 'Glyder' 
  },
  { 
    name: 'invoice_id', 
    displayName: 'Invoice ID', 
    description: 'Glyder Invoice ID (InvoiceID)',
    group: 'Glyder' 
  },
  { 
    name: 'grootboek_nummer', 
    displayName: 'Grootboek Nummer', 
    description: 'General ledger account number',
    group: 'Accounting' 
  },
  { 
    name: 'filiaal_code', 
    displayName: 'Filiaal Code', 
    description: 'Branch code (FiliaalCode)',
    group: 'Organization' 
  },
  { 
    name: 'btw_percentage', 
    displayName: 'BTW Percentage', 
    description: 'VAT percentage',
    group: 'Amounts' 
  },
  { 
    name: 'artikel_code', 
    displayName: 'Artikel Code', 
    description: 'Article/Product code (ArtikelCode)',
    group: 'Articles' 
  },
  { 
    name: 'artikel_naam', 
    displayName: 'Artikel Naam', 
    description: 'Article/Product name (Artikel)',
    group: 'Articles' 
  },
  { 
    name: 'aantal', 
    displayName: 'Aantal', 
    description: 'Quantity (Aantal)',
    group: 'Articles' 
  },
  { 
    name: 'bruto_prijs', 
    displayName: 'Bruto Prijs', 
    description: 'Gross price (BrutoPrijs)',
    group: 'Articles' 
  },
  { 
    name: 'netto_prijs', 
    displayName: 'Netto Prijs', 
    description: 'Net price (NettoPrijs)',
    group: 'Articles' 
  },
  { 
    name: 'pakbon_nummer', 
    displayName: 'Pakbon Nummer', 
    description: 'Packing slip number (PakbonNummer)',
    group: 'Identifiers' 
  },
  // MetaData fields 01-16
  { name: 'metadata_01', displayName: 'MetaData01', description: 'Archive year', group: 'MetaData' },
  { name: 'metadata_02', displayName: 'MetaData02', description: 'Supplier info', group: 'MetaData' },
  { name: 'metadata_03', displayName: 'MetaData03', description: 'Administration', group: 'MetaData' },
  { name: 'metadata_04', displayName: 'MetaData04', description: 'Invoice number', group: 'MetaData' },
  { name: 'metadata_05', displayName: 'MetaData05', description: 'Invoice date', group: 'MetaData' },
  { name: 'metadata_06', displayName: 'MetaData06', description: 'Total amount', group: 'MetaData' },
  { name: 'metadata_07', displayName: 'MetaData07', description: 'Supplier code', group: 'MetaData' },
  { name: 'metadata_08', displayName: 'MetaData08', description: 'Supplier name', group: 'MetaData' },
  { name: 'metadata_09', displayName: 'MetaData09', description: 'Due date', group: 'MetaData' },
  { name: 'metadata_10', displayName: 'MetaData10', description: 'Boolean flag', group: 'MetaData' },
  { name: 'metadata_11', displayName: 'MetaData11', description: 'Glyder Invoice ID', group: 'MetaData' },
  { name: 'metadata_12', displayName: 'MetaData12', description: 'Unique ID', group: 'MetaData' },
  { name: 'metadata_13', displayName: 'MetaData13', description: 'Custom field', group: 'MetaData' },
  { name: 'metadata_14', displayName: 'MetaData14', description: 'Amount difference', group: 'MetaData' },
  { name: 'metadata_15', displayName: 'MetaData15', description: 'Code field', group: 'MetaData' },
  { name: 'metadata_16', displayName: 'MetaData16', description: 'Custom field', group: 'MetaData' },
];

export const XmlFieldSelector: React.FC<XmlFieldSelectorProps> = ({
  value,
  onValueChange,
  placeholder = "Select field",
  xmlData,
  xmlFormat = 'peppol'
}) => {
  // Group fields for better organization
  const groupedFields = useMemo(() => {
    const groups: Record<string, typeof UNIFIED_FIELDS> = {};
    
    UNIFIED_FIELDS.forEach(field => {
      const group = field.group || 'General';
      if (!groups[group]) groups[group] = [];
      groups[group].push(field);
    });
    
    return groups;
  }, []);

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-80">
        {Object.entries(groupedFields).map(([groupName, fields]) => (
          <div key={groupName}>
            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
              {groupName}
            </div>
            {fields.map((field) => (
              <SelectItem 
                key={field.name} 
                value={field.name}
                className="pl-4"
              >
                <div className="flex flex-col items-start">
                  <span className="font-medium">{field.displayName}</span>
                  <span className="text-xs text-muted-foreground">
                    {field.description}
                  </span>
                </div>
              </SelectItem>
            ))}
          </div>
        ))}
      </SelectContent>
    </Select>
  );
};
