"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  User, 
  Shield, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ArrowLeft,
  AlertCircle,
  UserCheck,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { fetchApi } from "@/lib/api";
import { InteractiveGrid } from "@/components/ui/interactive-grid";

type RoleType = "customer" | "admin";

const OAUTH_ERRORS: Record<string, string> = {
  account_not_linked: "This email already has an account. Sign in with your password instead.",
  access_denied: "Google sign-in was cancelled.",
  email_not_found: "Google didn't share an email address for this account.",
};

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");
  const initialRole = (searchParams.get("role") as RoleType) || "customer";

  const [activeRole, setActiveRole] = useState<RoleType>(initialRole);
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const oauthError = searchParams.get("error");
  const [errorMessage, setErrorMessage] = useState<string | null>(
    oauthError ? OAUTH_ERRORS[oauthError] ?? "Google sign-in failed. Please try again." : null,
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setLoading(true);

    try {
      if (isSignUp) {
        // Sign up with Email + Password
        const res = await authClient.signUp.email({
          email,
          password,
          name: name || email.split("@")[0],
          role: "customer",
        });

        if (res.error) {
          setErrorMessage(res.error.message || "Failed to create account. Please check your inputs.");
          setLoading(false);
          return;
        }

        // If creating customer account, automatically redirect
        setSuccessMessage("Account created successfully! Redirecting...");
        setTimeout(() => {
          router.push(nextParam || "/");
        }, 1000);
        return;
      }

      // Sign In with Email + Password
      const res = await authClient.signIn.email({
        email,
        password,
      });

      if (res.error) {
        setErrorMessage(res.error.message || "Invalid email or password.");
        setLoading(false);
        return;
      }

      // Check role privileges if trying to log in as admin
      if (activeRole === "admin") {
        try {
          const adminMe = await fetchApi<any>("/api/admin/me");
          if (!adminMe || !adminMe.adminId) {
            setErrorMessage("Access Denied: This account is not registered as an administrator.");
            setLoading(false);
            return;
          }
          router.push(nextParam || "/admin");
        } catch (err: any) {
          setErrorMessage(
            err.message?.includes("forbidden") || err.status === 403
              ? "Access Denied: This account does not have administrator privileges."
              : "Unable to verify administrator permissions. Please try again."
          );
          setLoading(false);
          return;
        }
      } else {
        router.push(nextParam || "/");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const targetPath = activeRole === "admin" 
        ? (nextParam || "/admin") 
        : (nextParam || "/");
      const callbackURL = typeof window !== "undefined"
        ? `${window.location.origin}${targetPath.startsWith("/") ? targetPath : `/${targetPath}`}`
        : targetPath;

      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL: `${window.location.origin}/login${activeRole === "admin" ? "?role=admin" : ""}`,
      });

      if (res?.data?.url) {
        window.location.href = res.data.url;
        return;
      }

      if (res?.error) {
        setErrorMessage(res.error.message || "Failed to initiate Google authentication.");
        setLoading(false);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected error occurred during Google Sign-In.");
      setLoading(false);
    }
  };

  const resetMessages = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const inputClass =
    "w-full pl-11 pr-4 py-3 bg-white border border-stone-200 rounded-2xl text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E4D38]/15 focus:border-[#1E4D38] transition-all";

  return (
    <div className="forest-theme relative flex min-h-screen flex-col overflow-hidden px-4 sm:px-8 selection:bg-[#D3E2D3] selection:text-[#1A4731]">
      {/* the landing hero's backdrop: breathing glow + interactive grid */}
      <div className="forest-aurora absolute left-1/2 top-1/2 h-[90%] w-[80%] -translate-x-1/2 -translate-y-1/2 animate-forest-breathe rounded-[50%] blur-[90px] pointer-events-none" />
      <InteractiveGrid
        cellSize={60}
        className="text-[var(--forest-primary-soft)] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_85%)]"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-[1536px] items-center justify-between py-6 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FAF7F2]/10 ring-1 ring-[#FAF7F2]/15">
            <BrandMark stroke="#FAF7F2" />
          </span>
          <span className="text-[22px] font-bold tracking-tight text-[#FAF7F2]">
            Smart<span className="text-[var(--forest-primary-soft)]">Mart</span>
          </span>
        </Link>
        <Link
          href="/"
          className="forest-glass-pill group inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to home
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-[460px] rounded-[2rem] bg-[#FAF7F2] p-7 sm:p-10 text-stone-900 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.65)] ring-1 ring-[#FAF7F2]/20">
          <div>
            <span className="text-xs font-bold tracking-widest uppercase text-stone-500">
              {isSignUp ? "New here" : activeRole === "admin" ? "Store team" : "Welcome back"}
            </span>
            <h1 className="mt-2 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.05] text-stone-900">
              {isSignUp ? (
                <>
                  Create your <span className="font-serif italic font-medium tracking-normal text-[#215E3F]">account</span>
                </>
              ) : (
                <>
                  Sign <span className="font-serif italic font-medium tracking-normal text-[#215E3F]">in</span>
                </>
              )}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-stone-500">
              {isSignUp
                ? "Start ordering fresh groceries in under a minute."
                : activeRole === "admin"
                  ? "Manage products, stock and orders."
                  : "Your cart and wishlist are waiting."}
            </p>

            {/* Customer / Admin */}
            {!isSignUp && (
              <div role="tablist" aria-label="Sign in as" className="mt-7 grid grid-cols-2 gap-1 rounded-full border border-stone-200/80 bg-[#F3EEE5] p-1">
                {(
                  [
                    ["customer", "Customer", User],
                    ["admin", "Admin", Shield],
                  ] as const
                ).map(([role, label, Icon]) => (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    aria-selected={activeRole === role}
                    onClick={() => {
                      setActiveRole(role);
                      setErrorMessage(null);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      activeRole === role ? "bg-[#1E4D38] text-white shadow-sm" : "text-stone-600 hover:bg-[#FAF7F2]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Messages */}
            {successMessage && (
              <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#E3EDE3] p-3.5 text-sm text-[#1E4D38]">
                <UserCheck className="h-4 w-4 shrink-0" />
                <span className="font-medium">{successMessage}</span>
              </div>
            )}
            {errorMessage && (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#F8EDE6] p-3.5 text-sm text-[#7A3A1E]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="font-medium leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Google first */}
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-full border border-stone-200 bg-white py-3 text-sm font-semibold text-stone-800 transition-colors hover:border-stone-300 hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="my-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-widest text-stone-400">
              <span className="h-px flex-1 bg-stone-200" />
              or with email
              <span className="h-px flex-1 bg-stone-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignUp && (
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-widest text-stone-500">Full name</span>
                  <span className="relative block">
                    <User className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className={inputClass}
                    />
                  </span>
                </label>
              )}

              <label className="block">
                <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-widest text-stone-500">Email</span>
                <span className="relative block">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-stone-500">Password</span>
                  {!isSignUp && (
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        alert("Please sign in with Google or contact admin support.");
                      }}
                      className="text-xs font-semibold text-[#1E4D38] hover:underline underline-offset-2"
                    >
                      Forgot?
                    </a>
                  )}
                </span>
                <span className="relative block">
                  <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSignUp ? "At least 8 characters" : "Your password"}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-stone-400 transition-colors hover:bg-[#F3EEE5] hover:text-stone-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="group mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#1E4D38] py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-12px_rgba(30,77,56,0.7)] transition-all hover:bg-[#163C2B] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <span>{isSignUp ? "Creating account…" : "Signing in…"}</span>
                ) : (
                  <>
                    <span>{isSignUp ? "Create account" : activeRole === "admin" ? "Sign in as admin" : "Sign in"}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-stone-500">
              {isSignUp ? "Already have an account? " : "New to SmartMart? "}
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  resetMessages();
                }}
                className="font-semibold text-[#1E4D38] hover:underline underline-offset-2 cursor-pointer"
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </button>
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-[var(--forest-muted)]">© {new Date().getFullYear()} SmartMart</footer>
    </div>
  );
}

/** the cart-with-leaf logo used across the site */
function BrandMark({ stroke }: { stroke: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M3 3H5.2L7.3 14.5C7.4 15.1 7.9 15.5 8.5 15.5H18.5C19.1 15.5 19.6 15.1 19.7 14.5L21 7.5H6"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="19.5" r="1.5" fill={stroke} />
      <circle cx="18" cy="19.5" r="1.5" fill={stroke} />
      <path d="M14 4.5C14 4.5 16 3 18 4C18.5 6 16.5 8 16.5 8" stroke="#5BA97A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.5 6L13.5 8" stroke="#F97316" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-stone-500 font-medium">
          Loading login...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
