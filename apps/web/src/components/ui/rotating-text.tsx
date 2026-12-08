"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface RotatingTextProps {
  words: string[];
  /** Milliseconds each word stays on screen. */
  interval?: number;
  className?: string;
}

/** Cycles through `words` with a blur-and-rise entrance (React Bits "Rotating Text" style). */
export function RotatingText({ words, interval = 2400, className }: RotatingTextProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearInterval(id);
  }, [words.length, interval]);

  if (words.length === 0) return null;
  const word = words[index % words.length];

  return (
    <span className={cn("inline-block", className)} aria-live="polite">
      <span key={word} className="inline-block animate-forest-word-in">
        {word}
      </span>
    </span>
  );
}
