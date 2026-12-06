import type { InvoiceDoc } from "../types";

export function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function formatMoney(n: number): string {
  const value = Number.isFinite(n) ? n : 0;
  return value.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function money(currency: string, n: number): string {
  return `${currency} ${formatMoney(n)}`;
}

export function todayISO(base = new Date()): string {
  const tz = base.getTimezoneOffset() * 60_000;
  return new Date(base.getTime() - tz).toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const date = iso ? new Date(`${iso}T00:00:00`) : new Date();
  if (Number.isNaN(date.getTime())) return todayISO();
  date.setDate(date.getDate() + days);
  return todayISO(date);
}

export function formatDate(iso: string): string {
  if (!iso) return "—";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatSavedAt(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

const COUNTRY_NAMES: Record<string, string> = {
  MYS: "Malaysia",
  SGP: "Singapore",
  IDN: "Indonesia",
  THA: "Thailand",
  BRN: "Brunei",
  VNM: "Vietnam",
  PHL: "Philippines",
  KHM: "Cambodia",
  LAO: "Laos",
  MMR: "Myanmar",
  AUS: "Australia",
  NZL: "New Zealand",
  CHN: "China",
  IND: "India",
  JPN: "Japan",
  KOR: "South Korea",
  GBR: "United Kingdom",
  USA: "United States",
  CAN: "Canada",
  DEU: "Germany",
  FRA: "France",
  NLD: "Netherlands",
  ARE: "United Arab Emirates",
  SAU: "Saudi Arabia",
};

export function countryName(code: string): string {
  const key = code.trim().toUpperCase();
  return COUNTRY_NAMES[key] ?? key;
}

export interface AddressParts {
  address1: string;
  address2: string;
  city: string;
  postcode: string;
  state: string;
  countryCode: string;
}

export function formatAddress(entity: AddressParts): string {
  const line1 = entity.address1.trim().replace(/[,\s]+$/, "");
  const line2 = entity.address2.trim().replace(/[,\s]+$/, "");
  const city = entity.city.trim();
  const postcode = entity.postcode.trim();
  const state = entity.state.trim();
  const country = entity.countryCode.trim()
    ? countryName(entity.countryCode)
    : "";
  if (![line1, line2, city, postcode, state].some(Boolean)) return "";
  const locality = [postcode, city].filter(Boolean).join(" ");
  const region =
    state && state.toLowerCase() !== city.toLowerCase()
      ? [locality, state].filter(Boolean).join(", ")
      : locality;
  const tail = [region, country].filter(Boolean).join(", ");
  const localityAlreadyPresent =
    Boolean(line2) &&
    (postcode
      ? line2.includes(postcode)
      : city
        ? line2.toLowerCase().includes(city.toLowerCase())
        : false);
  return [line1, line2, localityAlreadyPresent ? "" : tail]
    .filter(Boolean)
    .join("\n");
}

export function nextInvoiceNumber(current: string): string {
  const match = current.match(/^(.*?)(\d+)$/);
  if (!match) return `INV-${new Date().getFullYear()}-001`;
  const prefix = match[1];
  const digits = match[2];
  const next = String(parseInt(digits, 10) + 1).padStart(digits.length, "0");
  return prefix + next;
}

export interface LineTax {
  id: string;
  subtotal: number;
  taxable: number;
  taxType: string;
  rate: number;
  amount: number;
}

export interface TaxBreakdown {
  subtotal: number;
  discount: number;
  shipping: number;
  taxable: number;
  lineTaxes: LineTax[];
  shippingTax: number;
  sst: number;
  total: number;
  paid: number;
  balance: number;
}

export interface InvoiceTotals {
  subtotal: number;
  taxable: number;
  sst: number;
  total: number;
  paid: number;
  balance: number;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

function isTaxableLine(taxType: string): boolean {
  return taxType !== "06" && taxType !== "E";
}

export function taxBreakdown(doc: InvoiceDoc): TaxBreakdown {
  const subtotal = doc.items.reduce(
    (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.price) || 0),
    0
  );
  const discount = Math.max(0, Number(doc.discount) || 0);
  const shipping = Math.max(0, Number(doc.shipping) || 0);
  const taxable = Math.max(0, subtotal - discount + shipping);
  const rate = Number(doc.sstRate) || 0;
  const discountFactor =
    subtotal > 0 ? Math.max(0, (subtotal - discount) / subtotal) : 0;

  const lineTaxes: LineTax[] = doc.items.map((item) => {
    const lineSubtotal =
      (Number(item.qty) || 0) * (Number(item.price) || 0);
    const lineTaxable = isTaxableLine(item.taxType)
      ? round2(lineSubtotal * discountFactor)
      : 0;
    return {
      id: item.id,
      subtotal: round2(lineSubtotal),
      taxable: lineTaxable,
      taxType: item.taxType,
      rate: isTaxableLine(item.taxType) ? rate : 0,
      amount: isTaxableLine(item.taxType)
        ? round2((lineTaxable * rate) / 100)
        : 0,
    };
  });

  const hasTaxableLine = lineTaxes.some((line) => isTaxableLine(line.taxType));
  const shippingTax = hasTaxableLine
    ? round2((shipping * rate) / 100)
    : 0;
  const sst = round2(
    lineTaxes.reduce((sum, line) => sum + line.amount, 0) + shippingTax
  );
  const total = round2(taxable + sst);
  const paidPercent = Math.min(
    100,
    Math.max(0, Number(doc.paidPercent) || 0)
  );
  const paid =
    doc.paymentStatus === "paid"
      ? total
      : doc.paymentStatus === "partial" && doc.paidBasis === "percent"
        ? round2((total * paidPercent) / 100)
        : Math.min(Math.max(Number(doc.amountPaid) || 0, 0), total);

  return {
    subtotal: round2(subtotal),
    discount: round2(discount),
    shipping: round2(shipping),
    taxable: round2(taxable),
    lineTaxes,
    shippingTax,
    sst,
    total,
    paid: round2(paid),
    balance: round2(Math.max(0, total - paid)),
  };
}

export function invoiceTotals(doc: InvoiceDoc): InvoiceTotals {
  const breakdown = taxBreakdown(doc);
  return {
    subtotal: breakdown.subtotal,
    taxable: breakdown.taxable,
    sst: breakdown.sst,
    total: breakdown.total,
    paid: breakdown.paid,
    balance: breakdown.balance,
  };
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "Ten",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const SCALES = ["", "Thousand", "Million", "Billion", "Trillion"];

function threeDigitsToWords(value: number): string {
  let n = value;
  let out = "";
  if (n >= 100) {
    out += `${ONES[Math.floor(n / 100)]} Hundred`;
    n %= 100;
    if (n > 0) out += " ";
  }
  if (n >= 20) {
    out += TENS[Math.floor(n / 10)];
    if (n % 10 > 0) out += `-${ONES[n % 10]}`;
  } else if (n > 0) {
    out += ONES[n];
  }
  return out;
}

export function numberToWords(value: number): string {
  let n = Math.floor(Math.abs(value));
  if (n === 0) return "Zero";
  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    const words = threeDigitsToWords(groups[i]);
    parts.push(SCALES[i] ? `${words} ${SCALES[i]}` : words);
  }
  return parts.join(" ");
}

const CURRENCY_WORDS: Record<string, { unit: string; sub: string }> = {
  RM: { unit: "Ringgit Malaysia", sub: "Sen" },
  SGD: { unit: "Singapore Dollars", sub: "Cents" },
  USD: { unit: "US Dollars", sub: "Cents" },
  EUR: { unit: "Euros", sub: "Cents" },
  GBP: { unit: "Pounds Sterling", sub: "Pence" },
};

export function amountInWords(total: number, currency: string): string {
  const names = CURRENCY_WORDS[currency] ?? {
    unit: currency,
    sub: "Cents",
  };
  const rounded = Math.round((Number.isFinite(total) ? total : 0) * 100);
  const whole = Math.floor(rounded / 100);
  const cents = Math.abs(rounded % 100);
  let out = `${names.unit} ${numberToWords(whole)}`;
  if (cents > 0) out += ` and ${numberToWords(cents)} ${names.sub}`;
  return `${out} Only`;
}

export function slugify(value: string, fallback = "company"): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || fallback;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load image"));
    image.src = src;
  });
}
