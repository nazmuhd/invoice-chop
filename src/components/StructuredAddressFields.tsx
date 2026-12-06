import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
} from "@headlessui/react";
import type { AddressParts } from "../lib/format";
import { countryName } from "../lib/format";
import { Field, cx, inputCls } from "./ui";
import { AlertIcon, CheckIcon, ChevronDownIcon } from "./Icons";

export function StructuredAddressFields({
  value,
  onChange,
}: {
  value: AddressParts;
  onChange: (patch: Partial<AddressParts>) => void;
}) {
  const complete = [
    value.city,
    value.postcode,
    value.state,
    value.countryCode,
  ].every((part) => part.trim());

  return (
    <Disclosure as="div" className="rounded-xl border border-slate-200/80 bg-slate-50/50">
      {({ open }) => (
        <>
          <DisclosureButton className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left">
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold text-slate-700">
                Structured address
              </span>
              <span className="block truncate text-[10px] text-slate-400">
                {complete
                  ? `${value.postcode} ${value.city}, ${value.state}, ${countryName(
                      value.countryCode
                    )}`
                  : "City, postcode, state and country code for MyInvois"}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {complete ? (
                <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <AlertIcon className="h-3.5 w-3.5 text-amber-500" />
              )}
              <ChevronDownIcon
                className={cx(
                  "h-4 w-4 text-slate-400 transition-transform",
                  open && "rotate-180"
                )}
              />
            </span>
          </DisclosureButton>
          <DisclosurePanel
            transition
            className="grid gap-2.5 border-t border-slate-200/70 px-3 py-3 transition data-closed:opacity-0 sm:grid-cols-2"
          >
            <Field label="City">
              <input
                className={inputCls}
                value={value.city}
                onChange={(event) => onChange({ city: event.target.value })}
                placeholder="e.g. Petaling Jaya"
              />
            </Field>
            <Field label="Postcode">
              <input
                className={inputCls}
                value={value.postcode}
                onChange={(event) => onChange({ postcode: event.target.value })}
                placeholder="e.g. 47810"
              />
            </Field>
            <Field label="State">
              <input
                className={inputCls}
                value={value.state}
                onChange={(event) => onChange({ state: event.target.value })}
                placeholder="e.g. Selangor"
              />
            </Field>
            <Field label="Country code" hint="ISO-3, e.g. MYS">
              <input
                className={cx(inputCls, "font-mono uppercase")}
                value={value.countryCode}
                onChange={(event) =>
                  onChange({ countryCode: event.target.value.toUpperCase() })
                }
                placeholder="MYS"
                maxLength={3}
              />
            </Field>
          </DisclosurePanel>
        </>
      )}
    </Disclosure>
  );
}
