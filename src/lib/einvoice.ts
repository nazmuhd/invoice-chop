import type {
  BuyerType,
  InvoiceDoc,
  LineItem,
  Profile,
} from "../types";
import {
  formatAddress,
  formatDate,
  invoiceTotals,
  taxBreakdown,
  todayISO,
  type TaxBreakdown,
} from "./format";
import { safeCsvText } from "./sanitize";

export const DEFAULT_CLASSIFICATION = "022";
export const DEFAULT_TAX_TYPE = "02";

export const GENERAL_TIN = {
  public: "EI00000000010",
  foreignBuyer: "EI00000000020",
  foreignSupplier: "EI00000000030",
  government: "EI00000000040",
} as const;

export const CLASSIFICATION_CODES = [
  { code: "001", label: "Breastfeeding equipment" },
  { code: "002", label: "Child care centres and kindergartens fees" },
  { code: "003", label: "Computer, smartphone or tablet" },
  { code: "004", label: "Consolidated e-Invoice" },
  { code: "005", label: "Construction materials (MPC Act 1994, Fourth Schedule)" },
  { code: "006", label: "Disbursement" },
  { code: "007", label: "Donation" },
  { code: "008", label: "e-Commerce – e-Invoice to buyer / purchaser" },
  { code: "009", label: "e-Commerce – self-billed to seller, logistics, etc." },
  { code: "010", label: "Education fees" },
  { code: "011", label: "Goods on consignment (Consignor)" },
  { code: "012", label: "Goods on consignment (Consignee)" },
  { code: "013", label: "Gym membership" },
  { code: "014", label: "Insurance – education and medical benefits" },
  { code: "015", label: "Insurance – takaful or life insurance" },
  { code: "016", label: "Interest and financing expenses" },
  { code: "017", label: "Internet subscription" },
  { code: "018", label: "Land and building" },
  { code: "019", label: "Medical examination for learning disabilities" },
  { code: "020", label: "Medical examination or vaccination expenses" },
  { code: "021", label: "Medical expenses for serious diseases" },
  { code: "022", label: "Others" },
  { code: "023", label: "Petroleum operations (Petroleum Income Tax Act 1967)" },
  { code: "024", label: "Private retirement scheme or deferred annuity scheme" },
  { code: "025", label: "Motor vehicle" },
  { code: "026", label: "Books / journals / magazines / newspapers subscription" },
  { code: "027", label: "Reimbursement" },
  { code: "028", label: "Rental of motor vehicle" },
  { code: "029", label: "EV charging facilities" },
  { code: "030", label: "Repair and maintenance" },
  { code: "031", label: "Research and development" },
  { code: "032", label: "Foreign income" },
  { code: "033", label: "Self-billed – betting and gaming" },
  { code: "034", label: "Self-billed – importation of goods" },
  { code: "035", label: "Self-billed – importation of services" },
  { code: "036", label: "Self-billed – others" },
  { code: "037", label: "Self-billed – payment to agents / dealers / distributors" },
  { code: "038", label: "Sports equipment, rental and entry fees" },
  { code: "039", label: "Supporting equipment for disabled person" },
  { code: "040", label: "Approved provident fund voluntary contribution" },
  { code: "041", label: "Dental examination or treatment" },
  { code: "042", label: "Fertility treatment" },
  { code: "043", label: "Treatment, home care and daycare centres" },
  { code: "044", label: "Vouchers, gift cards, loyalty points, etc." },
  { code: "045", label: "Self-billed – non-monetary payment to agents" },
] as const;

export const TAX_TYPES = [
  { code: "01", label: "Sales Tax" },
  { code: "02", label: "Service Tax" },
  { code: "03", label: "Tourism Tax" },
  { code: "04", label: "High-Value Goods Tax" },
  { code: "05", label: "Sales Tax on Low Value Goods" },
  { code: "06", label: "Not Applicable" },
  { code: "E", label: "Tax Exemption" },
] as const;

export const INVOICE_TYPES = [
  { code: "01", label: "Invoice" },
  { code: "02", label: "Credit Note" },
  { code: "03", label: "Debit Note" },
  { code: "04", label: "Refund Note" },
] as const;

export const BUYER_TYPES: Array<{ value: BuyerType; label: string }> = [
  { value: "business", label: "Business (B2B)" },
  { value: "individual", label: "Individual (B2C)" },
  { value: "government", label: "Government / statutory body" },
  { value: "foreign", label: "Foreign buyer" },
];

