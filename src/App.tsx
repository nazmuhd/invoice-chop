import { Suspense, lazy, useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import { useStudio } from "./store";
import { Header, type Tab } from "./components/Header";
import { StampStudio } from "./components/StampStudio";
import { SavedInvoices } from "./components/SavedInvoices";
import { EInvoicePanel } from "./components/EInvoicePanel";
import { AboutDialog } from "./components/AboutDialog";
import { CheckIcon, ShieldIcon } from "./components/Icons";

const InvoiceStudio = lazy(() =>
  import("./components/InvoiceStudio").then((module) => ({
    default: module.InvoiceStudio,
  }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function StudioFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-ink" />
        <p className="text-[11px] font-medium text-slate-400">
          Loading invoice studio…
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const { saved, toasts, notify } = useStudio();
  const [tab, setTabState] = useState<Tab>(() => {
    if (typeof window === "undefined") return "stamp";
    return window.location.hash === "#invoice" ? "invoice" : "stamp";
  });
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [packOpen, setPackOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const setTab = (next: Tab) => {
    setTabState(next);
    const hash = next === "invoice" ? "#invoice" : "#chop";
    if (window.location.hash !== hash) {
      window.history.replaceState(null, "", hash);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [tab]);

  useEffect(() => {
    const onHashChange = () => {
      setTabState(window.location.hash === "#invoice" ? "invoice" : "stamp");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import("./components/InvoiceStudio");
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const onOfflineReady = () =>
      notify("App cached — it now works offline.");
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("app-offline-ready", onOfflineReady);
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("app-offline-ready", onOfflineReady);
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, [notify]);

  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <Header
        tab={tab}
        onTabChange={setTab}
        onOpenSaved={() => setLibraryOpen(true)}
        onPrint={() => window.print()}
        onPreview={() =>
          document
            .querySelector("[data-preview-anchor]")
            ?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
        onOpenEInvoice={() => setPackOpen(true)}
        savedCount={saved.length}
      />

      <main className="mx-auto w-full max-w-[1560px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {tab === "invoice" ? (
          <Suspense fallback={<StudioFallback />}>
            <InvoiceStudio
              onEditStamp={() => setTab("stamp")}
              onOpenPack={() => setPackOpen(true)}
            />
          </Suspense>
        ) : (
          <StampStudio onGoInvoice={() => setTab("invoice")} />
        )}
      </main>

      <footer className="no-print border-t border-slate-200/70 bg-white/40">
        <div className="mx-auto flex max-w-[1560px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-4 text-[10.5px] text-slate-400 sm:px-6">
          <p>
            Invoice &amp; Chop · free Malaysian invoice &amp; company stamp
            (chop) generator.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {installPrompt ? (
              <button
                type="button"
                onClick={() => void installApp()}
                className="font-semibold text-ink underline-offset-2 transition hover:underline"
              >
                Install app
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="font-semibold text-slate-500 underline-offset-2 transition hover:text-ink hover:underline"
            >
              About &amp; disclaimer
            </button>
            <p className="inline-flex items-center gap-1.5">
              <ShieldIcon className="h-3.5 w-3.5" />
              Invoice data stays in your browser · no login · no watermark
            </p>
          </div>
        </div>
      </footer>

      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="toast pointer-events-auto flex items-center gap-2 rounded-xl border border-slate-700/60 bg-slate-900 px-4 py-2.5 text-[11.5px] font-medium text-white shadow-xl shadow-slate-900/20"
          >
            <CheckIcon className="h-4 w-4 shrink-0 text-emerald-400" />
            {toast.message}
          </div>
        ))}
      </div>

      <SavedInvoices
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onLoaded={() => setTab("invoice")}
      />

      <EInvoicePanel open={packOpen} onClose={() => setPackOpen(false)} />
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />

      <Analytics />
    </div>
  );
}
