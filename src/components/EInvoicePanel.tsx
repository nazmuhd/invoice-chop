import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import { useEffect, useState } from "react";
import { useStudio } from "../store";
import {
  buildCompliance,
  buildEInvoicePack,
  classificationLabel,
  EINVOICE_STATUSES,
  isoCurrency,
  packToCsv,
  packToSummary,
  taxTypeLabel,
} from "../lib/einvoice";
import {
  formatDate,
  formatSavedAt,
  money,
  slugify,
} from "../lib/format";
import { downloadBlob } from "../lib/download";
import { useQrDataUrl } from "../lib/hooks";
import { safeHttpUrl } from "../lib/sanitize";
import {
  Badge,
  Button,
  IconButton,
  Segmented,
  cx,
} from "./ui";
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  ExternalIcon,
  ShieldIcon,
  XIcon,
} from "./Icons";

function CheckRow({
  level,
  label,
  detail,
}: {
  level: "pass" | "warn" | "fail";
  label: string;
  detail: string;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-white px-3 py-2.5">
      <span
        className={cx(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
          level === "pass"
            ? "bg-emerald-50 text-emerald-600"
            : level === "warn"
              ? "bg-amber-50 text-amber-600"
              : "bg-red-50 text-red-600"
        )}
      >
        {level === "pass" ? (
          <CheckIcon className="h-3.5 w-3.5" />
        ) : (
          <AlertIcon className="h-3.5 w-3.5" />
        )}
      </span>
      <div className="min-w-0">
        <p className="text-[11.5px] font-semibold text-slate-800">{label}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500">
          {detail}
        </p>
      </div>
    </div>
  );
}

function FieldLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 py-1.5 text-[11px] last:border-0">
      <span className="shrink-0 text-slate-400">{label}</span>
      <span className="min-w-0 break-words text-right font-medium text-slate-700">
        {value || "—"}
      </span>
    </div>
  );
}

