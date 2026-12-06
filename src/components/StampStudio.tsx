import { useEffect, useRef, useState } from "react";
import { useStudio } from "../store";
import type { CenterMode, EntityType, StampDesign, StampShape } from "../types";
import {
  INK_COLOURS,
  STAMP_SIZES,
  currentSize,
  renderStamp,
  stampToBlob,
} from "../lib/stamp";
import { slugify } from "../lib/format";
import { downloadBlob } from "../lib/download";
import { useFontsReady } from "../lib/hooks";
import {
  Badge,
  Button,
  Card,
  Field,
  Hint,
  SectionTitle,
  Segmented,
  Slider,
  Toggle,
  cx,
  inputCls,
} from "./ui";
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  XIcon,
} from "./Icons";
import { Select, type SelectOption } from "./Select";

const SHAPES: Array<{ value: StampShape; label: string }> = [
  { value: "rect", label: "Invoice box" },
  { value: "round", label: "Round" },
  { value: "oval", label: "Oval" },
];

const REG_LABELS = [
  "Co. Reg. No.:",
  "Registration No.:",
  "No. Pendaftaran:",
  "SSM No.:",
  "",
  "Custom…",
];

const REG_LABEL_OPTIONS: SelectOption<string>[] = REG_LABELS.map((value) => ({
  value,
  label: value || "(no label — number only)",
}));

const ENDORSEMENT_OPTIONS: SelectOption<string>[] = [
  { value: "", label: "None — standard chop" },
  { value: "FOR AND ON BEHALF OF", label: "For and on behalf of" },
  { value: "ISSUED BY", label: "Issued by" },
  { value: "RECEIVED BY", label: "Received by" },
  { value: "PAID", label: "Paid (watermark badge)" },
  { value: "CERTIFIED TRUE COPY", label: "Certified true copy" },
  { value: "CUSTOM", label: "Custom text…" },
];

const BORDER_OPTIONS: SelectOption<StampDesign["borderStyle"]>[] = [
  { value: "double", label: "Double line (classic)" },
  { value: "single", label: "Single thick line" },
  { value: "none", label: "No border — text only" },
];

function ShapeGlyph({ shape }: { shape: StampShape }) {
  if (shape === "round") {
    return <span className="block h-3.5 w-3.5 rounded-full border-[1.5px] border-current" />;
  }
  if (shape === "oval") {
    return <span className="block h-3 w-5 rounded-full border-[1.5px] border-current" />;
  }
  return <span className="block h-3 w-6 rounded-[2px] border-[1.5px] border-current" />;
}

function MockInvoice() {
  return (
    <div className="pointer-events-none absolute inset-0 flex select-none flex-col justify-between p-5 text-slate-700">
      <div className="flex items-start justify-between border-b border-slate-200 pb-2.5">
        <div>
          <div className="text-[8px] font-bold uppercase tracking-[0.14em] text-slate-400">
            Tax invoice / e-invoice
          </div>
          <div className="mt-0.5 text-xs font-extrabold text-slate-800">INV-2026-0842</div>
        </div>
        <div className="text-right text-[8.5px] text-slate-500">
          <div>05 Dec 2026</div>
          <div>Net 30 days</div>
        </div>
      </div>
      <div className="my-auto space-y-1.5 text-[10px]">
        <div className="flex justify-between border-b border-slate-100 pb-1">
          <span className="text-slate-500">Cloud advisory &amp; setup</span>
          <span className="font-semibold">RM 8,500.00</span>
        </div>
        <div className="flex justify-between border-b border-slate-100 pb-1">
          <span className="text-slate-500">SST (8%)</span>
          <span className="font-semibold">RM 680.00</span>
        </div>
        <div className="flex justify-between pt-0.5 text-[10.5px] font-bold text-slate-900">
          <span>TOTAL PAYABLE (MYR)</span>
          <span>RM 9,180.00</span>
        </div>
      </div>
      <div className="flex items-end justify-between">
        <div className="text-[8px] leading-relaxed text-slate-400">
          Computer generated invoice.
          <br />
          Valid with authorised company chop.
        </div>
        <div className="w-36 border-t border-slate-400 pt-1 text-center text-[8px] font-semibold text-slate-600">
          Signature &amp; company chop
        </div>
      </div>
    </div>
  );
}

