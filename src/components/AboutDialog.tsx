import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from "@headlessui/react";
import { Button, IconButton } from "./ui";
import { ExternalIcon, InfoIcon, ShieldIcon, XIcon } from "./Icons";

export function AboutDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} className="no-print relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] duration-200 ease-out data-closed:opacity-0"
      />
      <div className="fixed inset-0 flex items-end justify-center p-0 sm:items-center sm:p-6">
        <DialogPanel
          transition
          className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl transition duration-200 ease-out data-closed:translate-y-6 data-closed:opacity-0 sm:rounded-2xl sm:data-closed:translate-y-0 sm:data-closed:scale-95"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-ink">
                <InfoIcon className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-sm font-bold text-slate-900">
                  About Invoice &amp; Chop
                </DialogTitle>
                <p className="text-[10.5px] text-slate-400">
                  Free Malaysian invoice &amp; company stamp generator
                </p>
              </div>
            </div>
            <IconButton label="Close" onClick={onClose}>
              <XIcon className="h-4 w-4" />
            </IconButton>
          </div>

          <div className="thin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 text-[11.5px] leading-relaxed text-slate-600">
            <p>
              Invoice &amp; Chop is a free invoice and company stamp (chop)
              generator for Malaysian businesses. It is built for freelancers,
              small businesses and anyone who needs a clean A4 invoice with a
              proper company stamp.
            </p>
            <p>
              Everything runs in your browser. No account, no watermark, no
              uploads and no limits.
            </p>

            <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              {[
                "Not affiliated with, endorsed by, or certified by LHDN, MyInvois or SSM.",
                "It does not submit, sign or validate e-Invoices. Submit through the official MyInvois Portal or API.",
                "The readiness checklist is a completeness aid, not tax, legal or accounting advice.",
                "Everything stays in this browser: invoice text in localStorage, logos and signatures in IndexedDB.",
                "No invoice, client or uploaded file is ever sent anywhere. There is no backend.",
                "The public site counts anonymous page views with Vercel Web Analytics — no cookies, no fingerprinting, never invoice content.",
                "Fonts are bundled locally — no Google Fonts or font CDN requests.",
                "Clearing site data also clears saved invoices and clients.",
                "Export a backup regularly. Browser storage alone is not a substitute for LHDN's record-keeping requirements.",
                "No login and no accounts.",
              ].map((line) => (
                <p key={line} className="flex items-start gap-2">
                  <ShieldIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" />
                  <span>{line}</span>
                </p>
              ))}
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Official references
              </p>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-semibold text-ink">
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
                  MyInvois Portal
                  <ExternalIcon className="h-3 w-3" />
                </a>
              </div>
            </div>

            <p className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2.5 text-[10.5px] text-amber-800">
              Provided as-is, without warranty. Always check the finished
              document and current LHDN requirements before issuing or submitting
              it. The source code is available under the MIT licence.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <p className="text-[10px] text-slate-400">
              Free · local-only · no login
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
