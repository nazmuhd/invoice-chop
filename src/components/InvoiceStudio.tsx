import { useState, type ChangeEvent } from "react";
import { useStudio } from "../store";
import type {
  BuyerType,
  EntityType,
  InvoiceDoc,
  LineItem,
  PaymentBasis,
  PaymentStatus,
  Profile,
} from "../types";
import {
  invoiceTotals,
  makeId,
  money,
  nextInvoiceNumber,
  todayISO,
} from "../lib/format";
import {
  BILLING_FREQUENCIES,
  BUYER_TYPES,
  DEFAULT_CLASSIFICATION,
  EINVOICE_STATUSES,
  GENERAL_TIN,
  INVOICE_TYPES,
  PAYMENT_MODES,
  TAX_TYPES,
  buildCompliance,
  isoCurrency,
} from "../lib/einvoice";
import { INK_COLOURS, currentSize } from "../lib/stamp";
import {
  Badge,
  Button,
  Card,
  Field,
  Hint,
  IconButton,
  SectionTitle,
  Segmented,
  Toggle,
  cx,
  inputCls,
  monoInputCls,
} from "./ui";
import {
  AlertIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CheckIcon,
  PlusIcon,
  RefreshIcon,
  ShieldIcon,
  SparklesIcon,
  TrashIcon,
  XIcon,
} from "./Icons";
import { LogoPicker } from "./LogoPicker";
import { InvoicePreview } from "./InvoicePreview";
import { ClassificationCombobox } from "./ClassificationCombobox";
import { StructuredAddressFields } from "./StructuredAddressFields";
import { Select, type SelectOption } from "./Select";
import { SignatureControls } from "./SignatureControls";
import { DatePicker } from "./DatePicker";

const THEMES = [
  { name: "Navy", value: "#1e3a8a" },
  { name: "Teal", value: "#0f766e" },
  { name: "Charcoal", value: "#111827" },
  { name: "Crimson", value: "#b91c1c" },
  { name: "Forest", value: "#14532d" },
];

const REG_LABELS = [
  "Co. Reg. No.:",
  "Registration No.:",
  "No. Pendaftaran:",
  "SSM No.:",
  "",
  "Custom…",
];

const DOC_TITLE_OPTIONS: SelectOption<string>[] = [
  "INVOICE",
  "TAX INVOICE",
  "PROFORMA INVOICE",
  "QUOTATION",
  "OFFICIAL RECEIPT",
  "DELIVERY ORDER",
].map((value) => ({ value, label: value }));

const TERM_OPTIONS: SelectOption<string>[] = [
  "Due on Receipt",
  "Net 7 Days",
  "Net 14 Days",
  "Net 30 Days",
  "Net 45 Days",
  "Net 60 Days",
  "50% Deposit, 50% Delivery",
].map((value) => ({ value, label: value }));

const CURRENCY_OPTIONS: SelectOption<string>[] = [
  { value: "RM", label: "MYR (RM)" },
  { value: "SGD", label: "SGD (S$)" },
  { value: "USD", label: "USD ($)" },
  { value: "EUR", label: "EUR (€)" },
  { value: "GBP", label: "GBP (£)" },
];

const ENTITY_OPTIONS: SelectOption<EntityType>[] = [
  { value: "sdnbhd", label: "Sdn Bhd", hint: "Sendirian Berhad" },
  { value: "enterprise", label: "Enterprise", hint: "Sole prop / PLT" },
];

const REG_LABEL_OPTIONS: SelectOption<string>[] = REG_LABELS.map((value) => ({
  value,
  label: value || "(no label — number only)",
}));

const BUYER_TYPE_OPTIONS: SelectOption<BuyerType>[] = BUYER_TYPES.map(
  (item) => ({ value: item.value, label: item.label })
);

const TAX_TYPE_OPTIONS: SelectOption<string>[] = TAX_TYPES.map((tax) => ({
  value: tax.code,
  label: `${tax.code} — ${tax.label}`,
}));

const SST_OPTIONS: SelectOption<string>[] = [
  { value: "0", label: "0% — no SST / exempt" },
  { value: "6", label: "6% — F&B / logistics" },
  { value: "8", label: "8% — Service tax" },
  { value: "10", label: "10% — Sales tax" },
];

const BANK_OPTIONS: SelectOption<string>[] = [
  "Maybank Islamic Berhad",
  "Malayan Banking Berhad (Maybank)",
  "CIMB Bank Berhad",
  "Public Bank Berhad",
  "RHB Bank Berhad",
  "Hong Leong Bank Berhad",
  "AmBank (M) Berhad",
  "Bank Islam Malaysia Berhad",
  "Bank Muamalat Malaysia Berhad",
].map((value) => ({
  value,
  label: value
    .replace(" Berhad", "")
    .replace(" (Maybank)", "")
    .replace("Malayan Banking", "Maybank"),
}));

const INVOICE_TYPE_OPTIONS: SelectOption<string>[] = INVOICE_TYPES.map(
  (type) => ({ value: type.code, label: `${type.code} — ${type.label}` })
);

const FREQUENCY_OPTIONS: SelectOption<string>[] = BILLING_FREQUENCIES.map(
  (value) => ({ value, label: value })
);

const PAYMENT_MODE_OPTIONS: SelectOption<string>[] = PAYMENT_MODES.map(
  (value) => ({ value, label: value })
);

