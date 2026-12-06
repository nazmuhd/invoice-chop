import {
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { CheckIcon, ChevronDownIcon } from "./Icons";
import { cx, inputCls } from "./ui";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
  className,
  buttonClassName,
}: {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SelectOption<T>>;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
}) {
  const selected = options.find((option) => option.value === value);

  return (
    <Listbox value={value} onChange={onChange} disabled={disabled}>
      <div className={cx("relative", className)}>
        <ListboxButton
          className={cx(
            inputCls,
            "flex items-center justify-between gap-2 text-left",
            buttonClassName
          )}
        >
          <span className={cx("min-w-0 truncate", !selected && "text-slate-400")}>
            {selected?.label ?? (value || placeholder)}
          </span>
          <ChevronDownIcon className="h-4 w-4 shrink-0 text-slate-400" />
        </ListboxButton>

        <ListboxOptions
          anchor="bottom start"
          transition
          className="z-[80] mt-1 max-h-64! w-[min(22rem,calc(100vw_-_2rem))] overflow-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1 shadow-xl shadow-slate-900/10 transition duration-150 ease-out [--anchor-gap:4px] data-closed:scale-95 data-closed:opacity-0"
        >
          {options.map((option) => (
            <ListboxOption
              key={option.value}
              value={option.value}
              className="group flex cursor-pointer items-start gap-2 rounded-lg px-2.5 py-2 text-[11px] data-focus:bg-navy-50"
            >
              <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink invisible group-data-selected:visible" />
              <span className="min-w-0">
                <span className="block text-slate-700">{option.label}</span>
                {option.hint ? (
                  <span className="mt-0.5 block text-[10px] leading-relaxed text-slate-400">
                    {option.hint}
                  </span>
                ) : null}
              </span>
            </ListboxOption>
          ))}
        </ListboxOptions>
      </div>
    </Listbox>
  );
}
