"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface AdminHeaderProps {
  admin?: { name: string; email: string; image?: string } | null;
}

const navLinks = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/orders", label: "Orders", exact: false },
  { href: "/admin/products", label: "Products", exact: false },
  { href: "/admin/management", label: "Admin Management", exact: false },
  { href: "/admin/reports", label: "Admin Reports", exact: false },
];

export function AdminHeader({ admin }: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.push("/admin/login");
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!dropdownOpen && !menuOpen) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setDropdownOpen(false);
      setMenuOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [dropdownOpen, menuOpen]);

  const isLinkActive = (item: (typeof navLinks)[0]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const initials = admin?.name
    ? admin.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "A";

  return (
    <header className="sticky top-0 z-40 border-b border-[#EDE6DC]/70 bg-[#FAF7F2]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between gap-4">
          {/* Brand, as in the storefront navbar */}
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#E5F2E2] transition-transform group-hover:scale-105">
              <BrandMark />
            </span>
            <span className="flex flex-col">
              <span className="text-xl font-bold leading-none tracking-tight text-[#1A4731]">SmartMart</span>
              <span className="mt-1 text-[10px] font-bold uppercase leading-none tracking-widest text-stone-500">Admin</span>
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav aria-label="Admin" className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => {
              const active = isLinkActive(item);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D38] ${
                    active
                      ? "bg-[#1E4D38] font-semibold text-white"
                      : "font-medium text-stone-700 hover:bg-[#F3EEE5] hover:text-stone-900"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            {/* Account dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(!dropdownOpen);
                  setMenuOpen(false);
                }}
                aria-expanded={dropdownOpen}
                aria-label="Account menu"
                className="flex items-center gap-2 rounded-full p-1 transition-colors hover:bg-[#F3EEE5] sm:pr-2.5"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[#D2E878] text-xs font-bold tracking-wider text-[#1B382B]">
                  {initials}
                </span>
                <span className="hidden max-w-[140px] truncate text-sm font-semibold text-stone-800 sm:inline">
                  {admin?.name || "Admin"}
                </span>
                <ChevronDown className="hidden h-4 w-4 text-stone-500 sm:block" aria-hidden="true" />
              </button>

              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40 h-screen" onClick={() => setDropdownOpen(false)} />
                  <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-stone-200/80 bg-[#FAF7F2] p-1.5 text-sm shadow-[0_18px_40px_-18px_rgba(60,45,25,0.35)]">
                    <div className="mb-1 border-b border-stone-200/80 px-3 pb-2.5 pt-1.5">
                      <p className="text-xs text-stone-500">Signed in as</p>
                      <p className="truncate font-semibold text-stone-900">{admin?.name || "Admin"}</p>
                      <p className="truncate text-xs text-stone-500">{admin?.email}</p>
                    </div>
                    <Link
                      href="/"
                      onClick={() => setDropdownOpen(false)}
                      className="block rounded-xl px-3 py-2 text-stone-700 hover:bg-[#F3EEE5]"
                    >
                      View Customer Store
                    </Link>
                    <Link
                      href="/admin/orders"
                      onClick={() => setDropdownOpen(false)}
                      className="block rounded-xl px-3 py-2 text-stone-700 hover:bg-[#F3EEE5]"
                    >
                      All Orders List
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[#9C2F1B] hover:bg-[#F8E1DB]/60"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(!menuOpen);
                setDropdownOpen(false);
              }}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
              className="rounded-full p-2 text-stone-700 transition-colors hover:bg-[#F3EEE5] lg:hidden"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Phone and tablet navigation */}
        {menuOpen && (
          <nav aria-label="Admin" className="mb-3 flex flex-col gap-1 rounded-3xl bg-[#173D2C] p-3 shadow-2xl lg:hidden">
            {navLinks.map((item) => {
              const active = isLinkActive(item);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                    active ? "bg-[#FAF7F2] text-[#173D2C]" : "text-[#D7E4DA] hover:bg-white/[0.07] hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}

/** the cart-with-leaf logo used across the site */
function BrandMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 3H5.2L7.3 14.5C7.4 15.1 7.9 15.5 8.5 15.5H18.5C19.1 15.5 19.6 15.1 19.7 14.5L21 7.5H6"
        stroke="#1E4D38"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="19.5" r="1.5" fill="#1E4D38" />
      <circle cx="18" cy="19.5" r="1.5" fill="#1E4D38" />
      <path d="M14 4.5C14 4.5 16 3 18 4C18.5 6 16.5 8 16.5 8" stroke="#2E7D32" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.5 6L13.5 8" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
