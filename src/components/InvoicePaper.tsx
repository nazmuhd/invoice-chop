import { useEffect, useRef } from "react";
import type { InvoiceDoc, InvoiceSignature, Profile, StampDesign } from "../types";
import {
  amountInWords,
  formatAddress,
  formatDate,
  formatMoney,
  invoiceTotals,
  money,
} from "../lib/format";
import { contactLineOf, regLabelOf, renderStamp } from "../lib/stamp";
import { GENERAL_TIN, isoCurrency } from "../lib/einvoice";
import { signatureFontFamily } from "../lib/signature";
import { useFontsReady, useQrDataUrl, useStoredImage } from "../lib/hooks";
import { safeHttpUrl } from "../lib/sanitize";

function InvoiceStamp({
  design,
  profile,
}: {
  design: StampDesign;
  profile: Profile;
}) {  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fontsReady = useFontsReady();

  useEffect(() => {
    if (!canvasRef.current) return;
    renderStamp(canvasRef.current, design, profile, { dpi: 300 });
  }, [design, profile, fontsReady]);

  return (
    <canvas
      ref={canvasRef}
      className="mx-auto max-h-[32mm] w-auto max-w-full object-contain"
      aria-label="Company chop"
    />
  );
}

function SignatureMark({
  signature,
  imageUrl,
}: {
  signature: InvoiceSignature;
  imageUrl: string | null;
}) {
  if (signature.mode === "upload" && imageUrl) {
    return (
      <img
        src={imageUrl}
        alt="Authorised signature"
        className="max-h-[16mm] max-w-[50mm] object-contain mix-blend-multiply"
      />
    );
  }
  if (signature.mode === "typed" && signature.name.trim()) {
    return (
      <span
        className="inline-block -rotate-3 text-[30px] leading-none text-slate-800"
        style={{ fontFamily: signatureFontFamily(signature.font) }}
      >
        {signature.name}
      </span>
    );
  }
  return null;
}

