import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import { useRef, useState } from "react";
import { useStudio } from "../store";
import type { InvoiceDoc } from "../types";
import { downloadBlob } from "../lib/download";
import {
  addDays,
  formatSavedAt,
  invoiceTotals,
  money,
  nextInvoiceNumber,
  todayISO,
} from "../lib/format";
import { Badge, Button, IconButton } from "./ui";
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FileIcon,
  FolderIcon,
  PlusIcon,
  SaveIcon,
  TrashIcon,
  XIcon,
} from "./Icons";

function invoiceStatusTone(status: string) {
  if (status === "validated") return "green" as const;
  if (status === "submitted") return "navy" as const;
  if (status === "rejected") return "red" as const;
  return "slate" as const;
}

function isReceivable(doc: InvoiceDoc): boolean {
  const title = doc.docTitle.trim().toUpperCase();
  return (
    doc.invoiceTypeCode === "01" &&
    (title === "INVOICE" || title === "TAX INVOICE")
  );
}

function toMyr(doc: InvoiceDoc, amount: number): number {
  return doc.currency === "RM"
    ? amount
    : amount * (Number(doc.exchangeRate) || 1);
}

export function SavedInvoices({
  open,
  onClose,
  onLoaded,
}: {
  open: boolean;
  onClose: () => void;
  onLoaded: () => void;
}) {
  const {
    saved,
    doc,
    setDoc,
    clients,
    deleteClient,
    saveCurrentInvoice,
    newInvoice,
    loadSavedInvoice,
    deleteSavedInvoice,
    exportBackup,
    importBackup,
    resetWorkspace,
    notify,
  } = useStudio();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);

  const outstanding = saved.reduce(
    (sum, entry) =>
      isReceivable(entry.doc)
        ? sum + toMyr(entry.doc, invoiceTotals(entry.doc).balance)
        : sum,
    0
  );

  const handleExport = async () => {
    const backup = await exportBackup();
    downloadBlob(
      new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
      `invoice-chop-backup-${todayISO()}.json`
    );
    notify("Backup JSON downloaded");
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const data: unknown = JSON.parse(text);
      if (await importBackup(data)) {
        notify("Backup restored");
        onClose();
        onLoaded();
      } else {
        notify("That file is not an Invoice & Chop backup");
      }
    } catch {
      notify("The backup could not be read");
    } finally {
      setImporting(false);
    }
  };

  const duplicate = (id: string) => {
    const entry = saved.find((item) => item.id === id);
    if (!entry) return;
    const issueDate = todayISO();
    setDoc({
      ...entry.doc,
      number: nextInvoiceNumber(entry.number),
      issueDate,
      dueDate: addDays(issueDate, 30),
      paymentStatus: "unpaid",
      amountPaid: 0,
      paymentDate: "",
      eInvoiceStatus: "draft",
      irn: "",
      validationLink: "",
      validatedAt: "",
    });
    notify(`${entry.number} duplicated — review the number and dates`);
    onClose();
    onLoaded();
  };

  const convertToInvoice = (id: string) => {
    const entry = saved.find((item) => item.id === id);
    if (!entry) return;
    const issueDate = todayISO();
    setDoc({
      ...entry.doc,
      docTitle: "INVOICE",
      invoiceTypeCode: "01",
      originalInvoice: "",
      number: entry.number.toUpperCase().startsWith("INV")
        ? nextInvoiceNumber(entry.number)
        : `INV-${new Date().getFullYear()}-001`,
      issueDate,
      dueDate: addDays(issueDate, 30),
      paymentStatus: "unpaid",
      amountPaid: 0,
      paymentDate: "",
      eInvoiceStatus: "draft",
      irn: "",
      validationLink: "",
      validatedAt: "",
    });
    notify(`${entry.number} converted to an invoice — review the number`);
    onClose();
    onLoaded();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Dialog open={open} onClose={onClose} className="no-print relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] duration-200 ease-out data-closed:opacity-0"
      />
      <div className="fixed inset-0 flex items-end justify-center p-0 sm:items-center sm:p-6">
        <DialogPanel
          transition
          className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl transition duration-200 ease-out data-closed:translate-y-6 data-closed:opacity-0 sm:max-h-[86vh] sm:rounded-2xl sm:data-closed:translate-y-0 sm:data-closed:scale-95"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-ink">
                <FolderIcon className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-sm font-bold text-slate-900">
                  Document library
                </DialogTitle>
                <p className="text-[10.5px] text-slate-400">
                  {saved.length === 0
                    ? "Save invoices here to reuse them later"
                    : `${saved.length} saved · ${money(
                        "RM",
                        outstanding
                      )} outstanding`}
                </p>
              </div>
            </div>
            <IconButton label="Close" onClick={onClose}>
              <XIcon className="h-4 w-4" />
            </IconButton>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3">
            <Button variant="primary" size="sm" onClick={saveCurrentInvoice}>
              <SaveIcon className="h-3.5 w-3.5" />
              Save current
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                newInvoice();
                onClose();
                onLoaded();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <PlusIcon className="h-3.5 w-3.5" />
              New invoice
            </Button>
            <span className="rounded-md bg-white px-2 py-1 font-mono text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
              {doc.number || "draft"}
            </span>
            <div className="ml-auto flex gap-1.5">
              <Button variant="secondary" size="sm" onClick={() => void handleExport()}>
                <DownloadIcon className="h-3.5 w-3.5" />
                Export backup
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileRef.current?.click()}
                disabled={importing}
              >
                <FolderIcon className="h-3.5 w-3.5" />
                {importing ? "Importing…" : "Import"}
              </Button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                void handleImport(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>

          <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {saved.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                  <FileIcon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-xs font-bold text-slate-700">
                  No saved invoices yet
                </h3>
                <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-slate-400">
                  Save the invoice you are working on, then come back to duplicate
                  it, reprint it or load it for a client.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {saved.map((entry) => {
                  const totals = invoiceTotals(entry.doc);
                  return (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-slate-200/80 bg-white p-3 transition hover:border-slate-300"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-ink">
                          <FileIcon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {entry.doc.docTitle} · {entry.number}
                            </p>
                            <Badge tone={invoiceStatusTone(entry.doc.eInvoiceStatus)}>
                              {entry.doc.eInvoiceStatus}
                            </Badge>
                            <Badge
                              tone={
                                entry.doc.paymentStatus === "paid"
                                  ? "green"
                                  : entry.doc.paymentStatus === "partial"
                                    ? "gold"
                                    : "slate"
                              }
                            >
                              {entry.doc.paymentStatus}
                            </Badge>
                            {entry.doc.consolidated ? (
                              <Badge tone="gold">B2C</Badge>
                            ) : null}
                          </div>
                          <p className="mt-0.5 truncate text-[10.5px] text-slate-400">
                            {entry.client || "No client"} ·{" "}
                            {formatSavedAt(entry.savedAt)} · {entry.doc.currency}{" "}
                            {totals.balance > 0
                              ? `${totals.balance.toFixed(2)} due`
                              : "paid"}
                          </p>
                        </div>
                        <p className="font-mono text-xs font-semibold text-slate-700">
                          {money(entry.doc.currency, entry.total)}
                        </p>
                        <div className="flex items-center gap-1">
                          {["QUOTATION", "PROFORMA INVOICE"].includes(
                            entry.doc.docTitle.trim().toUpperCase()
                          ) ? (
                            <IconButton
                              label="Convert quotation to invoice"
                              onClick={() => convertToInvoice(entry.id)}
                            >
                              <ArrowRightIcon className="h-3.5 w-3.5" />
                            </IconButton>
                          ) : null}
                          <IconButton
                            label="Duplicate invoice"
                            onClick={() => duplicate(entry.id)}
                          >
                            <CopyIcon className="h-3.5 w-3.5" />
                          </IconButton>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              loadSavedInvoice(entry.id);
                              onClose();
                              onLoaded();
                            }}
                          >
                            <CheckIcon className="h-3.5 w-3.5" />
                            Load
                          </Button>
                          <IconButton
                            label="Delete saved invoice"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Delete the saved copy of ${entry.number}? This cannot be undone.`
                                )
                              ) {
                                deleteSavedInvoice(entry.id);
                              }
                            }}
                            className="text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </IconButton>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {clients.length > 0 ? (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    Saved clients
                  </p>
                  <span className="text-[10px] text-slate-400">{clients.length}</span>
                </div>
                <div className="space-y-1.5">
                  {clients.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-white px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-slate-800">
                          {entry.name}
                        </p>
                        <p className="truncate text-[10px] text-slate-400">
                          {entry.client.tin || "No TIN"} ·{" "}
                          {entry.client.reg || "No registration no."}
                        </p>
                      </div>
                      <IconButton
                        label={`Delete saved client ${entry.name}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Remove ${entry.name} from your saved clients?`
                            )
                          ) {
                            deleteClient(entry.id);
                          }
                        }}
                        className="text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <TrashIcon className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
            <p className="text-[10px] leading-relaxed text-slate-400">
              Stored in this browser only. No data leaves your computer.
            </p>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (
                  window.confirm(
                    "Reset your profile, chop design and current invoice to the sample? Saved invoices and clients are kept."
                  )
                ) {
                  resetWorkspace();
                  onClose();
                }
              }}
            >
              Reset workspace
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
