import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/react";
import { useState } from "react";
import { CLASSIFICATION_CODES } from "../lib/einvoice";
import { cx } from "./ui";
import { CheckIcon, ChevronDownIcon } from "./Icons";

type ClassificationCode = (typeof CLASSIFICATION_CODES)[number];

export function ClassificationCombobox({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (code: string) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const selected =
    CLASSIFICATION_CODES.find((item) => item.code === value) ??
    CLASSIFICATION_CODES.find((item) => item.code === "022")!;

  const filtered =
    query === ""
      ? CLASSIFICATION_CODES
      : CLASSIFICATION_CODES.filter((item) =>
          `${item.code} ${item.label}`.toLowerCase().includes(query.toLowerCase())
        );

  return (
    <Combobox<ClassificationCode>
      value={selected}
      by="code"
      immediate
      onChange={(item) => {
        if (item) onChange(item.code);
      }}
      onClose={() => setQuery("")}
    >
      <div className={cx("relative", className)}>
        <ComboboxInput
          aria-label="LHDN classification code"
          className="w-full rounded-lg border border-slate-300/90 bg-white py-1.5 pl-2 pr-7 font-mono text-[10.5px] text-slate-700 shadow-[inset_0_1px_1px_rgba(15,23,42,0.02)] transition focus:border-ink focus:outline-none focus:ring-[3px] focus:ring-ink/10"
          displayValue={(item: ClassificationCode) =>
            `${item.code} · ${item.label}`
          }
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search code…"
        />
        <ComboboxButton className="absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400 hover:text-slate-700">
          <ChevronDownIcon className="h-3.5 w-3.5" />
        </ComboboxButton>

        <ComboboxOptions
          anchor="bottom start"
          transition
          className="z-[80] mt-1 max-h-64! w-[min(24rem,calc(100vw-2rem))] overflow-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1 shadow-xl shadow-slate-900/10 transition duration-150 ease-out [--anchor-gap:4px] data-closed:scale-95 data-closed:opacity-0"
        >
          {filtered.length === 0 ? (
            <div className="px-3 py-2.5 text-[11px] text-slate-400">
              No classification code matches “{query}”.
            </div>
          ) : (
            filtered.map((item) => (
              <ComboboxOption
                key={item.code}
                value={item}
                className="group flex cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 text-[11px] data-focus:bg-navy-50"
              >
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink invisible group-data-selected:visible" />
                <span className="shrink-0 font-mono font-semibold text-slate-500">
                  {item.code}
                </span>
                <span className="leading-relaxed text-slate-700">{item.label}</span>
              </ComboboxOption>
            ))
          )}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
}
