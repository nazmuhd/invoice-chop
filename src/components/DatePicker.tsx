import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import { useState } from "react";
import { formatDate } from "../lib/format";
import { cx, inputCls } from "./ui";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "./Icons";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseISO(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toISO(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function Calendar({
  value,
  onSelect,
  clearable,
}: {
  value: string;
  onSelect: (value: string) => void;
  clearable: boolean;
}) {
  const selected = parseISO(value);
  const [view, setView] = useState(() => {
    const base = selected ?? new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const today = new Date();
  const year = view.getFullYear();
  const month = view.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - firstDay + 1;
    return day >= 1 && day <= daysInMonth
      ? new Date(year, month, day)
      : null;
  });
  const monthLabel = view.toLocaleDateString("en-MY", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="p-2.5">
      <div className="mb-2 flex items-center justify-between gap-1">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setView(new Date(year, month - 1, 1))}
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronLeftIcon className="h-3.5 w-3.5" />
        </button>
        <span className="text-[11.5px] font-bold text-slate-800">
          {monthLabel}
        </span>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setView(new Date(year, month + 1, 1))}
          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronRightIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="pb-1 text-[8.5px] font-bold uppercase tracking-wide text-slate-400"
          >
            {day}
          </span>
        ))}
        {cells.map((date, index) => {
          if (!date) return <span key={`empty-${index}`} />;
          const iso = toISO(date);
          const isSelected = selected ? sameDay(date, selected) : false;
          const isToday = sameDay(date, today);
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelect(iso)}
              aria-label={formatDate(iso)}
              aria-pressed={isSelected}
              className={cx(
                "flex h-7 items-center justify-center rounded-md text-[10.5px] font-medium transition",
                isSelected
                  ? "bg-ink text-white"
                  : isToday
                    ? "bg-navy-50 text-ink ring-1 ring-inset ring-navy-200 hover:bg-navy-100"
                    : "text-slate-700 hover:bg-slate-100"
              )}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-1.5">
        <button
          type="button"
          onClick={() => onSelect(toISO(new Date()))}
          className="px-1.5 py-1 text-[10px] font-semibold text-ink hover:underline"
        >
          Today
        </button>
        {clearable ? (
          <button
            type="button"
            onClick={() => onSelect("")}
            className="px-1.5 py-1 text-[10px] font-semibold text-slate-400 hover:text-slate-700 hover:underline"
          >
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  className,
  clearable = true,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  clearable?: boolean;
}) {
  return (
    <Popover className={cx("relative", className)}>
      <PopoverButton
        className={cx(
          inputCls,
          "flex items-center justify-between gap-2 text-left",
          !value && "text-slate-400"
        )}
      >
        <span className="truncate">{value ? formatDate(value) : placeholder}</span>
        <CalendarIcon className="h-4 w-4 shrink-0 text-slate-400" />
      </PopoverButton>
      <PopoverPanel
        anchor="bottom start"
        transition
        className="z-[80] mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 transition duration-150 ease-out [--anchor-gap:4px] data-closed:scale-95 data-closed:opacity-0"
      >
        {({ close }) => (
          <Calendar
            value={value}
            clearable={clearable}
            onSelect={(next) => {
              onChange(next);
              close();
            }}
          />
        )}
      </PopoverPanel>
    </Popover>
  );
}
