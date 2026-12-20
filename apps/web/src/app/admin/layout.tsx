"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { fetchApi } from "@/lib/api";
import { useEffect, useState } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ShieldAlert, ArrowLeft, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<{ name: string; email: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const { data: session } = authClient.useSession();

  useEffect(() => {
    // If on the login page, don't check /api/admin/me
    if (pathname === "/admin/login") {
      setLoading(false);
      return;
    }

    fetchApi<any>("/api/admin/me")
      .then((data) => {
        setAdmin(data);
        setAccessDenied(false);
        setLoading(false);
      })
      .catch((err: any) => {
        setLoading(false);
        // If logged in as customer or forbidden (status 403)
        if (err.status === 403 || (session && session.user.role !== "admin")) {
          setAccessDenied(true);
        } else {
          // Not logged in at all -> redirect to login with admin role selected
          router.push(`/admin/login?next=${encodeURIComponent(pathname)}&role=admin`);
        }
      });
  }, [router, pathname, session]);

  // If on the login page, render plain without admin header
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  // Access Denied Screen for non-admin users
  if (accessDenied) {
    return (
      <div className="forest-theme relative flex min-h-screen items-center justify-center overflow-hidden p-4">
        <div className="forest-aurora pointer-events-none absolute left-1/2 top-1/2 h-[90%] w-[80%] -translate-x-1/2 -translate-y-1/2 animate-forest-breathe rounded-[50%] blur-[90px]" />
        <div className="relative w-full max-w-[460px] rounded-[2rem] bg-[#FAF7F2] p-7 text-stone-900 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.65)] sm:p-10">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#FBEBDD] text-[#9A4E22]">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <span className="mt-6 block text-xs font-bold uppercase tracking-widest text-stone-500">Store team only</span>
          <h1 className="mt-2 text-4xl font-extrabold leading-[1.05] tracking-tight">
            Access <span className="font-serif font-medium italic tracking-normal text-[#215E3F]">restricted</span>
          </h1>
          <p className="mt-3 break-words text-sm leading-relaxed text-stone-500">
            You are currently logged in as{" "}
            <span className="font-semibold text-stone-900">{session?.user.email || "a standard customer"}</span>. Only
            authorized store administrators can access this section.
          </p>

          <div className="mt-7 space-y-2.5">
            <Link
              href="/"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1E4D38] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#163C2B]"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to Customer Store
            </Link>

            <button
              onClick={async () => {
                await authClient.signOut();
                router.push("/admin/login?role=admin");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-stone-200 bg-white py-3 text-sm font-semibold text-stone-800 transition-colors hover:border-stone-300 hover:bg-[#FAF7F2]"
            >
              <LogOut className="h-4 w-4" />
              Switch Account / Sign In as Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-stone-500">
        <div role="status" className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1E4D38] border-t-transparent" />
          <span className="text-sm font-medium">Loading SmartMart Admin...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] font-sans text-stone-900 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      <AdminHeader admin={admin} />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
    </div>
  );
}
