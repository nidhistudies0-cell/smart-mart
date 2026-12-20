"use client";

/**
 * Shared building blocks for the admin portal. They carry the storefront look
 * (cream page, forest greens, serif italic accents, uppercase eyebrows) at a
 * density that suits tables and forms.
 */

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle,
  ChevronDown,
  Clock,
  PackageCheck,
  RotateCcw,
  Search,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- headings */

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("block text-[11px] font-bold uppercase tracking-widest text-stone-500", className)}>
      {children}
    </span>
  );
}

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  /** last word(s) of the title, set in the serif italic */
  accent: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, accent, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <Eyebrow className="mb-1.5">{eyebrow}</Eyebrow>
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-stone-900 sm:text-4xl">
          {title}{" "}
          <span className="inline-block font-serif font-medium italic tracking-normal text-[#215E3F] animate-forest-word-in">
            {accent}
          </span>
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-stone-500">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------- cards */

export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("min-w-0 overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-soft", className)}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pb-4 pt-5">
      <div className="min-w-0">
        <h2 className="text-base font-bold tracking-tight text-stone-900">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-xs font-semibold text-[#1E4D38] underline-offset-4 hover:underline focus-visible:underline"
    >
      {children}
    </Link>
  );
}

const STAT_TONES = {
  forest: {
    card: "border-[#1E4D38] bg-[#1E4D38]",
    label: "text-white/70",
    value: "text-white",
    icon: "bg-white/10 text-[#8FD3A8]",
    trend: "text-[#8FD3A8]",
  },
  plain: {
    card: "border-stone-200/80 bg-white",
    label: "text-stone-500",
    value: "text-stone-900",
    icon: "bg-[#E7F2E4] text-[#1E4D38]",
    trend: "text-[#215E3F]",
  },
  peach: {
    card: "border-[#F3D6BE] bg-[#FBEBDD]",
    label: "text-[#8A431B]",
    value: "text-[#712B13]",
    icon: "bg-white/60 text-[#9A4E22]",
    trend: "text-[#712B13]",
  },
} as const;

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  tone?: keyof typeof STAT_TONES;
  trend?: string;
  trendLabel?: string;
  loading?: boolean;
}

export function StatCard({ label, value, icon, tone = "plain", trend, trendLabel, loading }: StatCardProps) {
  const t = STAT_TONES[tone];
  return (
    <div className={cn("min-w-0 rounded-3xl border p-4 shadow-soft sm:p-5", t.card)}>
      <div className="flex items-start justify-between gap-2">
        <span className={cn("text-[11px] font-bold uppercase tracking-widest", t.label)}>{label}</span>
        <span
          className={cn(
            "hidden h-9 w-9 shrink-0 place-items-center rounded-xl text-lg font-bold sm:grid [&_svg]:h-[18px] [&_svg]:w-[18px]",
            t.icon
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      {loading ? (
        <div className={cn("mt-2 h-7 w-24 animate-pulse rounded-lg bg-current opacity-10", t.value)} role="status" aria-label={`Loading ${label}`} />
      ) : (
        <p className={cn("mt-2 break-words text-xl font-extrabold leading-tight tracking-tight sm:text-2xl xl:text-3xl", t.value)}>
          {value}
        </p>
      )}
      {trend && (
        <p className={cn("mt-2.5 text-xs", t.label)}>
          <span className={cn("font-semibold", t.trend)}>{trend}</span> {trendLabel}
        </p>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- buttons */

const BUTTON_VARIANTS = {
  primary: "bg-[#1E4D38] text-white hover:bg-[#163C2B]",
  secondary: "border border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-[#FAF7F2]",
  soft: "bg-[#E7F2E4] text-[#1E4D38] hover:bg-[#D3E2D3]",
  danger: "border border-[#EBCBC2] bg-white text-[#9C2F1B] hover:bg-[#F9E9E4]",
} as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D38]";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof BUTTON_VARIANTS;
  size?: "sm" | "md";
}

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-5 py-2.5 text-sm",
        BUTTON_VARIANTS[variant],
        focusRing,
        className
      )}
      {...props}
    />
  );
}

