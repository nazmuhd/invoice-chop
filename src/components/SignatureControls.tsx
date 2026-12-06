import { useRef, useState, type DragEvent } from "react";
import type { InvoiceSignature, SignatureMode } from "../types";
import { storeUploadedImage } from "../lib/image";
import { useStoredImage } from "../lib/hooks";
import {
  SIGNATURE_FONTS,
  SIGNATURE_MODES,
  signatureFontFamily,
} from "../lib/signature";
import { Select } from "./Select";
import { Field, Segmented, cx, inputCls } from "./ui";
import { ImageIcon, TrashIcon } from "./Icons";

export function SignatureControls({
  signature,
  onChange,
}: {
  signature: InvoiceSignature;
  onChange: (signature: InvoiceSignature) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const preview = useStoredImage(signature.image);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (value: Partial<InvoiceSignature>) =>
    onChange({ ...signature, ...value });

  const acceptFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Choose a PNG, JPG or SVG image.");
      return;
    }
    setBusy(true);
    try {
      const image = await storeUploadedImage(file, 800);
      patch({ mode: "upload", image });
    } catch {
      setError("That image could not be stored. Try a smaller PNG or SVG.");
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void acceptFile(event.dataTransfer.files?.[0]);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold text-slate-700">
            Authorised signature
          </p>
          <p className="text-[10px] text-slate-400">
            Optional · typed with a free font or upload an image
          </p>
        </div>
        <Segmented<SignatureMode>
          size="sm"
          options={SIGNATURE_MODES.map((mode) => ({
            value: mode.value,
            label: mode.label,
          }))}
          value={signature.mode}
          onChange={(mode) => patch({ mode })}
        />
      </div>

      {signature.mode === "typed" ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Name to sign" className="sm:col-span-2">
            <input
              className={inputCls}
              value={signature.name}
              onChange={(event) => patch({ name: event.target.value })}
              placeholder="e.g. Ahmad bin Ali"
              maxLength={60}
            />
          </Field>
          <Field label="Signature font">
            <Select
              value={signature.font}
              options={SIGNATURE_FONTS.map((font) => ({
                value: font.value,
                label: font.label,
              }))}
              onChange={(font) => patch({ font })}
            />
          </Field>
          <Field label="Preview">
            <div className="flex h-[38px] items-center overflow-hidden border border-slate-200 bg-white px-3">
              <span
                className="truncate text-slate-800"
                style={{
                  fontFamily: signatureFontFamily(signature.font),
                  fontSize: 26,
                  lineHeight: 1,
                }}
              >
                {signature.name.trim() || "Your name"}
              </span>
            </div>
          </Field>
        </div>
      ) : null}

      {signature.mode === "upload" ? (
        <div className="mt-3">
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                fileRef.current?.click();
              }
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cx(
              "flex cursor-pointer items-center gap-3 border p-3 transition",
              dragging
                ? "border-ink bg-navy-50"
                : "border-slate-300 bg-slate-50/60 hover:border-navy-300 hover:bg-navy-50/50"
            )}
          >
            <span className="checkerboard flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden border border-slate-200">
              {preview ? (
                <img
                  src={preview}
                  alt="Signature preview"
                  className="max-h-10 max-w-[72px] object-contain mix-blend-multiply"
                />
              ) : (
                <ImageIcon className="h-5 w-5 text-slate-400" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] font-semibold text-slate-700">
                {busy
                  ? "Processing image…"
                  : signature.image
                    ? "Signature uploaded"
                    : "Upload signature image"}
              </p>
              <p className="text-[10px] leading-relaxed text-slate-400">
                {signature.image
                  ? "Click to replace. PNG with a transparent background works best."
                  : "Click or drop a PNG / SVG · nothing leaves your computer"}
              </p>
            </div>
            {signature.image ? (
              <button
                type="button"
                aria-label="Remove signature image"
                onClick={(event) => {
                  event.stopPropagation();
                  patch({ image: null });
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center text-red-500 transition hover:bg-red-50"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            ) : (
              <span className="border border-slate-300 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-600">
                Browse
              </span>
            )}
          </div>
          {error ? (
            <p className="mt-1.5 text-[10.5px] font-medium text-red-600">{error}</p>
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={(event) => {
              void acceptFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
      ) : null}

      {signature.mode === "none" ? (
        <p className="mt-2 text-[10.5px] text-slate-400">
          No signature will be printed. You can still add the company chop.
        </p>
      ) : null}
    </div>
  );
}