export function StampStudio({ onGoInvoice }: { onGoInvoice: () => void }) {
  const { profile, setProfile, stamp, setStamp, setDoc, notify } = useStudio();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fontsReady = useFontsReady();
  const [previewBg, setPreviewBg] = useState<"checker" | "invoice">("checker");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    renderStamp(canvasRef.current, stamp, profile, { dpi: 220 });
  }, [stamp, profile, fontsReady]);

  const patchStamp = (patch: Partial<StampDesign>) =>
    setStamp((current) => ({ ...current, ...patch }));

  const size = currentSize(stamp);
  const inkName =
    INK_COLOURS.find((colour) => colour.value === stamp.ink)?.name ?? "Custom ink";

  const chooseShape = (shape: StampShape) => {
    patchStamp({
      shape,
      sizeIndex: shape === "rect" ? 1 : shape === "round" ? 1 : 0,
    });
  };

  const exportPng = async () => {
    setBusy(true);
    try {
      const blob = await stampToBlob(stamp, profile);
      downloadBlob(
        blob,
        `${slugify(profile.name)}-chop-${stamp.shape}-${size.w}x${size.h}mm.png`
      );
      notify("300 DPI transparent PNG downloaded");
    } catch {
      notify("The chop could not be exported. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const copyPng = async () => {
    try {
      const blob = await stampToBlob(stamp, profile);
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setCopied(true);
      notify("Chop copied — paste it into Word, Docs or a PDF editor");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      notify("Clipboard access is blocked here. Download the PNG instead.");
    }
  };

  return (
    <div className="workspace-grid grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
      <section className="no-print min-w-0 space-y-4 xl:col-span-7">
        <Card>
          <SectionTitle
            step={1}
            title="Company & seal"
            right={<Badge tone="navy">MY format</Badge>}
          />

          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                {
                  value: "sdnbhd",
                  label: "Sdn Bhd",
                  desc: "Sendirian Berhad",
                },
                {
                  value: "enterprise",
                  label: "Enterprise",
                  desc: "Sole prop / PLT",
                },
              ] as Array<{ value: EntityType; label: string; desc: string }>
            ).map((entity) => {
              const active = profile.entityType === entity.value;
              return (
                <button
                  key={entity.value}
                  type="button"
                  onClick={() => setProfile((current) => ({ ...current, entityType: entity.value }))}
                  className={cx(
                    "rounded-xl border-2 p-3 text-left transition",
                    active
                      ? "border-ink bg-navy-50/70"
                      : "border-slate-200 bg-white hover:border-navy-300"
                  )}
                >
                  <span className="block text-[11.5px] font-bold text-slate-900">
                    {entity.label}
                  </span>
                  <span className="block text-[10px] text-slate-500">{entity.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                Seal shape
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SHAPES.map((shape) => {
                  const active = stamp.shape === shape.value;
                  return (
                    <button
                      key={shape.value}
                      type="button"
                      onClick={() => chooseShape(shape.value)}
                      className={cx(
                        "flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 transition",
                        active
                          ? "border-ink bg-navy-50/70 text-ink"
                          : "border-slate-200 bg-white text-slate-500 hover:border-navy-300"
                      )}
                    >
                      <ShapeGlyph shape={shape.value} />
                      <span className="text-[10px] font-bold text-slate-800">
                        {shape.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                Physical size
              </span>
              <div className="grid grid-cols-3 gap-2">
                {STAMP_SIZES[stamp.shape].map((preset, index) => {
                  const active = stamp.sizeIndex === index;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => patchStamp({ sizeIndex: index })}
                      className={cx(
                        "rounded-xl border-2 px-1 py-2 text-center transition",
                        active
                          ? "border-ink bg-navy-50/70"
                          : "border-slate-200 bg-white hover:border-navy-300"
                      )}
                    >
                      <span className="block text-[10px] font-bold text-slate-900">
                        {preset.label}
                      </span>
                      <span className="block text-[9px] text-slate-500">{preset.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <Hint className="mt-3">
            {profile.entityType === "sdnbhd"
              ? "Sdn Bhd companies normally use a rectangular chop on invoices and official receipts. Round seals are common for director sign-offs."
              : "Enterprise (sole prop / PLT) chops usually carry the registered business name and SSM number, with the owner's name optional."}
          </Hint>
        </Card>

        <Card>
          <SectionTitle
            step={2}
            title="Chop details"
            right={
              <Toggle checked={stamp.autoCaps} onChange={(autoCaps) => patchStamp({ autoCaps })}>
                Force uppercase
              </Toggle>
            }
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Registered company / business name" className="sm:col-span-2">
              <input
                className={cx(inputCls, "font-semibold")}
                value={profile.name}
                onChange={(event) =>
                  setProfile((current) => ({ ...current, name: event.target.value }))
                }
                maxLength={80}
              />
            </Field>

            <Field label="SSM label">
              <Select
                value={profile.regLabel}
                options={REG_LABEL_OPTIONS}
                onChange={(regLabel) =>
                  setProfile((current) => ({ ...current, regLabel }))
                }
              />
            </Field>
            <Field label="SSM registration number">
              <input
                className={inputCls}
                value={profile.regNumber}
                onChange={(event) =>
                  setProfile((current) => ({
                    ...current,
                    regNumber: event.target.value,
                  }))
                }
                maxLength={48}
              />
            </Field>
            {profile.regLabel === "Custom…" ? (
              <Field label="Custom label text" className="sm:col-span-2">
                <input
                  className={inputCls}
                  value={profile.regLabelCustom}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      regLabelCustom: event.target.value,
                    }))
                  }
                  placeholder="e.g. Reg. No:"
                  maxLength={30}
                />
              </Field>
            ) : null}

            {stamp.shape === "rect" ? (
              <>
                <Field label="Address line 1" className="sm:col-span-2">
                  <input
                    className={inputCls}
                    value={profile.address1}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, address1: event.target.value }))
                    }
                    maxLength={80}
                  />
                </Field>
                <Field label="Address line 2 (postcode, city, state)" className="sm:col-span-2">
                  <input
                    className={inputCls}
                    value={profile.address2}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, address2: event.target.value }))
                    }
                    maxLength={80}
                  />
                </Field>
              </>
            ) : null}

            {stamp.shape === "rect" ? (
              <>
                <Field label="Endorsement header">
                  <Select
                    value={stamp.endorsement}
                    options={ENDORSEMENT_OPTIONS}
                    onChange={(endorsement) => patchStamp({ endorsement })}
                  />
                </Field>
                <Field label="Options">
                  <div className="flex h-[38px] flex-wrap items-center gap-x-4 gap-y-1">
                    <Toggle
                      checked={stamp.showContactLine}
                      onChange={(showContactLine) => patchStamp({ showContactLine })}
                    >
                      Tel / TIN line
                    </Toggle>
                    <Toggle
                      checked={stamp.showSignLine}
                      onChange={(showSignLine) => patchStamp({ showSignLine })}
                    >
                      Signature line
                    </Toggle>
                  </div>
                </Field>
                {stamp.endorsement === "CUSTOM" ? (
                  <Field label="Custom endorsement" className="sm:col-span-2">
                    <input
                      className={inputCls}
                      value={stamp.endorsementCustom}
                      onChange={(event) =>
                        patchStamp({ endorsementCustom: event.target.value })
                      }
                      placeholder="e.g. APPROVED BY"
                      maxLength={40}
                    />
                  </Field>
                ) : null}
              </>
            ) : (
              <Hint className="sm:col-span-2">
                Round and oval seals print the company name on the top arc, the SSM
                number on the bottom arc, and your chosen centre content. Address,
                endorsement and signature-line options apply to the rectangular
                invoice chop.
              </Hint>
            )}
          </div>

          {stamp.shape === "rect" ? (
            <Hint className="mt-3">
              The Tel / TIN line is pulled from your profile ({profile.phone || "phone"} ·{" "}
              {profile.tin || "TIN"}). Edit the profile once and both the chop and invoice
              update.
            </Hint>
          ) : (
            <Hint className="mt-3">
              The business name and SSM number are shared with your invoice, so one edit
              updates both documents.
            </Hint>
          )}
        </Card>

        {stamp.shape !== "rect" ? (
          <Card>
            <SectionTitle
              step={3}
              title={stamp.shape === "round" ? "Round seal centre" : "Oval seal centre"}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Slider
                label="Name font size"
                min={6}
                max={13}
                value={stamp.nameSize}
                onChange={(nameSize) => patchStamp({ nameSize })}
              />
              <Slider
                label="Letter gap"
                min={0}
                max={10}
                value={stamp.nameGap}
                onChange={(nameGap) => patchStamp({ nameGap })}
              />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Side icon
                </span>
                <div className="flex gap-1.5">
                  {["★", "•", "◆", ""].map((icon) => {
                    const active = stamp.icon === icon;
                    return (
                      <button
                        key={icon || "none"}
                        type="button"
                        aria-label={icon ? `Icon ${icon}` : "No icon"}
                        onClick={() => patchStamp({ icon })}
                        className={cx(
                          "flex h-8 w-9 items-center justify-center rounded-lg border text-sm transition",
                          active
                            ? "border-ink bg-navy-50 text-ink"
                            : "border-slate-200 bg-white text-slate-500 hover:border-navy-300"
                        )}
                      >
                        {icon || <XIcon className="h-3.5 w-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Centre content
                </span>
                <Segmented<CenterMode>
                  size="sm"
                  options={[
                    { value: "reg", label: "SSM no." },
                    { value: "text", label: "Text" },
                  ]}
                  value={stamp.centerMode}
                  onChange={(centerMode) => patchStamp({ centerMode })}
                  className="w-full justify-between"
                />
              </div>
            </div>

            {stamp.centerMode === "text" ? (
              <Field label="Centre text" className="mt-3" hint="Use | for two lines">
                <input
                  className={inputCls}
                  value={stamp.centerText}
                  onChange={(event) => patchStamp({ centerText: event.target.value })}
                  maxLength={40}
                />
              </Field>
            ) : null}
          </Card>
        ) : null}

        <Card>
          <SectionTitle step={stamp.shape === "rect" ? 3 : 4} title="Ink & realism" />

          <div className="flex flex-wrap items-center gap-2.5">
            {INK_COLOURS.map((colour) => {
              const active = stamp.ink === colour.value;
              return (
                <button
                  key={colour.value}
                  type="button"
                  aria-label={colour.name}
                  title={colour.name}
                  onClick={() => patchStamp({ ink: colour.value })}
                  className={cx(
                    "flex h-7 w-7 items-center justify-center rounded-full transition hover:scale-110",
                    active
                      ? "ring-2 ring-slate-900 ring-offset-2"
                      : "ring-1 ring-slate-200"
                  )}
                  style={{ backgroundColor: colour.value }}
                >
                  {active ? <CheckIcon className="h-3.5 w-3.5 text-white" /> : null}
                </button>
              );
            })}
            <span className="ml-1 text-[10.5px] text-slate-400">
              Official blue is the Malaysian standard
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field label="Border style">
              <Select<StampDesign["borderStyle"]>
                value={stamp.borderStyle}
                options={BORDER_OPTIONS}
                onChange={(borderStyle) => patchStamp({ borderStyle })}
              />
            </Field>
            <Slider
              label="Ink distress"
              min={0}
              max={60}
              value={stamp.distress}
              suffix="%"
              onChange={(distress) => patchStamp({ distress })}
            />
            <Slider
              label="Stamp angle"
              min={-15}
              max={15}
              value={stamp.angle}
              suffix="°"
              onChange={(angle) => patchStamp({ angle })}
            />
          </div>
        </Card>
      </section>

      <section className="min-w-0 scroll-mt-24 self-stretch xl:col-span-5" data-preview-anchor>
        <div className="sticky top-[88px] space-y-3">
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[13px] font-bold text-slate-900">Live chop preview</h2>
                <p className="mt-0.5 text-[10.5px] text-slate-400">
                  {size.label} · {inkName}
                </p>
              </div>
              <Segmented<"checker" | "invoice">
                size="sm"
                options={[
                  { value: "checker", label: "Transparent" },
                  { value: "invoice", label: "On invoice" },
                ]}
                value={previewBg}
                onChange={setPreviewBg}
              />
            </div>

            <div
              className={cx(
                "relative flex min-h-[286px] items-center justify-center overflow-hidden rounded-xl border p-4 transition-colors",
                previewBg === "checker"
                  ? "checkerboard border-slate-200"
                  : "border-slate-200 bg-white"
              )}
            >
              {previewBg === "invoice" ? <MockInvoice /> : null}
              <canvas
                ref={canvasRef}
                className={cx(
                  "relative z-10 max-h-[250px] max-w-full drop-shadow-sm transition-transform duration-200",
                  previewBg === "invoice" && "translate-y-10 scale-[0.72]"
                )}
              />
            </div>

            <div className="mt-4 space-y-2">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => void exportPng()}
                disabled={busy}
              >
                <DownloadIcon className="h-4 w-4" />
                Download transparent PNG · 300 DPI
              </Button>
              <Button variant="secondary" className="w-full" onClick={() => void copyPng()}>
                {copied ? (
                  <CheckIcon className="h-4 w-4 text-emerald-600" />
                ) : (
                  <CopyIcon className="h-4 w-4" />
                )}
                {copied ? "Copied to clipboard" : "Copy image to clipboard"}
              </Button>
            </div>

            <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-400">
              Exports at {Math.round((size.w / 25.4) * 300)} ×{" "}
              {Math.round((size.h / 25.4) * 300)} px plus a rotation-safe margin.
            </p>

            <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-3">
              <div className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink shadow-sm">
                  <ArrowRightIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-800">
                    Next: your invoice
                  </p>
                  <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500">
                    This chop is added to the invoice signature block. You can
                    change it, or remove it, at any time.
                  </p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                <Button variant="primary" className="w-full" onClick={onGoInvoice}>
                  Continue to invoice
                  <ArrowRightIcon className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setDoc((current) => ({ ...current, useStamp: false }));
                    onGoInvoice();
                  }}
                >
                  Create an invoice without a chop
                </Button>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-slate-900">Stamp size</h2>
              <Badge tone="gold">Print scale</Badge>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {STAMP_SIZES[stamp.shape].map((preset, index) => {
                const active = stamp.sizeIndex === index;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => patchStamp({ sizeIndex: index })}
                    className={cx(
                      "rounded-xl border-2 py-2 text-center transition",
                      active
                        ? "border-ink bg-navy-50/70"
                        : "border-slate-200 bg-white hover:border-navy-300"
                    )}
                  >
                    <span className="block text-[10.5px] font-bold text-slate-900">
                      {preset.label}
                    </span>
                    <span className="block text-[9px] text-slate-500">{preset.desc}</span>
                  </button>
                );
              })}
            </div>
            <Hint className="mt-3">
              The exported PNG includes a transparent margin so the chop never clips
              when you rotate or place it next to a signature.
            </Hint>
          </Card>
        </div>
      </section>
    </div>
  );
}
