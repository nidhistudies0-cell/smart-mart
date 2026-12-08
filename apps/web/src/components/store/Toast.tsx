"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, Check, Info, X } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { Notice, NoticeProduct } from "@/lib/notice";

const price = (n: number) => formatINR(n).replace(/\.00$/, "");

const TONE = {
  success: { Icon: Check, badge: "bg-[#E3EDE3] text-[#1E4D38]", bar: "bg-[#1E4D38]/40" },
  info: { Icon: Info, badge: "bg-[#E3EDE3] text-[#1E4D38]", bar: "bg-[#1E4D38]/40" },
  warn: { Icon: AlertCircle, badge: "bg-[#F6E3D8] text-[#B4532A]", bar: "bg-[#B4532A]/40" },
} as const;

/**
 * The stack of popups in the top-right corner, under the navbar cart icon.
 * Each closes on its own after its duration (the thin line at the bottom),
 * paused while hovered.
 */
export function NoticeStack({ notices, onDismiss }: { notices: Notice[]; onDismiss: (id: number) => void }) {
  return (
    <section
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 top-24 z-[60] flex w-[min(340px,calc(100vw-2rem))] flex-col gap-2 sm:right-6"
    >
      {notices.map((n) => (
        <NoticeCard key={n.id} notice={n} onDismiss={() => onDismiss(n.id)} />
      ))}
    </section>
  );
}

/** what the second line says: the message, else the product(s) and price */
function subline(notice: Notice, products: NoticeProduct[]) {
  if (products.length === 1 && notice.message) return `${products[0].name} · ${notice.message}`;
  if (notice.message) return notice.message;
  if (products.length === 1) {
    const p = products[0];
    return `${p.name} · ${price(p.price * p.quantity)}`;
  }
  if (products.length > 1 && notice.total !== undefined) return `Total ${price(notice.total)}`;
  return undefined;
}

const LINK = "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-[#1E4D38] transition-colors hover:bg-[#E3EDE3]";

function NoticeCard({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const { Icon, badge, bar } = TONE[notice.tone];
  const products = notice.products ?? [];
  const close = () => setLeaving(true);
  const sub = subline(notice, products);

  return (
    <div
      role={notice.tone === "warn" ? "alert" : "status"}
      className={`notice-card pointer-events-auto relative overflow-hidden rounded-2xl border border-stone-200/80 bg-[#FAF7F2] p-3 pr-2 text-stone-900 shadow-[0_12px_32px_-12px_rgba(60,45,25,0.25)] ${
        leaving ? "notice-leave" : "notice-enter"
      }`}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && leaving) onDismiss();
      }}
    >
      <div className="flex items-center gap-3">
        {/* the product itself when there is one, else a small tone icon */}
        {products.length === 1 ? (
          <Thumb src={products[0].imageUrl} alt={products[0].name} className="h-11 w-11" />
        ) : products.length > 1 ? (
          <div className="flex shrink-0">
            {products.slice(0, 3).map((p, i) => (
              <Thumb
                key={p.id}
                src={p.imageUrl}
                alt={p.name}
                className={`h-10 w-10 ring-2 ring-[#FAF7F2] ${i ? "-ml-4" : ""}`}
              />
            ))}
          </div>
        ) : (
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${badge}`}>
            <Icon className="h-4 w-4" strokeWidth={2.4} />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-snug">{notice.title}</p>
          {sub && <p className="mt-0.5 truncate text-xs text-stone-500">{sub}</p>}
        </div>

        {notice.undo && (
          <button
            onClick={() => {
              notice.undo?.();
              close();
            }}
            className={`${LINK} cursor-pointer`}
          >
            Undo
          </button>
        )}
        {notice.actions?.map((a) =>
          a.href ? (
            <Link key={a.label} href={a.href} onClick={close} className={LINK}>
              {a.label}
            </Link>
          ) : (
            <button
              key={a.label}
              onClick={() => {
                a.onClick?.();
                close();
              }}
              className={`${LINK} cursor-pointer`}
            >
              {a.label}
            </button>
          ),
        )}
        <button
          onClick={close}
          aria-label="Close notification"
          className="shrink-0 rounded-full p-1 text-stone-400 transition-colors hover:bg-stone-200/60 hover:text-stone-700 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* time left: shrinks to nothing, then the notice closes (paused on hover) */}
      <span
        aria-hidden="true"
        className={`notice-timer absolute bottom-0 left-0 h-[2px] w-full origin-left ${bar}`}
        style={{ animationDuration: `${notice.duration ?? 4500}ms` }}
        onAnimationEnd={(e) => {
          e.stopPropagation();
          close();
        }}
      />
    </div>
  );
}

function Thumb({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={`relative shrink-0 overflow-hidden rounded-xl bg-[#F1ECE2] ${className}`}>
      {src && !broken ? (
        <Image src={src} alt={alt} fill sizes="44px" className="object-cover" onError={() => setBroken(true)} />
      ) : null}
    </span>
  );
}