export const PAYMENT_MODES = [
  "Bank Transfer",
  "Cash",
  "Cheque",
  "Credit Card",
  "Debit Card",
  "e-Wallet",
  "Others",
] as const;

export const BILLING_FREQUENCIES = [
  "Not Applicable",
  "Daily",
  "Weekly",
  "Biweekly",
  "Monthly",
  "Bimonthly",
  "Quarterly",
  "Half-yearly",
  "Yearly",
  "Others",
] as const;

export const EINVOICE_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "validated", label: "Validated" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export function classificationLabel(code: string): string {
  return (
    CLASSIFICATION_CODES.find((item) => item.code === code)?.label ?? "Unknown code"
  );
}

export function taxTypeLabel(code: string): string {
  return TAX_TYPES.find((item) => item.code === code)?.label ?? "Unknown tax type";
}

export function isClassificationCode(code: string): boolean {
  return CLASSIFICATION_CODES.some((item) => item.code === code);
}

export function isTaxTypeCode(code: string): boolean {
  return TAX_TYPES.some((item) => item.code === code);
}

export function isInvoiceTypeCode(code: string): boolean {
  return INVOICE_TYPES.some((item) => item.code === code);
}

export function isoCurrency(currency: string): string {
  return currency === "RM" ? "MYR" : currency;
}

