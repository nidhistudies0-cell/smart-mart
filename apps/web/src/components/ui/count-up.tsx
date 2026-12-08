"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

interface CountUpProps {
  to: number;
  duration?: number;
  className?: string;
}

/** Animates a number from its previous value up to `to` (React Bits "Count Up" style). */
export function CountUp({ to, duration = 1.6, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const current = useRef({ value: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current.value = to;
      el.textContent = String(to);
      return;
    }
    const tween = gsap.to(current.current, {
      value: to,
      duration,
      ease: "power3.out",
      onUpdate: () => {
        el.textContent = String(Math.round(current.current.value));
      },
    });
    return () => {
      tween.kill();
    };
  }, [to, duration]);

  return (
    <span ref={ref} className={className}>
      0
    </span>
  );
}