/** Icon-only button. `label` is the accessible name and the tooltip. */
export function IconButton({
  label,
  danger,
  className,
  ...props
}: { label: string; danger?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors [&_svg]:h-4 [&_svg]:w-4",
        danger ? "text-[#9C2F1B] hover:bg-[#F9E9E4]" : "text-stone-500 hover:bg-[#E7F2E4] hover:text-[#1E4D38]",
        focusRing,
        className
      )}
      {...props}
    />
  );
}

/* ------------------------------------------------------------------- forms */

const control =
  "border border-stone-200 bg-[#FDFBF8] text-sm text-stone-900 placeholder:text-stone-400 transition-colors hover:border-stone-300 focus:border-[#215E3F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#215E3F]/20";

export const inputClass = cn(control, "w-full rounded-xl px-3.5 py-2");
/** small inputs that sit inside a table row or an order line */
export const inlineInputClass = cn(control, "rounded-lg px-2.5 py-1.5");
export const checkboxClass = "h-4 w-4 cursor-pointer rounded accent-[#1E4D38] align-middle";

export function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-stone-700">
        {label}
        {required && <span className="text-[#B5432A]"> *</span>}
      </span>
      {children}
    </label>
  );
}

/** Native select with the storefront chevron. `pill` is the compact filter version. */
export function Select({
  pill,
  className,
  wrapperClassName,
  ...props
}: { pill?: boolean; wrapperClassName?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative", pill ? "inline-block max-w-full" : "block", wrapperClassName)}>
      <select
        className={cn(
          "cursor-pointer appearance-none truncate",
          pill
            ? "max-w-full rounded-full border border-stone-200/70 bg-[#F3EEE5] py-2 pl-3.5 pr-8 text-xs font-semibold text-stone-800 transition-colors hover:border-stone-300 focus:border-[#215E3F] focus:outline-none focus:ring-2 focus:ring-[#215E3F]/20"
            : cn(inputClass, "pr-9"),
          className
        )}
        {...props}
      />
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500"
        aria-hidden="true"
      />
    </span>
  );
}

export function SearchInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
        aria-hidden="true"
      />
      <input
        type="text"
        aria-label={props.placeholder}
        className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-10 pr-4 text-sm text-stone-800 transition-colors placeholder:text-stone-400 focus:border-[#215E3F] focus:outline-none focus:ring-2 focus:ring-[#215E3F]/20"
        {...props}
      />
    </div>
  );
}

/** The add / edit panel that sits beside a list. */
export function FormCard({
  title,
  description,
  editing,
  children,
}: {
  title: string;
  description?: string;
  /** id of the record being edited; on small screens, picking one scrolls the stacked form into view */
  editing?: number | null;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (editing != null && window.matchMedia("(max-width: 1023px)").matches) {
      ref.current?.scrollIntoView({ block: "start" });
    }
  }, [editing]);

  return (
    <div ref={ref} className="scroll-mt-24">
    <Card>
      <div className="border-b border-stone-200/80 bg-[#F3EEE5]/60 px-5 py-4">
        <h2 className="font-serif text-xl text-stone-900">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ tables */

/** Scrolls sideways inside its card on narrow screens instead of squashing columns. */
export function Table({ minWidth = 640, children }: { minWidth?: number; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="border-b border-stone-200/80 bg-[#FAF7F2]">
      <tr>{children}</tr>
    </thead>
  );
}

export function TBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-stone-100">{children}</tbody>;
}

export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-stone-500 first:pl-5 last:pr-5",
        className
      )}
      {...props}
    />
  );
}

export function Tr({ selected, className, ...props }: { selected?: boolean } & React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn("transition-colors", selected ? "bg-[#EFF5ED]" : "hover:bg-[#FAF7F2]/80", className)}
      {...props}
    />
  );
}

export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-3 py-3 align-middle text-stone-600 first:pl-5 last:pr-5", className)} {...props} />;
}

/** On phones, keeps full-width row content inside the visible part of a sideways-scrolling table. */
export function TableInset({ children }: { children: React.ReactNode }) {
  return <div className="sticky left-0 w-[calc(100vw-2rem-2px)] sm:static sm:w-auto">{children}</div>;
}

/** One full-width row holding an empty or loading state. */
export function TableMessage({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <TableInset>{children}</TableInset>
      </td>
    </tr>
  );
}