/** New SSM business registration numbers are 12 digits. */
export function extractBrn(value: string): string {
  const match = value.match(/\d{12}/);
  if (match) return match[0];
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 ? digits : "";
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function tinLooksValid(value: string): boolean {
  const tin = value.trim().toUpperCase().replace(/[\s-]/g, "");
  if (!tin) return false;
  if (Object.values(GENERAL_TIN).some((general) => general === tin)) return true;
  return /^[A-Z]{1,2}\d{8,}$/.test(tin);
}

export function buyerTinAccepted(doc: InvoiceDoc): {
  accepted: boolean;
  detail: string;
} {
  if (doc.consolidated) {
    return {
      accepted: true,
      detail: "Consolidated B2C uses the General Public TIN EI00000000010.",
    };
  }
  const { client } = doc;
  if (tinLooksValid(client.tin)) {
    return { accepted: true, detail: "Buyer TIN present." };
  }
  if (client.type === "individual" && digitsOnly(client.reg).length >= 12) {
    return {
      accepted: true,
      detail: "Buyer is an individual and an identity number is provided.",
    };
  }
  if (client.type === "government") {
    return {
      accepted: false,
      detail: `Use the government General TIN ${GENERAL_TIN.government} if the buyer has no TIN.`,
    };
  }
  if (client.type === "foreign") {
    return {
      accepted: false,
      detail: `Use ${GENERAL_TIN.foreignBuyer} for a foreign buyer without a TIN.`,
    };
  }
  return {
    accepted: false,
    detail: "Enter the buyer's LHDN TIN (or MyKad/ID for an individual).",
  };
}

export type CheckLevel = "pass" | "warn" | "fail";

export interface ComplianceCheck {
  id: string;
  label: string;
  level: CheckLevel;
  detail: string;
}

export interface ComplianceResult {
  checks: ComplianceCheck[];
  fails: number;
  warns: number;
  score: number;
  ready: boolean;
}

export function buildCompliance(
  profile: Profile,
  doc: InvoiceDoc
): ComplianceResult {
  const breakdown = taxBreakdown(doc);
  const checks: ComplianceCheck[] = [];
  const add = (
    id: string,
    label: string,
    level: CheckLevel,
    detail: string
  ) => checks.push({ id, label, level, detail });

  const brn = extractBrn(profile.regNumber);
  const buyerTin = buyerTinAccepted(doc);
  const buyerId =
    doc.client.type === "individual"
      ? digitsOnly(doc.client.reg)
      : extractBrn(doc.client.reg) || doc.client.reg.trim();
  const buyerBrnRequired =
    doc.client.type === "business" && !extractBrn(doc.client.reg);
  const taxableLines = doc.items.filter(
    (item) => item.taxType !== "06" && item.taxType !== "E"
  );
  const exemptLines = doc.items.filter((item) => item.taxType === "E");

  add(
    "supplier-tin",
    "Supplier TIN",
    tinLooksValid(profile.tin) ? "pass" : "fail",
    tinLooksValid(profile.tin)
      ? "Supplier TIN present."
      : "Enter the LHDN TIN, for example C25849201090."
  );

  add(
    "invoice-number",
    "e-Invoice number",
    doc.number.trim() ? "pass" : "fail",
    doc.number.trim()
      ? "Document reference number present."
      : "Enter an e-Invoice / document number."
  );

  const describedItems = doc.items.filter((item) => item.desc.trim());
  add(
    "line-items",
    "Line items",
    describedItems.length > 0 ? "pass" : "fail",
    describedItems.length > 0
      ? `${describedItems.length} line item(s).`
      : "Add at least one line item with a description, quantity and price."
  );

  const blankDescriptions = doc.items.filter(
    (item) => !item.desc.trim()
  ).length;
  add(
    "line-descriptions",
    "Line descriptions",
    blankDescriptions === 0 ? "pass" : "fail",
    blankDescriptions === 0
      ? "Every line has a description."
      : `${blankDescriptions} line item(s) have no description. Delete the empty row or add a description.`
  );

  add(
    "supplier-brn",
    "Supplier registration number",
    brn ? "pass" : "fail",
    brn
      ? `MyInvois uses the 12-digit BRN ${brn}.`
      : "Use the 12-digit new SSM registration number (e.g. 202301234567)."
  );

  add(
    "supplier-msic",
    "MSIC code",
    /^\d{5}$/.test(profile.msic.trim()) ? "pass" : "fail",
    /^\d{5}$/.test(profile.msic.trim())
      ? "5-digit MSIC code present."
      : "MSIC must be a 5-digit code, for example 62010."
  );

  add(
    "supplier-activity",
    "Business activity description",
    profile.businessActivity.trim() ? "pass" : "fail",
    profile.businessActivity.trim()
      ? "Business activity present."
      : "Describe the supplier's business activity for MyInvois."
  );

  add(
    "supplier-sst",
    "Supplier SST registration",
    doc.sstRate > 0 && !profile.sst.trim() ? "fail" : "pass",
    doc.sstRate > 0
      ? profile.sst.trim()
        ? "SST registration present."
        : "SST is charged but no supplier SST number is set."
      : "No SST is charged on this invoice."
  );

  add(
    "supplier-address",
    "Supplier address",
    profile.address1.trim() || profile.address2.trim() ? "pass" : "fail",
    "A registered or business address is required."
  );

  const supplierStructured =
    Boolean(profile.city.trim()) &&
    Boolean(profile.postcode.trim()) &&
    Boolean(profile.state.trim()) &&
    Boolean(profile.countryCode.trim());
  add(
    "supplier-structured-address",
    "Supplier structured address",
    supplierStructured ? "pass" : "fail",
    supplierStructured
      ? "City, postcode, state and country present."
      : "Add city, postcode, state and country code for MyInvois."
  );

  const buyerStructured =
    Boolean(doc.client.city.trim()) &&
    Boolean(doc.client.postcode.trim()) &&
    Boolean(doc.client.state.trim()) &&
    Boolean(doc.client.countryCode.trim());
  add(
    "buyer-structured-address",
    "Buyer structured address",
    doc.consolidated || buyerStructured ? "pass" : "fail",
    doc.consolidated
      ? "Consolidated B2C uses “NA”."
      : buyerStructured
        ? "City, postcode, state and country present."
        : "Add the buyer's city, postcode, state and country code for MyInvois."
  );

  add(
    "supplier-contact",
    "Supplier contact number",
    profile.phone.trim() ? "pass" : "warn",
    profile.phone.trim()
      ? "Supplier contact present."
      : "Add a supplier telephone number; MyInvois expects one."
  );

  add(
    "buyer-name",
    "Buyer name",
    doc.client.name.trim() || doc.consolidated ? "pass" : "fail",
    doc.consolidated
      ? "Consolidated B2C uses “General Public”."
      : "Enter the buyer or client name."
  );

  add(
    "buyer-tin",
    "Buyer TIN",
    buyerTin.accepted ? "pass" : "fail",
    buyerTin.detail
  );

  add(
    "buyer-id",
    "Buyer registration / identification number",
    doc.consolidated || !buyerId ? (doc.consolidated ? "pass" : "fail") : buyerBrnRequired ? "warn" : "pass",
    doc.consolidated
      ? "Consolidated B2C uses “NA”."
      : !buyerId
        ? "Enter a BRN, MyKad/MyTentera, passport or MyPR number."
        : buyerBrnRequired
          ? "For a business buyer, use the 12-digit new SSM registration number."
          : "Buyer identification number present."
  );

  add(
    "buyer-address",
    "Buyer address",
    doc.consolidated ||
    doc.client.address1.trim() ||
    doc.client.address2.trim()
      ? "pass"
      : "fail",
    doc.consolidated
      ? "Consolidated B2C uses “NA”."
      : "Enter the buyer's address."
  );

  add(
    "buyer-contact",
    "Buyer contact details",
    doc.consolidated || doc.client.phone.trim() || doc.client.email.trim()
      ? "pass"
      : "warn",
    "A phone number or email makes the buyer record complete."
  );

  const badClassifications = doc.items.filter(
    (item) => !isClassificationCode(item.classification)
  );
  add(
    "line-classification",
    "Line classification codes",
    badClassifications.length === 0 ? "pass" : "fail",
    badClassifications.length === 0
      ? "Every line has a valid 3-digit classification code."
      : `${badClassifications.length} line item(s) need a classification code.`
  );

  const badTaxTypes = doc.items.filter(
    (item) => !isTaxTypeCode(item.taxType)
  );
  add(
    "line-tax-type",
    "Line tax types",
    badTaxTypes.length === 0 ? "pass" : "fail",
    badTaxTypes.length === 0
      ? "Every line has a tax type."
      : `${badTaxTypes.length} line item(s) need a tax type.`
  );

  if (doc.sstRate > 0 && taxableLines.length === 0) {
    add(
      "sst-no-taxable-line",
      "SST taxable lines",
      "warn",
      "SST is set but no line is marked Sales/Service Tax, so no tax is added."
    );
  } else if (doc.sstRate === 0 && taxableLines.length > 0) {
    add(
      "sst-rate-zero",
      "SST rate",
      "warn",
      "Lines are marked taxable but the default SST rate is 0%."
    );
  } else {
    add(
      "sst-line-tax",
      "SST line treatment",
      "pass",
      `${taxableLines.length} taxable line(s); SST ${doc.currency} ${breakdown.sst.toFixed(2)}.`
    );
  }

  const hasExempt = exemptLines.length > 0;
  add(
    "tax-exemption",
    "Tax exemption details",
    hasExempt
      ? doc.taxExemptionDetails.trim() && doc.taxExemptAmount > 0
        ? "pass"
        : "fail"
      : "pass",
    hasExempt
      ? doc.taxExemptionDetails.trim() && doc.taxExemptAmount > 0
        ? "Exemption details and exempted amount present."
        : "A tax-exempt line needs exemption details and the exempted amount."
      : "No tax-exempt lines."
  );

  const nonMyr = isoCurrency(doc.currency) !== "MYR";
  add(
    "exchange-rate",
    "Currency exchange rate",
    nonMyr && (!doc.exchangeRate || doc.exchangeRate <= 0) ? "fail" : "pass",
    nonMyr
      ? doc.exchangeRate > 0
        ? `Exchange rate ${doc.exchangeRate} to MYR present.`
        : "Enter the exchange rate to MYR; MyInvois requires it for foreign currency."
      : "Invoice is in MYR."
  );

  const needsOriginal = doc.invoiceTypeCode !== "01";
  add(
    "original-reference",
    "Original e-Invoice reference",
    needsOriginal && !doc.originalInvoice.trim() ? "fail" : "pass",
    needsOriginal
      ? doc.originalInvoice.trim()
        ? "Original invoice reference present."
        : "Credit/debit/refund notes must reference the original e-Invoice."
      : "Not applicable for an invoice."
  );

  const today = todayISO();
  add(
    "issue-date",
    "Issue date",
    !doc.issueDate ? "fail" : doc.issueDate > today ? "warn" : "pass",
    !doc.issueDate
      ? "Set an issue date."
      : doc.issueDate > today
        ? "The issue date is in the future; e-Invoice date/time should be current."
        : "Issue date is not in the future."
  );

  if (doc.consolidated) {
    add(
      "consolidated-10k",
      "Consolidated B2C threshold",
      breakdown.total > 10000 ? "warn" : "pass",
      breakdown.total > 10000
        ? "A single transaction above RM10,000 normally needs an individual e-Invoice. Check whether the interim relaxation applies to you."
        : "Consolidated B2C is allowed for receipts where no e-Invoice was requested."
    );
  }

  if (doc.eInvoiceStatus === "validated") {
    const hasValidation = Boolean(
      doc.irn.trim() || doc.validationLink.trim()
    );
    add(
      "validated-reference",
      "MyInvois validation details",
      hasValidation ? "pass" : "warn",
      hasValidation
        ? "Validation reference recorded."
        : "Add the IRN or validation link after MyInvois validates the document."
    );
  }

  const fails = checks.filter((check) => check.level === "fail").length;
  const warns = checks.filter((check) => check.level === "warn").length;
  const passes = checks.length - fails - warns;
  const score = Math.round(((passes + warns * 0.5) / checks.length) * 100);

  return { checks, fails, warns, score, ready: fails === 0 };
}

export interface EInvoicePack {
  app: "invoice-and-chop";
  kind: "einvoice-data-pack";
  version: "1.1";
  generatedAt: string;
  document: {
    invoiceTypeCode: string;
    eInvoiceNumber: string;
    invoiceDate: string;
    issuanceDateTime: string;
    currencyCode: string;
    exchangeRate: number;
    originalInvoiceReference: string;
    billingFrequency: string;
    billingPeriodStart: string;
    billingPeriodEnd: string;
    paymentMode: string;
    consolidated: boolean;
    supplier: {
      name: string;
      tin: string;
      idType: string;
      idNo: string;
      sstRegistrationNumber: string;
      msicCode: string;
      businessActivityDescription: string;
      address: string;
      addressStructured: {
        addressLine1: string;
        addressLine2: string;
        city: string;
        postcode: string;
        state: string;
        countryCode: string;
      };
      contactNumber: string;
      email: string;
    };
    buyer: {
      name: string;
      tin: string;
      idType: string;
      idNo: string;
      sstRegistrationNumber: string;
      address: string;
      addressStructured: {
        addressLine1: string;
        addressLine2: string;
        city: string;
        postcode: string;
        state: string;
        countryCode: string;
      };
      contactNumber: string;
      email: string;
    };
    taxExemptionDetails: string;
    taxExemptAmount: number;
    totals: {
      subtotal: number;
      discount: number;
      charges: number;
      totalExcludingTax: number;
      totalTax: number;
      totalPayable: number;
      amountPaid: number;
      balance: number;
    };
    paymentStatus: string;
    myInvois: {
      status: string;
      irn: string;
      validationLink: string;
      validatedAt: string;
    };
  };
  lineItems: Array<{
    id: string;
    classification: string;
    classificationDescription: string;
    description: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
    discountAmount: number;
    totalExcludingTax: number;
    taxType: string;
    taxTypeDescription: string;
    taxRate: number;
    taxAmount: number;
  }>;
  documentTaxes: Array<{
    taxType: string;
    taxTypeDescription: string;
    rate: number;
    taxableAmount: number;
    taxAmount: number;
  }>;
  notes: string[];
}

function buyerIdentity(doc: InvoiceDoc): { idType: string; idNo: string } {
  if (doc.consolidated) return { idType: "BRN", idNo: "NA" };
  const { client } = doc;
  if (client.type === "individual") {
    return { idType: "NRIC", idNo: digitsOnly(client.reg) || client.reg.trim() };
  }
  if (client.type === "foreign") {
    return { idType: "PASSPORT", idNo: client.reg.trim() || "NA" };
  }
  if (client.type === "government") {
    return {
      idType: "BRN",
      idNo: extractBrn(client.reg) || "NA",
    };
  }
  return {
    idType: "BRN",
    idNo: extractBrn(client.reg) || digitsOnly(client.reg) || "NA",
  };
}

function lineItemTax(
  breakdown: TaxBreakdown,
  item: LineItem
): { taxable: number; taxAmount: number; rate: number } {
  const line = breakdown.lineTaxes.find((entry) => entry.id === item.id);
  return {
    taxable: line?.taxable ?? 0,
    taxAmount: line?.amount ?? 0,
    rate: line?.rate ?? 0,
  };
}

export function buildEInvoicePack(
  profile: Profile,
  doc: InvoiceDoc
): EInvoicePack {
  const breakdown = taxBreakdown(doc);
  const totals = invoiceTotals(doc);
  const buyerId = buyerIdentity(doc);
  const supplierBrn =
    extractBrn(profile.regNumber) || digitsOnly(profile.regNumber) || "NA";
  const supplierAddress = formatAddress(profile).replace(/\n/g, ", ");
  const supplierStructuredAddress = {
    addressLine1: profile.address1,
    addressLine2: profile.address2,
    city: profile.city,
    postcode: profile.postcode,
    state: profile.state,
    countryCode: profile.countryCode,
  };

  const buyer = doc.consolidated
    ? {
        name: "General Public",
        tin: GENERAL_TIN.public,
        idType: "BRN",
        idNo: "NA",
        sstRegistrationNumber: "NA",
        address: "NA",
        addressStructured: {
          addressLine1: "NA",
          addressLine2: "NA",
          city: "NA",
          postcode: "NA",
          state: "NA",
          countryCode: "NA",
        },
        contactNumber: "NA",
        email: "NA",
      }
    : {
        name: doc.client.name,
        tin: doc.client.tin.trim(),
        idType: buyerId.idType,
        idNo: buyerId.idNo,
        sstRegistrationNumber: doc.client.sst.trim() || "NA",
        address: formatAddress(doc.client).replace(/\n/g, ", "),
        addressStructured: {
          addressLine1: doc.client.address1,
          addressLine2: doc.client.address2,
          city: doc.client.city,
          postcode: doc.client.postcode,
          state: doc.client.state,
          countryCode: doc.client.countryCode,
        },
        contactNumber: doc.client.phone.trim() || "NA",
        email: doc.client.email.trim() || "NA",
      };

  const lineItems = doc.items.map((item, index) => {
    const tax = lineItemTax(breakdown, item);
    const lineSubtotal = Math.round((item.qty * item.price) * 100) / 100;
    return {
      id: String(index + 1),
      classification: doc.consolidated ? "004" : item.classification,
      classificationDescription: classificationLabel(
        doc.consolidated ? "004" : item.classification
      ),
      description: item.desc,
      unitPrice: item.price,
      quantity: item.qty,
      subtotal: lineSubtotal,
      discountAmount: Math.round((lineSubtotal - tax.taxable) * 100) / 100,
      totalExcludingTax: tax.taxable,
      taxType: item.taxType,
      taxTypeDescription: taxTypeLabel(item.taxType),
      taxRate: tax.rate,
      taxAmount: tax.taxAmount,
    };
  });

  const taxGroups = new Map<
    string,
    { taxType: string; rate: number; taxableAmount: number; taxAmount: number }
  >();
  for (const item of doc.items) {
    if (item.taxType === "06" || item.taxType === "E") continue;
    const tax = lineItemTax(breakdown, item);
    const key = `${item.taxType}-${tax.rate}`;
    const group = taxGroups.get(key) ?? {
      taxType: item.taxType,
      rate: tax.rate,
      taxableAmount: 0,
      taxAmount: 0,
    };
    group.taxableAmount += tax.taxable;
    group.taxAmount += tax.taxAmount;
    taxGroups.set(key, group);
  }
  if (breakdown.shippingTax > 0) {
    const shippingTaxType =
      doc.items.find((item) => item.taxType !== "06" && item.taxType !== "E")
        ?.taxType ?? "02";
    const key = `${shippingTaxType}-${doc.sstRate}`;
    const group = taxGroups.get(key) ?? {
      taxType: shippingTaxType,
      rate: doc.sstRate,
      taxableAmount: 0,
      taxAmount: 0,
    };
    group.taxableAmount += breakdown.shipping;
    group.taxAmount += breakdown.shippingTax;
    taxGroups.set(key, group);
  }

  return {
    app: "invoice-and-chop",
    kind: "einvoice-data-pack",
    version: "1.1",
    generatedAt: new Date().toISOString(),
    document: {
      invoiceTypeCode: doc.invoiceTypeCode,
      eInvoiceNumber: doc.number,
      invoiceDate: doc.issueDate,
      issuanceDateTime: new Date().toISOString(),
      currencyCode: isoCurrency(doc.currency),
      exchangeRate: doc.exchangeRate || 1,
      originalInvoiceReference: doc.originalInvoice,
      billingFrequency: doc.billingFrequency,
      billingPeriodStart: doc.billingPeriodStart,
      billingPeriodEnd: doc.billingPeriodEnd,
      paymentMode: doc.paymentMode,
      consolidated: doc.consolidated,
      supplier: {
        name: profile.name,
        tin: profile.tin,
        idType: "BRN",
        idNo: supplierBrn,
        sstRegistrationNumber: profile.sst || "NA",
        msicCode: profile.msic,
        businessActivityDescription: profile.businessActivity,
        address: supplierAddress,
        addressStructured: supplierStructuredAddress,
        contactNumber: profile.phone,
        email: profile.email,
      },
      buyer,
      taxExemptionDetails: doc.taxExemptionDetails,
      taxExemptAmount: doc.taxExemptAmount,
      totals: {
        subtotal: breakdown.subtotal,
        discount: breakdown.discount,
        charges: breakdown.shipping,
        totalExcludingTax: breakdown.taxable,
        totalTax: breakdown.sst,
        totalPayable: totals.total,
        amountPaid: totals.paid,
        balance: totals.balance,
      },
      paymentStatus: doc.paymentStatus,
      myInvois: {
        status: doc.eInvoiceStatus,
        irn: doc.irn,
        validationLink: doc.validationLink,
        validatedAt: doc.validatedAt,
      },
    },
    lineItems,
    documentTaxes: [...taxGroups.values()].map((group) => ({
      taxType: group.taxType,
      taxTypeDescription: taxTypeLabel(group.taxType),
      rate: group.rate,
      taxableAmount: Math.round(group.taxableAmount * 100) / 100,
      taxAmount: Math.round(group.taxAmount * 100) / 100,
    })),
    notes: [
      `Invoice date: ${formatDate(doc.issueDate)}.`,
      "This is a data pack for manual entry into the MyInvois Portal, not a signed or submitted e-Invoice.",
      "MyInvois requires the issuance date/time to be current when the document is submitted.",
      doc.consolidated
        ? "Consolidated B2C: buyer is General Public / EI00000000010 / NA. Submit within 7 calendar days after month end."
        : "",
      "Check the data against the latest LHDN e-Invoice Guideline before submission.",
    ].filter(Boolean),
  };
}

export function packToCsv(pack: EInvoicePack): string {
  const escape = (value: string | number) => {
    const text =
      typeof value === "number" ? String(value) : safeCsvText(String(value ?? ""));
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = [
    "line_id",
    "description",
    "classification",
    "classification_description",
    "quantity",
    "unit_price",
    "subtotal",
    "tax_type",
    "tax_type_description",
    "tax_rate",
    "tax_amount",
    "total_excluding_tax",
  ];
  const rows = pack.lineItems.map((line) => [
    line.id,
    line.description,
    line.classification,
    line.classificationDescription,
    line.quantity,
    line.unitPrice,
    line.subtotal,
    line.taxType,
    line.taxTypeDescription,
    line.taxRate,
    line.taxAmount,
    line.totalExcludingTax,
  ]);
  return [header, ...rows].map((row) => row.map(escape).join(",")).join("\n");
}

export function packToSummary(pack: EInvoicePack): string {
  const d = pack.document;
  const lines = [
    `e-Invoice ${d.eInvoiceNumber} (${d.invoiceTypeCode})`,
    `Date: ${d.invoiceDate} · Currency: ${d.currencyCode} · Rate: ${d.exchangeRate}`,
    `Supplier: ${d.supplier.name} · TIN ${d.supplier.tin} · BRN ${d.supplier.idNo} · MSIC ${d.supplier.msicCode}`,
    `Supplier SST: ${d.supplier.sstRegistrationNumber || "NA"}`,
    `Buyer: ${d.buyer.name} · TIN ${d.buyer.tin} · ${d.buyer.idType} ${d.buyer.idNo}`,
    `Buyer SST: ${d.buyer.sstRegistrationNumber} · Address: ${d.buyer.address}`,
    `Totals: ${d.currencyCode} ${d.totals.totalExcludingTax.toFixed(2)} + tax ${d.totals.totalTax.toFixed(2)} = ${d.totals.totalPayable.toFixed(2)}`,
    "",
    "Lines:",
    ...pack.lineItems.map(
      (line) =>
        `${line.id}. ${line.description} · class ${line.classification} · ${line.quantity} × ${line.unitPrice} · ${line.taxType} ${line.taxRate}% = ${line.taxAmount.toFixed(2)}`
    ),
  ];
  return lines.join("\n");
}
