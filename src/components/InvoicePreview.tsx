import { useEffect, useRef, useState } from "react";
import type { InvoiceDoc, Profile, StampDesign } from "../types";
import { InvoicePaper } from "./InvoicePaper";
import { Button, IconButton } from "./ui";
import { MinusIcon, PlusIcon, PrinterIcon } from "./Icons";

const A4_WIDTH_PX = (210 / 25.4) * 96;
const A4_HEIGHT_PX = (297 / 25.4) * 96;

export function InvoicePreview({
  doc,
  profile,
  design,
  onPrint,
}: {
  doc: InvoiceDoc;
  profile: Profile;
  design: StampDesign;
  onPrint: () => void;
}) {
  const measureRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(900);
  const [wide, setWide] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [paperHeight, setPaperHeight] = useState(1123);

  useEffect(() => {
    const element = measureRef.current;
    if (!element) return;
    const update = () => setContainerWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const update = () => {
      setViewportHeight(window.innerHeight);
      setWide(window.matchMedia("(min-width: 1280px)").matches);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    const element = paperRef.current;
    if (!element) return;
    const update = () => setPaperHeight(element.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const widthFit = Math.min(1, containerWidth / A4_WIDTH_PX);
  const heightFit = Math.min(
    1,
    (viewportHeight - 270) / A4_HEIGHT_PX
  );
  const fit = wide
    ? Math.max(0.4, Math.min(widthFit, heightFit))
    : widthFit;
  const scale = Math.max(0.2, fit * zoom);
  const displayPercent = Math.round(scale * 100);

  const zoomBy = (delta: number) => {
    setZoom((current) =>
      Math.min(1.8, Math.max(0.6, Math.round((current + delta) * 20) / 20))
    );
  };

  return (
    <div className="preview-col min-w-0 scroll-mt-24 self-stretch xl:col-span-6 2xl:col-span-7" data-preview-anchor>
      <div className="sticky top-[88px]">
        <div className="preview-toolbar mb-3 flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-2.5 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-2 pl-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-semibold text-slate-600">Live A4 preview</span>
          </div>
          <div className="flex items-center gap-1">
            <IconButton label="Zoom out" size="sm" onClick={() => zoomBy(-0.1)}>
              <MinusIcon className="h-3.5 w-3.5" />
            </IconButton>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset zoom"
              className="min-w-[46px] rounded-md px-1.5 py-1 font-mono text-[10.5px] font-semibold text-slate-500 transition hover:bg-slate-100"
            >
              {displayPercent}%
            </button>
            <IconButton label="Zoom in" size="sm" onClick={() => zoomBy(0.1)}>
              <PlusIcon className="h-3.5 w-3.5" />
            </IconButton>
            <span className="mx-1 h-5 w-px bg-slate-200" />
            <Button variant="secondary" size="sm" onClick={onPrint}>
              <PrinterIcon className="h-3.5 w-3.5" />
              Print
            </Button>
          </div>
        </div>

        <div className="paper-frame thin-scroll overflow-auto rounded-2xl border border-slate-200/60 p-3 sm:p-5 xl:max-h-[calc(100dvh_-_224px)]">
          <div ref={measureRef} className="w-full">
            <div
              className="paper-fit relative mx-auto"
              style={{ width: A4_WIDTH_PX * scale, height: paperHeight * scale }}
            >
              <div
                className="paper-scale absolute left-0 top-0"
                style={{ transform: `scale(${scale})` }}
              >
                <div ref={paperRef} className="invoice-paper">
                  <InvoicePaper doc={doc} profile={profile} design={design} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="no-print mt-2 text-center text-[10px] leading-relaxed text-slate-400">
          A4 portrait · 210 × 297 mm · in the print dialog choose{" "}
          <span className="font-medium text-slate-500">Margins: None</span> and turn off
          browser headers.
        </p>
      </div>
    </div>
  );
}
