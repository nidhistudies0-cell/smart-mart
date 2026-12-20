"use client";

import React from "react";

/** Brand-led categorical colours, checked for colour-blind separation in this order on white. */
export const CATEGORY_COLORS = ["#2B7A52", "#E08A4F", "#2F7FB5", "#D0A02A", "#9B57A0", "#1FA08F", "#C14B45"];

/** Order statuses keep one colour each, whatever order they arrive in. */
export const STATUS_COLORS: Record<string, string> = {
  Delivered: "#2B7A52",
  Shipped: "#2F7FB5",
  Confirmed: "#1FA08F",
  Pending: "#E08A4F",
  Cancelled: "#C14B45",
};

const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

interface DayTotal {
  dateStr: string;
  label: string;
  amount: number;
}

/** Revenue for each of the last 7 days, with zeroes for days without sales. */
function lastSevenDays(salesTrend: any[]): DayTotal[] {
  const salesByDate: Record<string, number> = {};
  salesTrend.forEach((st: any) => {
    salesByDate[st.date] = Number(st.revenue || 0);
  });

  const days: DayTotal[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const key = `${yyyy}-${mm}-${dd}`;
    days.push({
      dateStr: key,
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      amount: salesByDate[key] || 0,
    });
  }
  return days;
}

/** Rounds the axis top up so its four steps are clean numbers. */
function axisTop(max: number): number {
  const step = max / 4;
  const pow = 10 ** Math.floor(Math.log10(step));
  const nice = [1, 2, 2.5, 5, 10].find((m) => m * pow >= step) ?? 10;
  return nice * pow * 4;
}

const compact = (n: number) =>
  n >= 10000 ? new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(n) : n.toLocaleString("en-IN");

/** Daily revenue line. Labels are HTML, so they stay readable when the plot narrows on phones. */
export function SalesTrendChart({ salesTrend }: { salesTrend: any[] }) {
  const days = lastSevenDays(salesTrend);
  const top = axisTop(Math.max(...days.map((d) => d.amount), 500));
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  // plot space is 0-100 on both axes; each day sits in the middle of its column
  const points = days.map((d, i) => ({ ...d, x: ((i + 0.5) / days.length) * 100, y: 100 - (d.amount / top) * 100 }));
  const line = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x},${pt.y}`;
    const mid = (arr[i - 1].x + pt.x) / 2;
    return `${acc} C ${mid},${arr[i - 1].y} ${mid},${pt.y} ${pt.x},${pt.y}`;
  }, "");
  const area = `${line} L ${points[points.length - 1].x},100 L ${points[0].x},100 Z`;

  return (
    <div className="flex min-h-60 flex-1 gap-3 px-5 pb-5 pt-3 text-[11px] tabular-nums text-stone-500">
      <div className="relative mb-6 w-9 shrink-0" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - t * 100}%` }}>
            {compact(top * t)}
          </span>
        ))}
      </div>

      <div className="relative mb-6 min-w-0 flex-1">
        {ticks.map((t) => (
          <span
            key={t}
            className={`absolute inset-x-0 h-px ${t === 0 ? "bg-stone-300" : "bg-[#EFE9DE]"}`}
            style={{ top: `${100 - t * 100}%` }}
          />
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d={area} fill="#2B7A52" fillOpacity="0.1" />
          <path
            d={line}
            fill="none"
            stroke="#2B7A52"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <ul className="absolute inset-0 flex">
          {points.map((pt, i) => (
            <li
              key={pt.dateStr}
              tabIndex={0}
              aria-label={`${pt.label}: ${rupees(pt.amount)}`}
              className="group relative flex-1 outline-none"
            >
              <span className="absolute inset-y-0 left-1/2 w-px bg-stone-300 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
              <span
                className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2B7A52] ring-2 ring-white transition-transform group-hover:scale-125 group-focus-visible:scale-125"
                style={{ top: `${pt.y}%` }}
              />
              <span
                className={`pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-xl bg-[#173D2C] px-3 py-2 text-[#A9C2B1] opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 ${
                  i === 0 ? "left-0" : i === points.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2"
                }`}
              >
                <span className="block text-sm font-bold text-[#FAF7F2]">{rupees(pt.amount)}</span>
                {pt.label}
              </span>
              {/* every other date on phones, so labels never collide */}
              <span
                className={`absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap ${i % 2 ? "hidden sm:block" : ""}`}
              >
                {pt.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export interface DonutItem {
  name: string;
  /** share of the whole, 0-100 */
  pct: number;
  color: string;
  /** formatted value shown in the legend */
  value: string;
}

/** Donut with its total in the middle and a legend that carries every value. */
export function DonutChart({
  items,
  total,
  totalLabel,
  emptyText,
}: {
  items: DonutItem[];
  total: string;
  totalLabel: string;
  emptyText: string;
}) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const gap = items.filter((i) => i.pct > 0).length > 1 ? 2 : 0;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-6 px-5 pb-5 sm:flex-row">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full" aria-hidden="true">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#F1ECE2" strokeWidth="18" />
          {items.map((item) => {
            const length = (item.pct / 100) * circumference;
            const start = offset;
            offset += length;
            if (length <= 0) return null;
            return (
              <circle
                key={item.name}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="18"
                strokeDasharray={`${Math.max(length - gap, 1)} ${circumference}`}
                strokeDashoffset={-start}
                transform="rotate(-90 80 80)"
              >
                <title>{`${item.name}: ${item.value} (${item.pct}%)`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-7 text-center">
          <span className={`max-w-full font-extrabold tracking-tight text-stone-900 ${total.length > 9 ? "text-xs" : "text-lg"}`}>
            {total}
          </span>
          <span className="text-[11px] text-stone-500">{totalLabel}</span>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-stone-500">{emptyText}</p>
      ) : (
        <ul className="w-full min-w-0 flex-1 space-y-2.5 text-xs">
          {items.map((item) => (
            <li key={item.name} className="flex items-center justify-between gap-3">
              <span className="flex min-w-0 items-center gap-2 font-medium text-stone-600">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="whitespace-nowrap font-bold tabular-nums text-stone-900">
                {item.value} <span className="font-normal text-stone-500">({item.pct}%)</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
