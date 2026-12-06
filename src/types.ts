export type EntityType = "sdnbhd" | "enterprise";
export type StampShape = "rect" | "round" | "oval";
export type BorderStyle = "double" | "single" | "none";
export type CenterMode = "reg" | "text";
export type BuyerType = "business" | "individual" | "government" | "foreign";
export type EInvoiceStatus =
  | "draft"
  | "submitted"
  | "validated"
  | "rejected"
  | "cancelled";
export type PaymentStatus = "unpaid" | "partial" | "paid";
export type PaymentBasis = "amount" | "percent";
export type SignatureMode = "none" | "typed" | "upload";

export interface InvoiceSignature {
  mode: SignatureMode;
  name: string;
  font: string;
  image: string | null;
}

export interface Profile {
  entityType: EntityType;
  name: string;
  regLabel: string;
  regLabelCustom: string;
  regNumber: string;
  tin: string;
  sst: string;
  msic: string;
  businessActivity: string;
  address1: string;
  address2: string;
  city: string;
  postcode: string;
  state: string;
  countryCode: string;
  phone: string;
  email: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  logo: string | null;
}

export interface StampDesign {
  shape: StampShape;
  sizeIndex: number;
  ink: string;
  borderStyle: BorderStyle;
  distress: number;
  angle: number;
  autoCaps: boolean;
  endorsement: string;
  endorsementCustom: string;
  showSignLine: boolean;
  showContactLine: boolean;
  nameSize: number;
  nameGap: number;
  icon: string;
  centerMode: CenterMode;
  centerText: string;
}

export interface LineItem {
  id: string;
  desc: string;
  qty: number;
  price: number;
  classification: string;
  taxType: string;
}

export interface Client {
  name: string;
  reg: string;
  address1: string;
  address2: string;
  pic: string;
  type: BuyerType;
  tin: string;
  sst: string;
  phone: string;
  email: string;
  city: string;
  postcode: string;
  state: string;
  countryCode: string;
}

export interface SavedClient {
  id: string;
  name: string;
  client: Client;
}

export interface InvoiceDoc {
  docTitle: string;
  number: string;
  currency: string;
  issueDate: string;
  dueDate: string;
  terms: string;
  poNumber: string;
  client: Client;
  items: LineItem[];
  sstRate: number;
  discount: number;
  shipping: number;
  theme: string;
  useStamp: boolean;
  notes: string;

  // LHDN e-Invoice
  invoiceTypeCode: string;
  originalInvoice: string;
  exchangeRate: number;
  billingFrequency: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  paymentMode: string;
  consolidated: boolean;
  taxExemptionDetails: string;
  taxExemptAmount: number;
  eInvoiceStatus: EInvoiceStatus;
  irn: string;
  validationLink: string;
  validatedAt: string;

  // Business tracking
  paymentStatus: PaymentStatus;
  paidBasis: PaymentBasis;
  paidPercent: number;
  amountPaid: number;
  paymentDate: string;

  signature: InvoiceSignature;
}

export interface SavedInvoice {
  id: string;
  savedAt: string;
  number: string;
  client: string;
  total: number;
  doc: InvoiceDoc;
}

export interface Backup {
  app: "invoice-and-chop";
  version: 3;
  exportedAt: string;
  profile: Profile;
  stamp: StampDesign;
  doc: InvoiceDoc;
  saved: SavedInvoice[];
  clients: SavedClient[];
  assets: Record<string, string>;
}