export function Thumb({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      className="h-9 w-9 shrink-0 rounded-xl border border-stone-200/80 bg-[#F1ECE2] object-contain p-0.5"
    />
  );
}

/* ------------------------------------------------------------------ badges */

const BADGE_TONES = {
  success: "bg-[#E3EDE3] text-[#1E4D38]",
  solid: "bg-[#1E4D38] text-white",
  warning: "bg-[#FBEBDD] text-[#8A431B]",
  info: "bg-[#E0EAF0] text-[#2A5269]",
  danger: "bg-[#F8E1DB] text-[#9C2F1B]",
  neutral: "bg-stone-100 text-stone-700",
} as const;

export type BadgeTone = keyof typeof BADGE_TONES;

export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
}: {
  tone?: BadgeTone;
  icon?: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none",
        BADGE_TONES[tone]
      )}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}

const STATUS_STYLES: Record<string, { tone: BadgeTone; icon: LucideIcon }> = {
  Pending: { tone: "warning", icon: Clock },
  Processing: { tone: "warning", icon: Clock },
  Confirmed: { tone: "success", icon: CheckCircle },
  Shipped: { tone: "info", icon: Truck },
  "Out for Delivery": { tone: "info", icon: Truck },
  Delivered: { tone: "solid", icon: PackageCheck },
  Received: { tone: "solid", icon: PackageCheck },
  Cancelled: { tone: "danger", icon: XCircle },
};

/** Order and purchase-order status, coloured the same way on every page. */
export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status];
  return (
    <Badge tone={style?.tone} icon={style?.icon}>
      {status}
    </Badge>
  );
}

/** The status badge as a dropdown, for changing an order's status in place. */
export function StatusSelect({
  status,
  options,
  ...props
}: { status: string; options: string[] } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "value">) {
  const style = STATUS_STYLES[status];
  const Icon = style?.icon;
  return (
    <span
      className={cn(
        "relative inline-flex items-center rounded-full text-xs font-semibold focus-within:ring-2 focus-within:ring-[#215E3F]/40 focus-within:ring-offset-1",
        BADGE_TONES[style?.tone ?? "neutral"]
      )}
    >
      {Icon && <Icon className="pointer-events-none absolute left-2.5 h-3.5 w-3.5" aria-hidden="true" />}
      <select
        value={status}
        className={cn(
          "cursor-pointer appearance-none rounded-full bg-transparent py-1.5 pl-8 focus:outline-none disabled:cursor-not-allowed disabled:opacity-100 [&>option]:bg-white [&>option]:text-stone-900",
          props.disabled ? "pr-3" : "pr-7"
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {!props.disabled && (
        <ChevronDown className="pointer-events-none absolute right-2.5 h-3 w-3" aria-hidden="true" />
      )}
    </span>
  );
}

export function StockBadge({ low }: { low: boolean }) {
  return low ? (
    <Badge tone="danger" icon={AlertTriangle}>
      Low Stock
    </Badge>
  ) : (
    <Badge tone="success" icon={Check}>
      In Stock
    </Badge>
  );
}

/* ------------------------------------------------------------------ states */

/** Placeholder rows while a list loads. */
export function LoadingState({ label, rows = 5 }: { label: string; rows?: number }) {
  return (
    <div role="status" className="divide-y divide-stone-100">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 px-5 py-4" aria-hidden="true">
          <span className="h-9 w-9 shrink-0 rounded-xl bg-[#F1ECE2]" />
          <span className="flex-1 space-y-2">
            <span className="block h-3 w-2/5 rounded-full bg-stone-200/80" />
            <span className="block h-2.5 w-1/4 rounded-full bg-stone-100" />
          </span>
          <span className="h-6 w-20 rounded-full bg-[#F1ECE2]" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#E7F2E4] text-[#1E4D38]">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold text-stone-800">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-stone-500">{description}</p>}
    </div>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#F8E1DB] text-[#9C2F1B]">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="mt-3 text-sm font-semibold text-stone-800">{title}</p>
      {message && <p className="mt-1 max-w-sm text-xs text-stone-500">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          <RotateCcw className="h-3.5 w-3.5" /> Try again
        </Button>
      )}
    </div>
  );
}