export function EInvoicePanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { profile, doc, notify } = useStudio();
  const [view, setView] = useState<"readiness" | "pack">("readiness");
  const compliance = buildCompliance(profile, doc);
  const pack = buildEInvoicePack(profile, doc);
  const validationHref = safeHttpUrl(doc.validationLink);
  const qr = useQrDataUrl(
    doc.eInvoiceStatus === "validated" ? validationHref : null
  );

  useEffect(() => {
    if (open) {
      setView("readiness");
    }
  }, [open]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied to clipboard`);
    } catch {
      notify("Clipboard access is blocked in this browser");
    }
  };

  const downloadJson = () => {
    downloadBlob(
      new Blob([JSON.stringify(pack, null, 2)], { type: "application/json" }),
      `${slugify(doc.number, "invoice")}-einvoice-data.json`
    );
    notify("e-Invoice data pack downloaded");
  };

  const downloadCsv = () => {
    downloadBlob(
      new Blob([packToCsv(pack)], { type: "text/csv;charset=utf-8" }),
      `${slugify(doc.number, "invoice")}-einvoice-lines.csv`
    );
    notify("Line-item CSV downloaded");
  };

  const statusLabel =
    EINVOICE_STATUSES.find((status) => status.value === doc.eInvoiceStatus)
      ?.label ?? "Draft";

  const sortedChecks = [...compliance.checks].sort((a, b) => {
    const rank = { fail: 0, warn: 1, pass: 2 } as const;
    return rank[a.level] - rank[b.level];
  });

  return (
    <Dialog open={open} onClose={onClose} className="no-print relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] duration-200 ease-out data-closed:opacity-0"
      />
      <div className="fixed inset-0 flex items-end justify-center p-0 sm:items-center sm:p-6">
        <DialogPanel
          transition
          className="relative flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl transition duration-200 ease-out data-closed:translate-y-6 data-closed:opacity-0 sm:max-h-[88vh] sm:rounded-2xl sm:data-closed:translate-y-0 sm:data-closed:scale-95"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-ink">
                <ShieldIcon className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-sm font-bold text-slate-900">
                  LHDN e-Invoice pack
                </DialogTitle>
                <p className="text-[10.5px] text-slate-400">
                  Readiness, data pack and MyInvois tracking for {doc.number || "this invoice"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                tone={
                  compliance.fails > 0
                    ? "red"
                    : compliance.warns > 0
                      ? "gold"
                      : "green"
                }
              >
                {compliance.score}% complete
              </Badge>
              <IconButton label="Close" onClick={onClose}>
                <XIcon className="h-4 w-4" />
              </IconButton>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
            <Segmented<"readiness" | "pack">
              size="sm"
              options={[
                { value: "readiness", label: "Readiness" },
                { value: "pack", label: "Data pack" },
              ]}
              value={view}
              onChange={setView}
            />
            <div className="ml-auto flex flex-wrap gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void copyText(packToSummary(pack), "Summary")}
              >
                <CopyIcon className="h-3.5 w-3.5" />
                Copy summary
              </Button>
              <Button variant="secondary" size="sm" onClick={downloadCsv}>
                <DownloadIcon className="h-3.5 w-3.5" />
                CSV
              </Button>
              <Button variant="primary" size="sm" onClick={downloadJson}>
                <DownloadIcon className="h-3.5 w-3.5" />
                JSON pack
              </Button>
            </div>
          </div>

          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {view === "readiness" ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        Completeness
                      </p>
                      <p className="mt-0.5 font-display text-3xl leading-none text-slate-900">
                        {compliance.score}
                        <span className="ml-1 text-base text-slate-400">%</span>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <span
                        className={cx(
                          "rounded-lg border px-2.5 py-1 text-[10px] font-semibold",
                          compliance.fails > 0
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-slate-200 bg-white text-slate-400"
                        )}
                      >
                        {compliance.fails} to fix
                      </span>
                      <span
                        className={cx(
                          "rounded-lg border px-2.5 py-1 text-[10px] font-semibold",
                          compliance.warns > 0
                            ? "border-amber-200 bg-amber-50 text-amber-700"
                            : "border-slate-200 bg-white text-slate-400"
                        )}
                      >
                        {compliance.warns} warning
                        {compliance.warns === 1 ? "" : "s"}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={cx(
                        "h-full rounded-full",
                        compliance.fails > 0
                          ? "bg-amber-500"
                          : compliance.warns > 0
                            ? "bg-gold"
                            : "bg-emerald-500"
                      )}
                      style={{ width: `${Math.max(4, compliance.score)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
                    A practical checklist based on LHDN's 55 e-Invoice data
                    fields. It does not validate TINs against MyInvois or replace
                    the portal's own validation.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    LHDN 2026 notes
                  </p>
                  <ul className="mt-1.5 space-y-1.5 text-[10.5px] leading-relaxed text-slate-600">
                    <li>
                      <strong className="font-semibold text-slate-800">
                        RM3 million exemption.
                      </strong>{" "}
                      LHDN raised the threshold to RM3,000,000 on 30 August 2026.
                      Businesses below it are generally exempt from issuing
                      e-Invoices, unless they are group-linked to a larger entity.
                    </li>
                    <li>
                      <strong className="font-semibold text-slate-800">
                        Consolidated B2C.
                      </strong>{" "}
                      Submit the consolidated e-Invoice within 7 calendar days
                      after the month end.
                    </li>
                    <li>
                      <strong className="font-semibold text-slate-800">
                        Above RM10,000.
                      </strong>{" "}
                      A single transaction above RM10,000 generally needs an
                      individual e-Invoice from 1 Jan 2026; check whether the
                      interim relaxation applies to you.
                    </li>
                    <li>
                      <strong className="font-semibold text-slate-800">
                        Not supported here.
                      </strong>{" "}
                      Self-billed e-Invoices (imports / foreign suppliers) need the
                      supplier and buyer roles reversed and are not generated by
                      this tool.
                    </li>
                  </ul>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-semibold text-ink">
                    <a
                      href="https://www.hasil.gov.my/en/e-invois/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      LHDN e-Invoice guideline
                      <ExternalIcon className="h-3 w-3" />
                    </a>
                    <a
                      href="https://myinvois.hasil.gov.my"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      MyInvois portal
                      <ExternalIcon className="h-3 w-3" />
                    </a>
                  </div>
                  <p className="mt-1.5 text-[9.5px] text-slate-400">
                    Rules reflected as of December 2026. Check the latest
                    guideline before you rely on them.
                  </p>
                </div>

                <div className="space-y-1.5">
                  {sortedChecks.map((check) => (
                    <CheckRow
                      key={check.id}
                      level={check.level}
                      label={check.label}
                      detail={check.detail}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-slate-200/80 p-3.5">
                    <div className="mb-1 flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        Supplier
                      </p>
                      <Badge tone="navy">BRN {pack.document.supplier.idNo}</Badge>
                    </div>
                    <p className="text-xs font-bold text-slate-900">
                      {pack.document.supplier.name}
                    </p>
                    <div className="mt-1.5">
                      <FieldLine label="TIN" value={pack.document.supplier.tin} />
                      <FieldLine
                        label="SST"
                        value={pack.document.supplier.sstRegistrationNumber}
                      />
                      <FieldLine
                        label="MSIC"
                        value={pack.document.supplier.msicCode}
                      />
                      <FieldLine
                        label="Activity"
                        value={pack.document.supplier.businessActivityDescription}
                      />
                      <FieldLine
                        label="Address"
                        value={pack.document.supplier.address}
                      />
                      <FieldLine
                        label="Contact"
                        value={[
                          pack.document.supplier.contactNumber,
                          pack.document.supplier.email,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 p-3.5">
                    <div className="mb-1 flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                        Buyer
                      </p>
                      <Badge tone={doc.consolidated ? "gold" : "slate"}>
                        {doc.consolidated ? "Consolidated B2C" : doc.client.type}
                      </Badge>
                    </div>
                    <p className="text-xs font-bold text-slate-900">
                      {pack.document.buyer.name || "—"}
                    </p>
                    <div className="mt-1.5">
                      <FieldLine label="TIN" value={pack.document.buyer.tin} />
                      <FieldLine
                        label={pack.document.buyer.idType}
                        value={pack.document.buyer.idNo}
                      />
                      <FieldLine
                        label="SST"
                        value={pack.document.buyer.sstRegistrationNumber}
                      />
                      <FieldLine
                        label="Address"
                        value={pack.document.buyer.address}
                      />
                      <FieldLine
                        label="Contact"
                        value={[
                          pack.document.buyer.contactNumber,
                          pack.document.buyer.email,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/80 p-3.5">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Document
                  </p>
                  <div className="grid gap-x-6 sm:grid-cols-2">
                    <div>
                      <FieldLine label="e-Invoice type" value={`${doc.invoiceTypeCode} — ${doc.docTitle}`} />
                      <FieldLine label="Number" value={doc.number} />
                      <FieldLine label="Invoice date" value={formatDate(doc.issueDate)} />
                      <FieldLine label="Currency" value={`${isoCurrency(doc.currency)} · rate ${doc.exchangeRate || 1}`} />
                      <FieldLine
                        label="Original reference"
                        value={doc.originalInvoice || "—"}
                      />
                      <FieldLine label="Payment mode" value={doc.paymentMode} />
                    </div>
                    <div>
                      <FieldLine
                        label="Subtotal"
                        value={money(doc.currency, pack.document.totals.subtotal)}
                      />
                      <FieldLine
                        label="Discount"
                        value={money(doc.currency, pack.document.totals.discount)}
                      />
                      <FieldLine
                        label="Charges"
                        value={money(doc.currency, pack.document.totals.charges)}
                      />
                      <FieldLine
                        label="Total excluding tax"
                        value={money(doc.currency, pack.document.totals.totalExcludingTax)}
                      />
                      <FieldLine
                        label="Tax"
                        value={money(doc.currency, pack.document.totals.totalTax)}
                      />
                      <FieldLine
                        label="Total payable"
                        value={money(doc.currency, pack.document.totals.totalPayable)}
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200/80">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-3.5 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                      Line items
                    </p>
                    <span className="text-[10px] text-slate-400">
                      {doc.items.length} line{doc.items.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] border-collapse text-left text-[10.5px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[9px] uppercase tracking-wide text-slate-400">
                          <th className="px-3 py-2 font-semibold">#</th>
                          <th className="px-3 py-2 font-semibold">Description</th>
                          <th className="px-3 py-2 font-semibold">Classification</th>
                          <th className="px-3 py-2 text-right font-semibold">Qty</th>
                          <th className="px-3 py-2 text-right font-semibold">Unit</th>
                          <th className="px-3 py-2 text-right font-semibold">Tax</th>
                          <th className="px-3 py-2 text-right font-semibold">Tax amt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pack.lineItems.map((line) => (
                          <tr key={line.id} className="border-b border-slate-50 last:border-0">
                            <td className="px-3 py-2 font-mono text-slate-400">{line.id}</td>
                            <td className="max-w-[220px] px-3 py-2 text-slate-700">
                              {line.description || "—"}
                            </td>
                            <td className="px-3 py-2">
                              <span className="font-mono font-semibold text-slate-700">
                                {line.classification}
                              </span>
                              <span className="ml-1 text-slate-400">
                                {classificationLabel(line.classification)}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-slate-600">
                              {line.quantity}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-slate-600">
                              {line.unitPrice}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600">
                              {line.taxType} · {taxTypeLabel(line.taxType)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold text-slate-800">
                              {line.taxAmount.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
                  <div className="rounded-xl border border-slate-200/80 p-3.5">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                      MyInvois tracking
                    </p>
                    <FieldLine label="Status" value={statusLabel} />
                    <FieldLine label="IRN / UUID" value={doc.irn} />
                    <FieldLine label="Validated on" value={formatSavedAt(doc.validatedAt)} />
                    <FieldLine label="Validation link" value={doc.validationLink} />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {doc.irn ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void copyText(doc.irn, "IRN")}
                        >
                          <CopyIcon className="h-3.5 w-3.5" />
                          Copy IRN
                        </Button>
                      ) : null}
                      {validationHref ? (
                        <a
                          href={validationHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <ExternalIcon className="h-3.5 w-3.5" />
                          Open link
                        </a>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 text-center">
                    {qr ? (
                      <>
                        <img
                          src={qr}
                          alt="MyInvois validation QR code"
                          className="h-32 w-32 rounded-lg border border-slate-200 bg-white p-1.5"
                        />
                        <p className="mt-2 text-[9.5px] leading-relaxed text-slate-400">
                          QR from your validation link. It prints on the invoice.
                        </p>
                      </>
                    ) : (
                      <>
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-300">
                          <ShieldIcon className="h-5 w-5" />
                        </span>
                        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
                          Set the status to <strong>Validated</strong> and add the
                          MyInvois validation link to generate a QR for the invoice.
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                  <p className="text-[10.5px] leading-relaxed text-amber-800">
                    <strong className="font-semibold">Data pack, not a submission.</strong>{" "}
                    This JSON/CSV is for manual entry into the MyInvois Portal or
                    for your records. It is not digitally signed, has no access to
                    MyInvois, and may need mapping to the latest LHDN batch
                    template. MyInvois also expects addresses split into address
                    lines, city, postcode, state and country — this app keeps a
                    free-text address. Check every figure against the official
                    portal before submitting.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
            <p className="text-[10px] leading-relaxed text-slate-400">
              No data leaves your computer.
            </p>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
