"use client";

import React from "react";
import { RefreshCw, WifiOff } from "lucide-react";

interface CatalogErrorProps {
  onRetry: () => void;
  retrying?: boolean;
}

/** Takes the place of the home page's product sections when the catalog can't be loaded. */
export function CatalogError({ onRetry, retrying = false }: CatalogErrorProps) {
  return (
    <section
      id="products"
      aria-label="Products unavailable"
      className="pt-12 pb-12 sm:pt-16 sm:pb-16 lg:pt-28 px-4 sm:px-6 lg:px-8 scroll-mt-20"
    >
      {/* Keeps the "Categories" links working while that section is hidden */}
      <span id="categories" className="block scroll-mt-20" aria-hidden="true" />
      <div className="max-w-xl mx-auto rounded-3xl border border-stone-200/80 bg-white p-8 sm:p-10 text-center">
        <div role="alert">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#FBEBDD] text-[#9A4E22]">
            <WifiOff className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Couldn&apos;t load{" "}
            <span className="font-serif italic font-medium tracking-normal text-[#215E3F]">products</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-stone-600">
            We can&apos;t reach the store right now. Please try again in a moment.
          </p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#1E4D38] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#163C2B] disabled:cursor-wait disabled:opacity-70 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`} aria-hidden="true" />
          {retrying ? "Trying again…" : "Try again"}
        </button>
      </div>
    </section>
  );
}
