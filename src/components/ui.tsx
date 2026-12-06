import {
  Field as HUIField,
  Label as HUILabel,
  Radio,
  RadioGroup,
  Switch,
} from "@headlessui/react";
import type {
  ButtonHTMLAttributes,
  ReactNode,
} from "react";

export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export const inputCls =
  "w-full rounded-lg border border-slate-300/90 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 shadow-[inset_0_1px_1px_rgba(15,23,42,0.02)] transition focus:border-ink focus:outline-none focus:ring-[3px] focus:ring-ink/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

export const monoInputCls = `${inputCls} font-mono tracking-tight`;

export const labelCls = "text-[11px] font-semibold text-slate-600";

export function Card({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cx(
        "rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5",
        className
      )}
    >
      {children}
    </section>
  );
}

export function SectionTitle({
  step,
  title,
  right,
  description,
}: {
  step: number | string;
  title: string;
  right?: ReactNode;
  description?: string;
}) {
  return (
    <div className="mb-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-900 text-[10px] font-bold text-white">
            {step}
          </span>
          <h2 className="truncate text-[13px] font-bold tracking-tight text-slate-900">
            {title}
          </h2>
        </div>
        {right ? <div className="shrink-0">{right}</div> : null}
      </div>
      {description ? (
        <p className="mt-1.5 pl-[30px] text-[11px] leading-relaxed text-slate-400">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className={labelCls}>{label}</span>
        {hint ? <span className="text-[10px] text-slate-400">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "subtle";
type ButtonSize = "sm" | "md";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-white shadow-sm shadow-ink/20 hover:bg-navy-800 active:bg-navy-900",
  secondary:
    "border border-slate-300/90 bg-white text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-400 hover:bg-slate-50",
  ghost: "text-slate-600 hover:bg-slate-900/5 hover:text-slate-900",
  danger: "text-red-600 hover:bg-red-50",
  subtle: "bg-slate-100 text-slate-700 hover:bg-slate-200",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold",
  md: "h-10 gap-2 rounded-xl px-3.5 text-xs font-semibold",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
        buttonVariants[variant],
        buttonSizes[size],
        className
      )}
      {...props}
    />
  );
}

export function IconButton({
  className,
  label,
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  size?: ButtonSize;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent text-slate-500 transition hover:bg-slate-900/5 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-ink/30",
        size === "sm" ? "h-7 w-7" : "h-8 w-8",
        className
      )}
      {...props}
    />
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = "md",
}: {
  options: Array<{ value: T; label: ReactNode; title?: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <RadioGroup
      value={value}
      onChange={onChange}
      className={cx(
        "inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1",
        className
      )}
    >
      {options.map((option) => (
        <Radio
          key={option.value}
          value={option.value}
          title={option.title}
          className={cx(
            "cursor-pointer rounded-lg font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ink/30",
            size === "sm"
              ? "px-2 py-1 text-[10.5px]"
              : "px-3 py-1.5 text-[11px]",
            "text-slate-500 hover:text-slate-800",
            "data-checked:bg-white data-checked:text-slate-900 data-checked:shadow-sm"
          )}
        >
          {option.label}
        </Radio>
      ))}
    </RadioGroup>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
  className,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className={labelCls}>{label}</span>
        <span className="font-mono text-[10.5px] font-semibold text-ink">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-5 w-full cursor-pointer"
      />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  children,
  className,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <HUIField
      as="span"
      className={cx("inline-flex items-center gap-2", className)}
    >
      <Switch
        checked={checked}
        onChange={onChange}
        className="group relative inline-flex h-[18px] w-8 shrink-0 cursor-pointer items-center rounded-full bg-slate-300 transition outline-none data-checked:bg-ink focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:ring-offset-1"
      >
        <span className="h-3.5 w-3.5 translate-x-[2px] rounded-full bg-white shadow-sm transition group-data-checked:translate-x-[16px]" />
      </Switch>
      <HUILabel
        as="span"
        className="cursor-pointer select-none text-[11.5px] font-medium text-slate-700"
      >
        {children}
      </HUILabel>
    </HUIField>
  );
}

export function Hint({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cx(
        "rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500",
        className
      )}
    >
      {children}
    </p>
  );
}

export function Badge({
  children,
  tone = "slate",
  className,
}: {
  children: ReactNode;
  tone?: "slate" | "navy" | "green" | "gold" | "red";
  className?: string;
}) {
  const tones = {
    slate: "border-slate-200 bg-slate-50 text-slate-500",
    navy: "border-navy-200 bg-navy-50 text-navy-700",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700",
    gold: "border-amber-200 bg-amber-50 text-amber-700",
    red: "border-red-200 bg-red-50 text-red-700",
  } as const;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.1em]",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
