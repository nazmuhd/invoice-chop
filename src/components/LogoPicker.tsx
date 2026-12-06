import { useRef, useState, type DragEvent } from "react";
import { storeUploadedImage } from "../lib/image";
import { useStoredImage } from "../lib/hooks";
import { cx, IconButton } from "./ui";
import { ImageIcon, TrashIcon } from "./Icons";

export function LogoPicker({
  value,
  onChange,
  note = "Used in your invoice header.",
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  note?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useStoredImage(value);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const accept = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("That file is not an image. Try a PNG, JPG or SVG.");
      return;
    }
    setBusy(true);
    try {
      const id = await storeUploadedImage(file);
      onChange(id);
    } catch {
      setError("That image could not be stored. Try a smaller PNG or SVG.");
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void accept(event.dataTransfer.files?.[0]);
  };

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cx(
          "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-3 transition",
          dragging
            ? "border-ink bg-navy-50"
            : "border-slate-300 bg-slate-50/60 hover:border-navy-300 hover:bg-navy-50/50"
        )}
      >
        <span className="checkerboard flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200">
          {preview ? (
            <img src={preview} alt="Company logo" className="max-h-10 max-w-10 object-contain" />
          ) : (
            <ImageIcon className="h-5 w-5 text-slate-400" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11.5px] font-semibold text-slate-700">
            {busy ? "Processing image…" : value ? "Logo uploaded" : "Upload company logo"}
          </p>
          <p className="truncate text-[10.5px] text-slate-400">
            {value ? note : "PNG, JPG or SVG · click or drop a file"}
          </p>
        </div>
        {value ? (
          <span onClick={(event) => event.stopPropagation()}>
            <IconButton
              label="Remove logo"
              className="text-red-500 hover:bg-red-50 hover:text-red-600"
              onClick={() => onChange(null)}
            >
              <TrashIcon className="h-4 w-4" />
            </IconButton>
          </span>
        ) : (
          <span className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-slate-600">
            Browse
          </span>
        )}
      </div>
      {error ? <p className="mt-1.5 text-[10.5px] font-medium text-red-600">{error}</p> : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(event) => {
          void accept(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </div>
  );
}
