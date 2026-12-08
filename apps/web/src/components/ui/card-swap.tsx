"use client";

import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { cn } from "@/lib/utils";

interface CardSwapProps {
  children: React.ReactNode[];
  /** Milliseconds between swaps. */
  delay?: number;
  /** Horizontal / vertical offset between stacked cards, in px. */
  offsetX?: number;
  offsetY?: number;
  className?: string;
}

/**
 * A stack of cards where the front card periodically drops away and slides to the
 * back (React Bits "Card Swap" style). Pauses while hovered or focused.
 */
export function CardSwap({ children, delay = 3800, offsetX = 28, offsetY = 26, className }: CardSwapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const order = useRef<number[]>([]);
  const paused = useRef(false);
  const count = React.Children.count(children);

  useEffect(() => {
    const cards = cardRefs.current.slice(0, count).filter(Boolean) as HTMLDivElement[];
    if (cards.length === 0) return;
    order.current = cards.map((_, i) => i);

    // Tighter stack on small screens; shift so the visible stack stays centred
    const compact = window.innerWidth < 640;
    const ox = compact ? offsetX * 0.55 : offsetX;
    const oy = compact ? offsetY * 0.6 : offsetY;
    const shift = (Math.min(cards.length - 1, 3) * ox) / 2;

    const slot = (pos: number) => ({
      x: pos * ox - shift,
      y: -pos * oy,
      scale: 1 - pos * 0.06,
      opacity: pos > 3 ? 0 : 1,
      zIndex: cards.length - pos,
      pointerEvents: pos === 0 ? "auto" : "none",
    });

    cards.forEach((card, i) => {
      gsap.set(card, { ...slot(i), xPercent: -50, yPercent: -50, left: "50%", top: "50%" });
      card.setAttribute("aria-hidden", i === 0 ? "false" : "true");
    });

    if (cards.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let tl: gsap.core.Timeline | null = null;
    const swap = () => {
      if (paused.current || tl?.isActive()) return;
      const [front, ...rest] = order.current;
      const frontEl = cards[front];
      tl = gsap.timeline();
      tl.to(frontEl, { y: "+=320", opacity: 0, rotation: 6, duration: 0.7, ease: "power2.in" });
      rest.forEach((idx, pos) => {
        tl!.to(cards[idx], { ...slot(pos), duration: 0.7, ease: "power3.out" }, pos === 0 ? "-=0.35" : "<0.06");
      });
      tl.set(frontEl, { ...slot(rest.length), rotation: 0, y: -rest.length * oy - 40, opacity: 0 });
      tl.to(frontEl, { y: -rest.length * oy, opacity: rest.length > 3 ? 0 : 1, duration: 0.5, ease: "power2.out" });
      order.current = [...rest, front];
      order.current.forEach((idx, pos) => cards[idx].setAttribute("aria-hidden", pos === 0 ? "false" : "true"));
    };

    const id = setInterval(swap, delay);
    return () => {
      clearInterval(id);
      tl?.kill();
    };
  }, [count, delay, offsetX, offsetY]);

  return (
    <div
      ref={containerRef}
      className={cn("relative", className)}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
    >
      {React.Children.map(children, (child, i) => (
        <div
          key={i}
          ref={(el) => {
            cardRefs.current[i] = el;
          }}
          className="absolute will-change-transform"
        >
          {child}
        </div>
      ))}
    </div>
  );
}