const EINVOICE_STATUS_OPTIONS: SelectOption<InvoiceDoc["eInvoiceStatus"]>[] =
  EINVOICE_STATUSES.map((status) => ({
    value: status.value,
    label: status.label,
  }));

export function InvoiceStudio({
  onEditStamp,
  onOpenPack,
}: {
  onEditStamp: () => void;
  onOpenPack: () => void;
}) {
  const {
    profile,
    setProfile,
    stamp,
    doc,
    setDoc,
    clients,
    saveClient,
    deleteClient,
    notify,
    resetWorkspace,
    startFresh,
  } = useStudio();
  const [selectedClientId, setSelectedClientId] = useState("");
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);

  const isSample = profile.name.trim().toUpperCase() === "ACME TECHNOLOGIES SDN. BHD.";
  const isBlank = !profile.name.trim();
  const showWelcome = !welcomeDismissed && (isSample || isBlank);

  const totals = invoiceTotals(doc);
  const paidPercentDisplay =
    totals.total > 0
      ? Math.round((totals.paid / totals.total) * 1000) / 10
      : 0;
  const remainingPercentDisplay = Math.max(
    0,
    Math.round((100 - paidPercentDisplay) * 10) / 10
  );
  const compliance = buildCompliance(profile, doc);
  const hasExemptLine = doc.items.some((item) => item.taxType === "E");
  const hasUntaxedLines = doc.items.some((item) => item.taxType === "06");
  const isForeignCurrency = isoCurrency(doc.currency) !== "MYR";

  const patchDoc = (patch: Partial<InvoiceDoc>) =>
    setDoc((current) => ({ ...current, ...patch }));

  const patchProfile = (patch: Partial<Profile>) =>
    setProfile((current) => ({ ...current, ...patch }));

  const patchClient = (patch: Partial<InvoiceDoc["client"]>) =>
    setDoc((current) => ({
      ...current,
      client: { ...current.client, ...patch },
    }));

  const updateItem = (id: string, patch: Partial<LineItem>) =>
    setDoc((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));

  const addItem = () =>
    setDoc((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          id: makeId(),
          desc: "",
          qty: 1,
          price: 0,
          classification: DEFAULT_CLASSIFICATION,
          taxType: current.sstRate > 0 ? "02" : "06",
        },
      ],
    }));

  const removeItem = (id: string) =>
    setDoc((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== id),
    }));

  const moveItem = (index: number, direction: -1 | 1) =>
    setDoc((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.items.length) return current;
      const items = [...current.items];
      const [moved] = items.splice(index, 1);
      items.splice(target, 0, moved);
      return { ...current, items };
    });

  const handleNumberInput =
    (apply: (value: number) => void) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = Number(event.target.value);
      apply(Number.isFinite(value) ? value : 0);
    };

  const changeBuyerType = (type: BuyerType) => {
    const currentTin = doc.client.tin.trim();
    let tin = doc.client.tin;
    if (!currentTin && type === "government") tin = GENERAL_TIN.government;
    if (!currentTin && type === "foreign") tin = GENERAL_TIN.foreignBuyer;
    patchClient({ type, tin });
  };

  const loadSavedClient = (id: string) => {
    setSelectedClientId(id);
    const saved = clients.find((entry) => entry.id === id);
    if (!saved) return;
    setDoc((current) => ({
      ...current,
      consolidated: false,
      client: { ...saved.client },
    }));
    notify(`${saved.name} loaded into this invoice`);
  };

  const removeSavedClient = () => {
    const saved = clients.find((entry) => entry.id === selectedClientId);
    if (!saved) return;
    if (!window.confirm(`Remove ${saved.name} from your saved clients?`)) return;
    deleteClient(saved.id);
    setSelectedClientId("");
  };

  const toggleConsolidated = (consolidated: boolean) => {
    patchDoc({ consolidated });
    if (consolidated) setSelectedClientId("");
  };

  const changeInvoiceType = (code: string) => {
    const titles: Record<string, string> = {
      "01": "INVOICE",
      "02": "CREDIT NOTE",
      "03": "DEBIT NOTE",
      "04": "REFUND NOTE",
    };
    patchDoc({
      invoiceTypeCode: code,
      docTitle: titles[code] ?? doc.docTitle,
    });
  };

  const changePaymentStatus = (status: PaymentStatus) => {
    if (status === "paid") {
      patchDoc({
        paymentStatus: "paid",
        paidBasis: "percent",
        paidPercent: 100,
        amountPaid: totals.total,
        paymentDate: doc.paymentDate || todayISO(),
      });
      return;
    }
    if (status === "unpaid") {
      patchDoc({
        paymentStatus: "unpaid",
        paidBasis: "percent",
        paidPercent: 0,
        amountPaid: 0,
        paymentDate: "",
      });
      return;
    }
    const existingPaid = totals.paid;
    const percent =
      existingPaid > 0 && existingPaid < totals.total
        ? Math.round((existingPaid / totals.total) * 1000) / 10
        : 10;
    patchDoc({
      paymentStatus: "partial",
      paidBasis: "percent",
      paidPercent: percent,
      amountPaid: Math.round((totals.total * percent) / 100 * 100) / 100,
      paymentDate: doc.paymentDate || todayISO(),
    });
  };

  const changePaidBasis = (paidBasis: PaymentBasis) => {
    if (paidBasis === "percent") {
      const percent =
        totals.total > 0
          ? Math.min(100, (totals.paid / totals.total) * 100)
          : 0;
      const roundedPercent = Math.round(percent * 10) / 10;
      patchDoc({
        paidBasis: "percent",
        paidPercent: roundedPercent,
        amountPaid:
          Math.round((totals.total * roundedPercent) / 100 * 100) / 100,
      });
      return;
    }
    patchDoc({
      paidBasis: "amount",
      amountPaid: Math.round(totals.paid * 100) / 100,
    });
  };

  const setPaidPercent = (value: number) => {
    const percent = Math.min(100, Math.max(0, value));
    patchDoc({
      paidPercent: percent,
      amountPaid:
        Math.round((totals.total * percent) / 100 * 100) / 100,
    });
  };

  const setAmountPaid = (value: number) => {
    const amount = Math.min(totals.total, Math.max(0, value));
    patchDoc({
      amountPaid: amount,
      paidPercent:
        totals.total > 0
          ? Math.round((amount / totals.total) * 1000) / 10
          : 0,
    });
  };

  const applyServiceTaxToLines = () => {
    setDoc((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.taxType === "06" ? { ...item, taxType: "02" } : item
      ),
    }));
    notify("Lines marked “Not Applicable” are now Service Tax");
  };

  const scrollToBusiness = () => {
    document
      .getElementById("business-setup")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleStartFresh = () => {
    startFresh();
    setSelectedClientId("");
    setWelcomeDismissed(false);
  };

  const handleLoadSample = () => {
    resetWorkspace();
    setSelectedClientId("");
    setWelcomeDismissed(false);
  };

  const preset = currentSize(stamp);
  const inkName =
    INK_COLOURS.find((colour) => colour.value === stamp.ink)?.name ?? "Custom ink";

  return (
    <div className="workspace-grid grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
      <section className="no-print min-w-0 space-y-4 xl:col-span-6 2xl:col-span-5">
        {showWelcome ? (
          <Card className="border-gold/30 bg-[#fbf7ea]">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-gold shadow-sm">
                <SparklesIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[13px] font-bold tracking-tight text-slate-900">
                    {isBlank ? "Start with a blank invoice" : "This is a live sample"}
                  </h2>
                  <Badge tone="gold">{isBlank ? "New workspace" : "Free demo"}</Badge>
                </div>
                <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-slate-600">
                  {isBlank
                    ? "Add your business details, bank account and first line item. Free, local-only and no account needed."
                    : "Try a complete invoice and company chop with sample data. Replace ACME with your business, or start blank. Saved invoices and clients are kept."}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <Button variant="primary" size="sm" onClick={scrollToBusiness}>
                    {isBlank ? "Fill in my details" : "Use my details"}
                  </Button>
                  {isBlank ? (
                    <Button variant="secondary" size="sm" onClick={handleLoadSample}>
                      Load sample data
                    </Button>
                  ) : (
                    <Button variant="secondary" size="sm" onClick={handleStartFresh}>
                      Start blank
                    </Button>
                  )}
                </div>
              </div>
              <IconButton
                label="Dismiss setup notice"
                onClick={() => setWelcomeDismissed(true)}
              >
                <XIcon className="h-4 w-4" />
              </IconButton>
            </div>
          </Card>
        ) : null}

        <Card>
          <SectionTitle
            step={1}
            title="Document setup"
            right={
              <div className="flex items-center gap-1.5" title="Invoice accent colour">
                {THEMES.map((theme) => (
                  <button
                    key={theme.value}
                    type="button"
                    aria-label={`${theme.name} accent`}
                    title={theme.name}
                    onClick={() => patchDoc({ theme: theme.value })}
                    className={cx(
                      "h-5 w-5 rounded-full border-2 border-white transition",
                      doc.theme === theme.value
                        ? "ring-2 ring-slate-900 ring-offset-1"
                        : "ring-1 ring-slate-300 hover:ring-slate-400"
                    )}
                    style={{ backgroundColor: theme.value }}
                  />
                ))}
              </div>
            }
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Document title">
              <Select
                value={doc.docTitle}
                options={DOC_TITLE_OPTIONS}
                onChange={(value) => patchDoc({ docTitle: value })}
              />
            </Field>

            <Field label="Invoice number" className="sm:col-span-2">
              <div className="flex gap-1.5">
                <input
                  className={cx(monoInputCls, "flex-1")}
                  value={doc.number}
                  onChange={(event) => patchDoc({ number: event.target.value })}
                  placeholder="INV-2026-001"
                />
                <Button
                  variant="secondary"
                  className="shrink-0 px-2.5"
                  title="Use the next invoice number"
                  onClick={() => patchDoc({ number: nextInvoiceNumber(doc.number) })}
                >
                  <RefreshIcon className="h-4 w-4" />
                </Button>
              </div>
            </Field>

            <Field label="Issue date">
              <DatePicker
                value={doc.issueDate}
                onChange={(issueDate) => patchDoc({ issueDate })}
              />
            </Field>
            <Field label="Due date">
              <DatePicker
                value={doc.dueDate}
                onChange={(dueDate) => patchDoc({ dueDate })}
              />
            </Field>
            <Field label="Payment terms">
              <Select
                value={doc.terms}
                options={TERM_OPTIONS}
                onChange={(value) => patchDoc({ terms: value })}
              />
            </Field>

            <Field label="Currency">
              <Select
                value={doc.currency}
                options={CURRENCY_OPTIONS}
                onChange={(value) => patchDoc({ currency: value })}
              />
            </Field>
            <Field label="PO / Reference no." hint="Optional">
              <input
                className={cx(inputCls, "font-mono")}
                value={doc.poNumber}
                onChange={(event) => patchDoc({ poNumber: event.target.value })}
                placeholder="PO-GV-2026-119"
              />
            </Field>
          </div>
        </Card>

        <Card id="business-setup">
          <SectionTitle
            step={2}
            title="Your business"
            right={<Badge tone="navy">Shared with chop</Badge>}
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Company / enterprise name" className="sm:col-span-2">
              <input
                className={cx(inputCls, "font-semibold")}
                value={profile.name}
                onChange={(event) => patchProfile({ name: event.target.value })}
              />
            </Field>
            <Field label="Entity type">
              <Select<EntityType>
                value={profile.entityType}
                options={ENTITY_OPTIONS}
                onChange={(entityType) => patchProfile({ entityType })}
              />
            </Field>

            <Field label="SSM label">
              <Select
                value={profile.regLabel}
                options={REG_LABEL_OPTIONS}
                onChange={(regLabel) => patchProfile({ regLabel })}
              />
            </Field>
            <Field label="SSM registration number" className="sm:col-span-2">
              <input
                className={inputCls}
                value={profile.regNumber}
                onChange={(event) => patchProfile({ regNumber: event.target.value })}
              />
            </Field>
            {profile.regLabel === "Custom…" ? (
              <Field label="Custom label text" className="sm:col-span-3">
                <input
                  className={inputCls}
                  value={profile.regLabelCustom}
                  onChange={(event) =>
                    patchProfile({ regLabelCustom: event.target.value })
                  }
                  placeholder="e.g. Reg. No:"
                />
              </Field>
            ) : null}

            <Field label="LHDN TIN">
              <input
                className={inputCls}
                value={profile.tin}
                onChange={(event) => patchProfile({ tin: event.target.value })}
              />
            </Field>
            <Field label="SST registration" hint="If registered">
              <input
                className={inputCls}
                value={profile.sst}
                onChange={(event) => patchProfile({ sst: event.target.value })}
              />
            </Field>
            <Field label="MSIC code" hint="5 digits">
              <input
                className={inputCls}
                value={profile.msic}
                onChange={(event) => patchProfile({ msic: event.target.value })}
              />
            </Field>

            <Field label="Business activity description" className="sm:col-span-3">
              <input
                className={inputCls}
                value={profile.businessActivity}
                onChange={(event) =>
                  patchProfile({ businessActivity: event.target.value })
                }
                placeholder="e.g. Information technology service activities"
              />
            </Field>

            <Field label="Address line 1" className="sm:col-span-3">
              <input
                className={inputCls}
                value={profile.address1}
                onChange={(event) => patchProfile({ address1: event.target.value })}
              />
            </Field>
            <Field label="Address line 2 (building / area)" className="sm:col-span-3">
              <input
                className={inputCls}
                value={profile.address2}
                onChange={(event) => patchProfile({ address2: event.target.value })}
              />
            </Field>
            <div className="sm:col-span-3">
              <StructuredAddressFields value={profile} onChange={patchProfile} />
            </div>

            <Field label="Phone / WhatsApp">
              <input
                className={inputCls}
                value={profile.phone}
                onChange={(event) => patchProfile({ phone: event.target.value })}
              />
            </Field>
            <Field label="Email / website" className="sm:col-span-2">
              <input
                className={inputCls}
                value={profile.email}
                onChange={(event) => patchProfile({ email: event.target.value })}
              />
            </Field>
          </div>

          <div className="mt-3">
            <LogoPicker
              value={profile.logo}
              onChange={(logo) => patchProfile({ logo })}
            />
          </div>
          <Hint className="mt-2">
            Name, registration, address and contacts feed both the chop and the
            invoice. Your logo is used in the invoice header only.
          </Hint>
        </Card>

        <Card>
          <SectionTitle
            step={3}
            title="Bill to"
            right={
              <Badge tone={doc.consolidated ? "gold" : "slate"}>
                {doc.consolidated ? "Consolidated B2C" : "Individual e-Invoice"}
              </Badge>
            }
          />

          <div className="mb-3 flex flex-wrap items-end gap-2">
            <Field label="Saved clients" className="min-w-[190px] flex-1">
              <Select
                value={selectedClientId}
                options={[
                  { value: "", label: "Use a saved client…" },
                  ...clients.map((entry) => ({
                    value: entry.id,
                    label: entry.name,
                    hint: [entry.client.tin, entry.client.reg]
                      .filter(Boolean)
                      .join(" · "),
                  })),
                ]}
                onChange={(id) => {
                  if (id) loadSavedClient(id);
                  else setSelectedClientId("");
                }}
                disabled={doc.consolidated}
              />
            </Field>
            <Button
              variant="secondary"
              onClick={() => saveClient(doc.client)}
              disabled={doc.consolidated}
            >
              Save client
            </Button>
            {selectedClientId ? (
              <IconButton
                label="Delete saved client"
                onClick={removeSavedClient}
                className="text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <TrashIcon className="h-4 w-4" />
              </IconButton>
            ) : null}
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
            <Toggle
              checked={doc.consolidated}
              onChange={toggleConsolidated}
            >
              <span className="font-semibold text-slate-800">
                Consolidated B2C — General Public
              </span>
            </Toggle>
            <span className="text-[10px] text-slate-400">
              TIN {GENERAL_TIN.public} · reg / address / SST = NA
            </span>
          </div>

          {doc.consolidated ? (
            <Hint>
              Use this for receipts where the buyer did not request an e-Invoice.
              Submit the consolidated e-Invoice within 7 calendar days after the
              month end.{" "}
              {totals.total > 10000
                ? "This invoice is above RM10,000; LHDN generally expects an individual e-Invoice from 1 Jan 2026, so check whether the interim relaxation applies to you."
                : ""}
            </Hint>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Client company / name" className="sm:col-span-2">
                <input
                  className={cx(inputCls, "font-semibold")}
                  value={doc.client.name}
                  onChange={(event) => patchClient({ name: event.target.value })}
                />
              </Field>
              <Field label="Buyer type">
                <Select<BuyerType>
                  value={doc.client.type}
                  options={BUYER_TYPE_OPTIONS}
                  onChange={changeBuyerType}
                />
              </Field>

              <Field label="Buyer TIN" hint="TIN / MyKad / passport">
                <input
                  className={cx(monoInputCls, "text-xs")}
                  value={doc.client.tin}
                  onChange={(event) => patchClient({ tin: event.target.value })}
                  placeholder="e.g. C2019010043210"
                />
              </Field>
              <Field
                label="Registration / ID no."
                hint={
                  doc.client.type === "individual"
                    ? "MyKad / MyTentera"
                    : doc.client.type === "foreign"
                      ? "Passport / MyPR"
                      : "12-digit BRN"
                }
              >
                <input
                  className={cx(monoInputCls, "text-xs")}
                  value={doc.client.reg}
                  onChange={(event) => patchClient({ reg: event.target.value })}
                  placeholder="201901004321"
                />
              </Field>
              <Field label="Buyer SST no." hint="If registered">
                <input
                  className={cx(monoInputCls, "text-xs")}
                  value={doc.client.sst}
                  onChange={(event) => patchClient({ sst: event.target.value })}
                  placeholder="Optional"
                />
              </Field>

              <Field label="Client address line 1" className="sm:col-span-3">
                <input
                  className={inputCls}
                  value={doc.client.address1}
                  onChange={(event) =>
                    patchClient({ address1: event.target.value })
                  }
                />
              </Field>
              <Field
                label="Client address line 2 (building / area)"
                className="sm:col-span-3"
              >
                <input
                  className={inputCls}
                  value={doc.client.address2}
                  onChange={(event) =>
                    patchClient({ address2: event.target.value })
                  }
                />
              </Field>
              <div className="sm:col-span-3">
                <StructuredAddressFields value={doc.client} onChange={patchClient} />
              </div>

              <Field label="Attention to (PIC)" hint="Optional" className="sm:col-span-2">
                <input
                  className={inputCls}
                  value={doc.client.pic}
                  onChange={(event) => patchClient({ pic: event.target.value })}
                  placeholder="Accounts payable / name"
                />
              </Field>
              <Field label="Buyer phone">
                <input
                  className={inputCls}
                  value={doc.client.phone}
                  onChange={(event) => patchClient({ phone: event.target.value })}
                  placeholder="+603-…"
                />
              </Field>
              <Field label="Buyer email" hint="Optional" className="sm:col-span-3">
                <input
                  className={inputCls}
                  value={doc.client.email}
                  onChange={(event) => patchClient({ email: event.target.value })}
                  placeholder="accounts@client.com"
                />
              </Field>
            </div>
          )}
        </Card>

        <Card>
          <SectionTitle
            step={4}
            title="Line items"
            right={
              <Button variant="secondary" size="sm" onClick={addItem}>
                <PlusIcon className="h-3.5 w-3.5" />
                Add item
              </Button>
            }
          />

          <div className="space-y-2">
            {doc.items.map((item, index) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5"
              >
                <div className="flex items-start gap-1.5">
                  <span className="mt-2 w-4 shrink-0 text-center font-mono text-[10px] text-slate-400">
                    {index + 1}
                  </span>
                  <input
                    className={cx(inputCls, "flex-1 py-1.5 text-xs")}
                    value={item.desc}
                    onChange={(event) =>
                      updateItem(item.id, { desc: event.target.value })
                    }
                    placeholder="Service or product description"
                  />
                  <div className="flex shrink-0 items-center gap-0.5">
                    <IconButton
                      label="Move item up"
                      size="sm"
                      className="hidden sm:inline-flex"
                      disabled={index === 0}
                      onClick={() => moveItem(index, -1)}
                    >
                      <ArrowUpIcon className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label="Move item down"
                      size="sm"
                      className="hidden sm:inline-flex"
                      disabled={index === doc.items.length - 1}
                      onClick={() => moveItem(index, 1)}
                    >
                      <ArrowDownIcon className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton
                      label="Remove item"
                      size="sm"
                      className="text-slate-400 hover:bg-red-50 hover:text-red-600"
                      onClick={() => removeItem(item.id)}
                    >
                      <XIcon className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>

                <div className="mt-1.5 grid grid-cols-3 gap-2 pl-5">
                  <Field label="Qty">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      className={cx(monoInputCls, "py-1.5 text-xs")}
                      value={item.qty}
                      onChange={(event) =>
                        updateItem(item.id, {
                          qty: Number(event.target.value) || 0,
                        })
                      }
                    />
                  </Field>
                  <Field label="Unit price">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      className={cx(monoInputCls, "py-1.5 text-xs")}
                      value={item.price}
                      onChange={(event) =>
                        updateItem(item.id, {
                          price: Number(event.target.value) || 0,
                        })
                      }
                    />
                  </Field>
                  <Field label="Amount">
                    <div className="flex h-[34px] items-center justify-end rounded-lg border border-slate-200 bg-white/70 px-2 font-mono text-[11px] font-semibold text-slate-700">
                      {money(doc.currency, (item.qty || 0) * (item.price || 0))}
                    </div>
                  </Field>
                </div>

                <div className="mt-1.5 grid gap-2 pl-5 sm:grid-cols-[minmax(0,1fr)_10rem]">
                  <Field label="LHDN classification" hint="3-digit code">
                    {doc.consolidated ? (
                      <div className="flex h-[34px] items-center rounded-lg border border-slate-200 bg-slate-100 px-2 text-[10.5px] font-medium text-slate-500">
                        004 · Consolidated e-Invoice
                      </div>
                    ) : (
                      <ClassificationCombobox
                        value={item.classification}
                        onChange={(classification) =>
                          updateItem(item.id, { classification })
                        }
                      />
                    )}
                  </Field>
                  <Field label="Tax type">
                    <Select
                      value={item.taxType}
                      options={TAX_TYPE_OPTIONS}
                      onChange={(taxType) =>
                        updateItem(item.id, { taxType })
                      }
                      buttonClassName="py-1.5 text-[10.5px]"
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addItem}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-2 text-[11px] font-semibold text-slate-500 transition hover:border-navy-300 hover:bg-navy-50/50 hover:text-navy-700"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            Add another line item
          </button>
        </Card>

        <Card>
          <SectionTitle
            step={5}
            title="Tax & adjustments"
            right={
              doc.sstRate > 0 && hasUntaxedLines ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={applyServiceTaxToLines}
                  title="Set every Not Applicable line to Service Tax"
                >
                  Tax all lines
                </Button>
              ) : null
            }
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Default SST rate">
              <Select
                value={String(doc.sstRate)}
                options={SST_OPTIONS}
                onChange={(value) => patchDoc({ sstRate: Number(value) })}
              />
            </Field>
            <Field label={`Discount (${doc.currency})`}>
              <input
                type="number"
                min={0}
                step="0.01"
                className={monoInputCls}
                value={doc.discount}
                onChange={handleNumberInput((value) => patchDoc({ discount: value }))}
              />
            </Field>
            <Field label={`Shipping / misc (${doc.currency})`}>
              <input
                type="number"
                min={0}
                step="0.01"
                className={monoInputCls}
                value={doc.shipping}
                onChange={handleNumberInput((value) => patchDoc({ shipping: value }))}
              />
            </Field>
          </div>

          {hasExemptLine ? (
            <div className="mt-3 grid gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-3 sm:grid-cols-2">
              <Field label="Tax exemption details">
                <input
                  className={inputCls}
                  value={doc.taxExemptionDetails}
                  onChange={(event) =>
                    patchDoc({ taxExemptionDetails: event.target.value })
                  }
                  placeholder="Certificate no. / gazette order / reason"
                />
              </Field>
              <Field label={`Amount exempted (${doc.currency})`}>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className={monoInputCls}
                  value={doc.taxExemptAmount}
                  onChange={handleNumberInput((value) =>
                    patchDoc({ taxExemptAmount: value })
                  )}
                />
              </Field>
            </div>
          ) : null}

          <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-3 text-[11.5px]">
            <div className="flex justify-between text-slate-500">
              <span>Subtotal</span>
              <span className="font-mono font-semibold text-slate-700">
                {money(doc.currency, totals.subtotal)}
              </span>
            </div>
            {doc.discount > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono font-semibold">
                  − {money(doc.currency, doc.discount)}
                </span>
              </div>
            ) : null}
            {doc.shipping > 0 ? (
              <div className="flex justify-between text-slate-500">
                <span>Shipping / misc</span>
                <span className="font-mono font-semibold text-slate-700">
                  {money(doc.currency, doc.shipping)}
                </span>
              </div>
            ) : null}
            {doc.sstRate > 0 ? (
              <div className="flex justify-between text-slate-500">
                <span>SST ({doc.sstRate}%)</span>
                <span className="font-mono font-semibold text-slate-700">
                  {money(doc.currency, totals.sst)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t border-slate-200 pt-1.5 text-[12px] font-bold text-slate-900">
              <span>Total payable</span>
              <span className="font-mono">{money(doc.currency, totals.total)}</span>
            </div>
          </div>

          <Hint className="mt-2">
            Tax is calculated per line. Lines marked “Not Applicable” (06) or “Tax
            Exemption” (E) are excluded; shipping follows the default SST rate.
          </Hint>
        </Card>

        <Card>
          <SectionTitle step={6} title="Payment, signature & company chop" />

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Bank">
              <Select
                value={profile.bankName}
                options={BANK_OPTIONS}
                onChange={(bankName) => patchProfile({ bankName })}
              />
            </Field>
            <Field label="Account number">
              <input
                className={cx(monoInputCls, "text-xs")}
                value={profile.bankAccount}
                onChange={(event) =>
                  patchProfile({ bankAccount: event.target.value })
                }
              />
            </Field>
            <Field label="Account holder">
              <input
                className={inputCls}
                value={profile.bankHolder}
                onChange={(event) =>
                  patchProfile({ bankHolder: event.target.value })
                }
              />
            </Field>
          </div>

          <Field label="Notes / terms & conditions" className="mt-3">
            <textarea
              className={cx(inputCls, "min-h-[70px] resize-y text-xs leading-relaxed")}
              value={doc.notes}
              onChange={(event) => patchDoc({ notes: event.target.value })}
            />
          </Field>

          <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-600">
                Payment status
              </span>
              <Segmented<PaymentStatus>
                size="sm"
                options={[
                  { value: "unpaid", label: "Unpaid" },
                  { value: "partial", label: "Partial" },
                  { value: "paid", label: "Paid" },
                ]}
                value={doc.paymentStatus}
                onChange={changePaymentStatus}
              />
            </div>

            {doc.paymentStatus === "partial" ? (
              <div className="mt-2.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] text-slate-500">
                    Enter a deposit by amount or percentage
                  </span>
                  <Segmented<PaymentBasis>
                    size="sm"
                    options={[
                      { value: "amount", label: "Amount" },
                      { value: "percent", label: "Percent" },
                    ]}
                    value={doc.paidBasis}
                    onChange={changePaidBasis}
                  />
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {doc.paidBasis === "percent" ? (
                    <Field
                      label="Percent already paid"
                      hint={`${doc.paidPercent}% = ${money(
                        doc.currency,
                        totals.paid
                      )}`}
                    >
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        className={monoInputCls}
                        value={doc.paidPercent}
                        onChange={handleNumberInput(setPaidPercent)}
                      />
                    </Field>
                  ) : (
                    <Field label={`Amount already paid (${doc.currency})`}>
                      <input
                        type="number"
                        min={0}
                        max={totals.total}
                        step="0.01"
                        className={monoInputCls}
                        value={doc.amountPaid}
                        onChange={handleNumberInput(setAmountPaid)}
                      />
                    </Field>
                  )}
                  <Field label="Payment date">
                    <DatePicker
                      value={doc.paymentDate}
                      onChange={(paymentDate) => patchDoc({ paymentDate })}
                    />
                  </Field>
                </div>
              </div>
            ) : null}

            {doc.paymentStatus === "paid" ? (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckIcon className="h-3.5 w-3.5" />
                  Paid in full
                </span>
                <div className="w-40">
                  <DatePicker
                    value={doc.paymentDate}
                    onChange={(paymentDate) => patchDoc({ paymentDate })}
                  />
                </div>
              </div>
            ) : null}

            <div className="mt-2 flex items-center justify-between border-t border-slate-200/80 pt-2 text-[10.5px]">
              <span className="text-slate-500">
                Paid:{" "}
                <span className="font-mono font-semibold text-slate-700">
                  {money(doc.currency, totals.paid)}
                </span>
                {doc.paymentStatus === "partial"
                  ? ` (${paidPercentDisplay}%)`
                  : ""}
              </span>
              <span className="text-slate-500">
                Balance:{" "}
                <span className="font-mono font-semibold text-slate-900">
                  {money(doc.currency, totals.balance)}
                </span>
                {doc.paymentStatus === "partial"
                  ? ` (${remainingPercentDisplay}%)`
                  : ""}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <SignatureControls
              signature={doc.signature}
              onChange={(signature) => patchDoc({ signature })}
            />
          </div>

          <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Toggle
                checked={doc.useStamp}
                onChange={(useStamp) => patchDoc({ useStamp })}
              >
                <span className="text-[11.5px] font-semibold text-slate-800">
                  Include the company chop (optional)
                </span>
              </Toggle>
              <Button variant="ghost" size="sm" onClick={onEditStamp}>
                Edit chop design
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="mt-2 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
              <span
                className="h-4 w-4 shrink-0 rounded-full ring-2 ring-white ring-offset-1 ring-offset-slate-300"
                style={{ backgroundColor: stamp.ink }}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold text-slate-700">
                  {stamp.shape === "rect"
                    ? "Rectangular invoice chop"
                    : stamp.shape === "round"
                      ? "Round official seal"
                      : "Oval corporate seal"}{" "}
                  · {preset.label}
                </p>
                <p className="truncate text-[10px] text-slate-400">
                  {inkName} · tilt {stamp.angle}° · {stamp.borderStyle} border
                </p>
              </div>
              {doc.useStamp ? (
                <Badge tone="green">On invoice</Badge>
              ) : (
                <Badge>Hidden</Badge>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <SectionTitle
            step={7}
            title="LHDN e-Invoice"
            right={
              <Button
                variant="secondary"
                size="sm"
                onClick={onOpenPack}
              >
                <ShieldIcon className="h-3.5 w-3.5" />
                {compliance.fails > 0
                  ? `${compliance.fails} to fix`
                  : compliance.warns > 0
                    ? `${compliance.warns} warning${compliance.warns === 1 ? "" : "s"}`
                    : "Fields complete"}
              </Button>
            }
          />

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="e-Invoice type">
              <Select
                value={doc.invoiceTypeCode}
                options={INVOICE_TYPE_OPTIONS}
                onChange={changeInvoiceType}
              />
            </Field>
            {doc.invoiceTypeCode !== "01" ? (
              <Field label="Original e-Invoice reference" className="sm:col-span-2">
                <input
                  className={cx(monoInputCls, "text-xs")}
                  value={doc.originalInvoice}
                  onChange={(event) =>
                    patchDoc({ originalInvoice: event.target.value })
                  }
                  placeholder="IRN or original invoice no."
                />
              </Field>
            ) : null}

            {isForeignCurrency ? (
              <Field label={`Exchange rate (${doc.currency} → MYR)`}>
                <input
                  type="number"
                  min={0.000001}
                  step="0.0001"
                  className={monoInputCls}
                  value={doc.exchangeRate}
                  onChange={handleNumberInput((value) =>
                    patchDoc({ exchangeRate: value || 1 })
                  )}
                />
              </Field>
            ) : null}

            <Field label="Billing frequency">
              <Select
                value={doc.billingFrequency}
                options={FREQUENCY_OPTIONS}
                onChange={(billingFrequency) =>
                  patchDoc({ billingFrequency })
                }
              />
            </Field>
            <Field label="Billing period start" hint="Optional">
              <DatePicker
                value={doc.billingPeriodStart}
                onChange={(billingPeriodStart) =>
                  patchDoc({ billingPeriodStart })
                }
              />
            </Field>
            <Field label="Billing period end" hint="Optional">
              <DatePicker
                value={doc.billingPeriodEnd}
                onChange={(billingPeriodEnd) => patchDoc({ billingPeriodEnd })}
              />
            </Field>

            <Field label="Payment mode">
              <Select
                value={doc.paymentMode}
                options={PAYMENT_MODE_OPTIONS}
                onChange={(paymentMode) => patchDoc({ paymentMode })}
              />
            </Field>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              MyInvois tracking — optional
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="e-Invoice status">
                <Select<InvoiceDoc["eInvoiceStatus"]>
                  value={doc.eInvoiceStatus}
                  options={EINVOICE_STATUS_OPTIONS}
                  onChange={(eInvoiceStatus) =>
                    patchDoc({ eInvoiceStatus })
                  }
                />
              </Field>
              <Field label="Validated on" hint="Optional">
                <DatePicker
                  value={doc.validatedAt}
                  onChange={(validatedAt) => patchDoc({ validatedAt })}
                />
              </Field>
              <Field label="IRN / UUID" hint="From MyInvois" className="sm:col-span-2">
                <input
                  className={cx(monoInputCls, "text-xs")}
                  value={doc.irn}
                  onChange={(event) => patchDoc({ irn: event.target.value })}
                  placeholder="Paste the validated document IRN"
                />
              </Field>
              <Field label="Validation link" className="sm:col-span-2">
                <input
                  type="url"
                  className={cx(inputCls, "text-xs")}
                  value={doc.validationLink}
                  onChange={(event) =>
                    patchDoc({ validationLink: event.target.value })
                  }
                  placeholder="https://myinvois.hasil.gov.my/…"
                />
              </Field>
            </div>
            {doc.eInvoiceStatus === "validated" &&
            (doc.irn.trim() || doc.validationLink.trim()) ? (
              <p className="mt-2 text-[10.5px] text-emerald-700">
                A QR code will print on the invoice with the validation link.
              </p>
            ) : null}
          </div>

          <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-700">
                e-Invoice readiness
              </span>
              <Badge
                tone={
                  compliance.fails > 0
                    ? "red"
                    : compliance.warns > 0
                      ? "gold"
                      : "green"
                }
              >
                {compliance.score}% ·{" "}
                {compliance.fails > 0
                  ? `${compliance.fails} to fix`
                  : compliance.warns > 0
                    ? `${compliance.warns} warning${compliance.warns === 1 ? "" : "s"}`
                    : "Fields complete"}
              </Badge>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className={cx(
                  "h-full rounded-full transition-all",
                  compliance.fails > 0
                    ? "bg-amber-500"
                    : compliance.warns > 0
                      ? "bg-gold"
                      : "bg-emerald-500"
                )}
                style={{ width: `${Math.max(4, compliance.score)}%` }}
              />
            </div>

            <div className="mt-2 space-y-1">
              {compliance.checks
                .filter((check) => check.level !== "pass")
                .slice(0, 3)
                .map((check) => (
                  <p
                    key={check.id}
                    className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-slate-600"
                  >
                    <AlertIcon
                      className={cx(
                        "mt-0.5 h-3.5 w-3.5 shrink-0",
                        check.level === "fail"
                          ? "text-red-500"
                          : "text-amber-500"
                      )}
                    />
                    <span>
                      <strong className="font-semibold text-slate-800">
                        {check.label}:
                      </strong>{" "}
                      {check.detail}
                    </span>
                  </p>
                ))}
              {compliance.fails === 0 && compliance.warns === 0 ? (
                <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-emerald-700">
                  <CheckIcon className="h-3.5 w-3.5" />
                  All required e-Invoice fields look complete.
                </p>
              ) : null}
            </div>

            <Button
              variant="secondary"
              size="sm"
              className="mt-2.5"
              onClick={onOpenPack}
            >
              <ShieldIcon className="h-3.5 w-3.5" />
              Open readiness &amp; data pack
            </Button>
          </div>

          <Hint className="mt-3">
            Prepare LHDN e-Invoice data for free: readiness checks, a data pack
            for MyInvois, and a QR from your validation link. No submission, no
            login. Self-billed e-Invoices are not generated here.
          </Hint>
        </Card>
      </section>

      <InvoicePreview
        doc={doc}
        profile={profile}
        design={stamp}
        onPrint={() => window.print()}
      />
    </div>
  );
}
