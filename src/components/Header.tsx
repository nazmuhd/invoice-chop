import { Button } from "./ui";
import {
  EyeIcon,
  FileIcon,
  FolderIcon,
  PrinterIcon,
  ShieldIcon,
  StampIcon,
} from "./Icons";
import type { ReactNode } from "react";

export type Tab = "stamp" | "invoice";

function BrandMark() {
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0 drop-shadow-sm" aria-hidden>
      <rect width="40" height="40" rx="9" fill="#1e3a8a" />
      <path
        d="M11.5 9.5H22l5 5v16H11.5z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M22 9.5V14.5H27"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M15 18.5h8M15 22h5.5"
        stroke="#ffffff"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect x="20.5" y="23" width="10" height="8" fill="#e3bf5c" />
      <path
        d="M23.5 26h4M23.5 28.5h3"
        stroke="#1e3a8a"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-[11.5px] font-semibold transition sm:flex-none " +
        (active
          ? "bg-slate-900 text-white shadow-sm"
          : "text-slate-500 hover:bg-slate-900/5 hover:text-slate-900")
      }
    >
      <span className="hidden sm:inline-flex">{icon}</span>
      {children}
    </button>
  );
}

export function Header({
  tab,
  onTabChange,
  onOpenSaved,
  onPrint,
  onPreview,
  onOpenEInvoice,
  savedCount,
}: {
  tab: Tab;
  onTabChange: (tab: Tab) => void;
  onOpenSaved: () => void;
  onPrint: () => void;
  onPreview: () => void;
  onOpenEInvoice: () => void;
  savedCount: number;
}) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <BrandMark />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap text-[20px] font-extrabold leading-none tracking-[-0.02em] text-slate-900 sm:text-[22px]">
                Invoice &amp; Chop
              </span>
              <span className="hidden rounded-full border border-gold/40 bg-gold/10 px-1.5 py-[2px] text-[8.5px] font-bold uppercase tracking-[0.16em] text-gold sm:inline">
                Malaysia
              </span>
            </div>
            <p className="mt-1 truncate text-[10.5px] text-slate-500">
              <span className="sm:hidden">Free invoice &amp; chop generator.</span>
              <span className="hidden sm:inline">
                Free Malaysian invoice generator with company stamp.
              </span>
            </p>
          </div>
        </div>

        <nav className="order-3 w-full sm:order-none sm:w-auto sm:flex-none">
          <div className="flex w-full items-center rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:w-auto">
            <TabButton
              active={tab === "stamp"}
              onClick={() => onTabChange("stamp")}
              icon={<StampIcon className="h-4 w-4" />}
            >
              <span className="sm:hidden">Chop</span>
              <span className="hidden sm:inline">Company chop</span>
            </TabButton>
            <TabButton
              active={tab === "invoice"}
              onClick={() => onTabChange("invoice")}
              icon={<FileIcon className="h-4 w-4" />}
            >
              Invoice
            </TabButton>
          </div>
        </nav>

        <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-2">
          <Button
            variant="secondary"
            onClick={onPreview}
            className="px-2.5 xl:hidden"
            title="Jump to the live preview"
            aria-label="Jump to the live preview"
          >
            <EyeIcon className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            onClick={onOpenSaved}
            className="px-2.5 sm:px-3.5"
            aria-label={`Saved invoices (${savedCount})`}
          >
            <FolderIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Saved</span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
              {savedCount}
            </span>
          </Button>

          {tab === "invoice" ? (
            <>
              <span className="hidden lg:inline-flex">
                <Button
                  variant="secondary"
                  onClick={onOpenEInvoice}
                  className="px-3.5"
                >
                  <ShieldIcon className="h-4 w-4" />
                  <span>e-Invoice</span>
                </Button>
              </span>
              <span className="hidden sm:inline-flex">
                <Button variant="primary" onClick={onPrint}>
                  <PrinterIcon className="h-4 w-4" />
                  <span>Print / PDF</span>
                </Button>
              </span>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