export function InvoicePaper({
  doc,
  profile,
  design,
}: {
  doc: InvoiceDoc;
  profile: Profile;
  design: StampDesign;
}) {
  const totals = invoiceTotals(doc);
  const theme = doc.theme;
  const buyer = doc.consolidated
    ? {
        name: "GENERAL PUBLIC",
        reg: "NA",
        address: "NA",
        pic: "",
        tin: GENERAL_TIN.public,
        sst: "NA",
        phone: "",
        email: "",
      }
    : doc.client;
  const qrValue =
    doc.eInvoiceStatus === "validated"
      ? safeHttpUrl(doc.validationLink) ?? ""
      : "";
  const qr = useQrDataUrl(qrValue || null);
  const showEInvoiceBlock =
    doc.eInvoiceStatus === "validated" &&
    Boolean(doc.validationLink.trim() || doc.irn.trim());
  const logoUrl = useStoredImage(profile.logo);
  const signatureUrl = useStoredImage(doc.signature.image);
  const balanceDue = totals.balance;
  const isPaid =
    doc.paymentStatus === "paid" || (totals.total > 0 && balanceDue <= 0);
  const buyerAddress = doc.consolidated ? "NA" : formatAddress(doc.client);
  const supplierAddress = formatAddress(profile);
  const visibleItems = doc.items.filter(
    (item) => item.desc.trim() || (Number(item.qty) || 0) * (Number(item.price) || 0) !== 0
  );
  const hasSignature =
    doc.signature.mode === "upload"
      ? Boolean(doc.signature.image)
      : doc.signature.mode === "typed"
        ? Boolean(doc.signature.name.trim())
        : false;
  const balanceInWords =
    doc.paymentStatus === "partial" && totals.balance > 0;
  const wordsAmount = balanceInWords ? totals.balance : totals.total;
  const signatureLabel =
    hasSignature && doc.useStamp
      ? "Authorised signature & company chop"
      : hasSignature
        ? "Authorised signature"
        : doc.useStamp
          ? "Company chop"
          : "Authorised signature";
  const taxParts = [
    profile.tin.trim() ? `TIN: ${profile.tin.trim()}` : "",
    profile.sst.trim() ? `SST: ${profile.sst.trim()}` : "",
    profile.msic.trim() ? `MSIC: ${profile.msic.trim()}` : "",
  ].filter(Boolean);
  const contact = [
    profile.phone.trim() ? `Tel: ${profile.phone.trim()}` : "",
    profile.email.trim() ? `Email: ${profile.email.trim()}` : "",
  ]
    .filter(Boolean)
    .join("   |   ");
  const stampContact = contactLineOf(profile);

  return (
    <>
      <div>
        <div className="flex items-start justify-between gap-6 border-b-2 pb-4" style={{ borderColor: theme }}>
          <div className="flex min-w-0 max-w-[63%] items-start gap-3">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt=""
                className="h-12 w-auto max-w-[30mm] shrink-0 object-contain"
              />
            ) : null}
            <div className="min-w-0">
              <h1 className="text-[17px] font-extrabold leading-snug tracking-tight text-slate-900">
                {profile.name || "Your company name"}
              </h1>
              {profile.regNumber.trim() ? (
                <p className="mt-0.5 text-[10.5px] font-semibold text-slate-600">
                  {[regLabelOf(profile), profile.regNumber].filter(Boolean).join(" ")}
                </p>
              ) : null}
              {taxParts.length > 0 ? (
                <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                  {taxParts.join("  ·  ")}
                </p>
              ) : null}
              {supplierAddress ? (
                <p className="mt-1.5 whitespace-pre-line text-[10.5px] leading-relaxed text-slate-600">
                  {supplierAddress}
                </p>
              ) : null}
              {contact ? (
                <p className="mt-0.5 text-[10.5px] text-slate-600">{contact}</p>
              ) : null}
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div
              className="text-[22px] font-extrabold uppercase leading-none tracking-tight"
              style={{ color: theme }}
            >
              {doc.docTitle}
            </div>
            <table className="ml-auto mt-2.5 border-collapse text-[10.5px]">
              <tbody>
                <tr>
                  <td className="py-0.5 pr-3 font-medium text-slate-400">Invoice no.</td>
                  <td className="py-0.5 font-mono font-bold text-slate-900">{doc.number}</td>
                </tr>
                <tr>
                  <td className="py-0.5 pr-3 font-medium text-slate-400">Issue date</td>
                  <td className="py-0.5 font-semibold text-slate-800">{formatDate(doc.issueDate)}</td>
                </tr>
                <tr>
                  <td className="py-0.5 pr-3 font-medium text-slate-400">Due date</td>
                  <td className="py-0.5 font-semibold text-slate-800">{formatDate(doc.dueDate)}</td>
                </tr>
                <tr>
                  <td className="py-0.5 pr-3 font-medium text-slate-400">Terms</td>
                  <td className="py-0.5 font-semibold text-slate-800">{doc.terms}</td>
                </tr>
                {doc.poNumber.trim() ? (
                  <tr>
                    <td className="py-0.5 pr-3 font-medium text-slate-400">PO / Ref.</td>
                    <td className="py-0.5 font-semibold text-slate-800">{doc.poNumber}</td>
                  </tr>
                ) : null}
                {doc.invoiceTypeCode !== "01" && doc.originalInvoice.trim() ? (
                  <tr>
                    <td className="py-0.5 pr-3 font-medium text-slate-400">Original ref.</td>
                    <td className="py-0.5 font-mono text-[10px] font-semibold text-slate-800">
                      {doc.originalInvoice}
                    </td>
                  </tr>
                ) : null}
                {isoCurrency(doc.currency) !== "MYR" ? (
                  <tr>
                    <td className="py-0.5 pr-3 font-medium text-slate-400">Exchange rate</td>
                    <td className="py-0.5 font-mono font-semibold text-slate-800">
                      {doc.exchangeRate || 1} / MYR
                    </td>
                  </tr>
                ) : null}
                {doc.billingPeriodStart && doc.billingPeriodEnd ? (
                  <tr>
                    <td className="py-0.5 pr-3 font-medium text-slate-400">Period</td>
                    <td className="py-0.5 font-semibold text-slate-800">
                      {formatDate(doc.billingPeriodStart)} –{" "}
                      {formatDate(doc.billingPeriodEnd)}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-3 py-4">
          <div className="col-span-8">
            <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Bill to
            </div>
            <div className="text-[13px] font-extrabold leading-snug text-slate-900">
              {buyer.name || "—"}
            </div>
            {buyer.reg ? (
              <div className="mt-0.5 text-[10.5px] font-semibold text-slate-600">
                {buyer.reg}
              </div>
            ) : null}
            {buyer.tin ? (
              <div className="mt-0.5 text-[10px] text-slate-500">
                TIN: {buyer.tin}
                {buyer.sst ? `  ·  SST: ${buyer.sst}` : ""}
              </div>
            ) : null}
            {buyerAddress ? (
              <div className="mt-1 whitespace-pre-line text-[10.5px] leading-relaxed text-slate-600">
                {buyerAddress}
              </div>
            ) : null}
            {buyer.pic.trim() ? (
              <div className="mt-1.5 text-[10.5px] font-medium text-slate-700">
                Attn: {buyer.pic}
              </div>
            ) : null}
          </div>
          <div className="col-span-4 flex flex-col justify-center text-right">
            <div className="flex items-center justify-end gap-1.5">
              {doc.paymentStatus === "paid" ? (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-emerald-700">
                  Paid
                </span>
              ) : null}
              {doc.paymentStatus === "partial" ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-amber-700">
                  Part paid
                </span>
              ) : null}
              <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                {balanceDue < totals.total ? "Balance due" : "Amount due"}
              </span>
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold tracking-tight text-slate-900">
              {money(doc.currency, balanceDue)}
            </div>
            <div className="mt-1 text-[9.5px] text-slate-500">
              {visibleItems.length === 0
                ? "Add line items to calculate the total"
                : isPaid
                  ? "Paid in full"
                  : balanceDue < totals.total
                    ? `Total ${money(doc.currency, totals.total)} · by ${formatDate(doc.dueDate)}`
                    : `Payable by ${formatDate(doc.dueDate)}`}
            </div>
          </div>
        </div>

        <table className="mt-1 w-full border-collapse text-left">
          <thead>
            <tr className="text-[10px] uppercase tracking-wide text-white">
              <th
                className="w-9 px-2.5 py-2 text-center font-semibold"
                style={{ backgroundColor: theme }}
              >
                #
              </th>
              <th className="px-2.5 py-2 font-semibold" style={{ backgroundColor: theme }}>
                Description
              </th>
              <th className="w-14 px-2.5 py-2 text-right font-semibold" style={{ backgroundColor: theme }}>
                Qty
              </th>
              <th className="w-24 px-2.5 py-2 text-right font-semibold" style={{ backgroundColor: theme }}>
                Unit price
              </th>
              <th
                className="w-28 px-2.5 py-2 text-right font-semibold"
                style={{ backgroundColor: theme }}
              >
                Amount ({doc.currency})
              </th>
            </tr>
          </thead>
          <tbody className="text-[10.5px]">
            {visibleItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                  No line items yet.
                </td>
              </tr>
            ) : (
              visibleItems.map((item, index) => {
                const lineTotal = (Number(item.qty) || 0) * (Number(item.price) || 0);
                return (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-2.5 py-2.5 text-center font-mono text-slate-400">
                      {index + 1}
                    </td>
                    <td className="px-2.5 py-2.5 font-medium leading-snug text-slate-800">
                      {item.desc || "—"}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono text-slate-700">
                      {item.qty}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono text-slate-700">
                      {formatMoney(item.price)}
                    </td>
                    <td className="px-2.5 py-2.5 text-right font-mono font-bold text-slate-900">
                      {formatMoney(lineTotal)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        <div className="mt-4 flex justify-end">
          <div className="w-[76mm] space-y-1.5 text-[10.5px]">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono font-semibold">{money(doc.currency, totals.subtotal)}</span>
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
              <div className="flex justify-between text-slate-600">
                <span>Shipping / handling</span>
                <span className="font-mono font-semibold">
                  {money(doc.currency, doc.shipping)}
                </span>
              </div>
            ) : null}
            {doc.sstRate > 0 ? (
              <div className="flex justify-between text-slate-600">
                <span>SST ({doc.sstRate}%)</span>
                <span className="font-mono font-semibold">{money(doc.currency, totals.sst)}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t-2 border-slate-800 pt-2 text-[12px] font-extrabold text-slate-900">
              <span>TOTAL ({doc.currency})</span>
              <span className="font-mono text-[13px]" style={{ color: theme }}>
                {money(doc.currency, totals.total)}
              </span>
            </div>
            {totals.paid > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>Paid to date</span>
                <span className="font-mono font-semibold">
                  − {money(doc.currency, totals.paid)}
                </span>
              </div>
            ) : null}
            {totals.paid > 0 ? (
              <div className="flex items-center justify-between border-t border-slate-300 pt-1.5 text-[11px] font-bold text-slate-900">
                <span>BALANCE DUE</span>
                <span className="font-mono">{money(doc.currency, totals.balance)}</span>
              </div>
            ) : null}
          </div>
        </div>

        {visibleItems.length > 0 ? (
          <div className="mt-3 rounded-none border border-slate-700 px-3 py-2 text-[9.5px] leading-relaxed">
            {isPaid ? (
              <span className="font-semibold text-slate-700">
                Paid in full — no balance due.
              </span>
            ) : (
              <>
                <span className="font-bold uppercase tracking-[0.12em] text-slate-400">
                  {balanceInWords ? "Balance in words" : "Amount in words"}:{" "}
                </span>
                <span className="font-semibold text-slate-700">
                  {amountInWords(wordsAmount, doc.currency)}
                </span>
              </>
            )}
          </div>
        ) : null}
      </div>

      <div className="avoid-break mt-6 border-t border-slate-200 pt-5">
        <div className="grid grid-cols-12 items-end gap-4">
          <div className="col-span-7 space-y-3">
            {profile.bankName.trim() ||
            profile.bankAccount.trim() ||
            profile.bankHolder.trim() ? (
              <div className="rounded-none border border-slate-700 p-3">
                <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Remittance / bank transfer
                </div>
                <div className="text-[10.5px] font-bold text-slate-900">
                  {profile.bankName}
                </div>
                <div
                  className="mt-0.5 font-mono text-[10.5px] font-bold"
                  style={{ color: theme }}
                >
                  Account no. {profile.bankAccount}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-600">
                  Account name: {profile.bankHolder}
                </div>
              </div>
            ) : null}
            {doc.notes.trim() ? (
              <div>
                <div className="mb-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                  Terms &amp; notes
                </div>
                <p className="whitespace-pre-line text-[9.5px] leading-relaxed text-slate-500">
                  {doc.notes}
                </p>
              </div>
            ) : null}
            {showEInvoiceBlock ? (
              <div className="flex items-center gap-2.5 rounded-none border border-slate-300 bg-slate-50 p-2.5">
                {qr ? (
                  <img
                    src={qr}
                    alt="MyInvois validation QR"
                    className="h-[17mm] w-[17mm] shrink-0 rounded-none bg-white p-1"
                  />
                ) : null}
                <div className="min-w-0 text-[8px] leading-relaxed">
                  <div className="font-bold uppercase tracking-[0.12em] text-slate-400">
                    Validated e-Invoice
                  </div>
                  {doc.irn ? (
                    <div className="mt-0.5 break-all font-mono text-[7.5px] text-slate-600">
                      IRN {doc.irn}
                    </div>
                  ) : null}
                  {qr ? (
                    <div className="mt-0.5 text-slate-500">
                      Scan to open the validation link
                    </div>
                  ) : null}
                  {doc.validatedAt ? (
                    <div className="text-slate-400">
                      Validated {formatDate(doc.validatedAt)}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <div className="relative col-span-5 text-center">
            <div className="text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
              For &amp; on behalf of
            </div>
            <div className="mt-0.5 text-[10.5px] font-extrabold text-slate-800">
              {profile.name}
            </div>
            <div className="relative my-1 flex h-[37mm] items-center justify-center">
              {hasSignature ? (
                <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center">
                  <SignatureMark
                    signature={doc.signature}
                    imageUrl={signatureUrl}
                  />
                </div>
              ) : null}
              {doc.useStamp ? (
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-center">
                  <InvoiceStamp design={design} profile={profile} />
                </div>
              ) : null}
            </div>
            <div className="mx-4 border-t border-slate-400 pt-1 text-[9.5px] font-semibold text-slate-600">
              {signatureLabel}
            </div>
            {stampContact ? (
              <div className="mt-1 text-[8.5px] text-slate-400">{stampContact}</div>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
