"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUp, Check, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { InteractiveGrid } from "@/components/ui/interactive-grid";

// Register ScrollTrigger safely for React
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

// -------------------------------------------------------------------------
// 1. FOOTER-ONLY STYLES (shared forest theme lives in globals.css)
// -------------------------------------------------------------------------
const STYLES = `
.footer-giant-bg-text { font-size: 17vw; }
`;

// -------------------------------------------------------------------------
// 2. MAGNETIC BUTTON PRIMITIVE
// -------------------------------------------------------------------------
export type MagneticButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    as?: React.ElementType;
  };

const MagneticButton = React.forwardRef<HTMLElement, MagneticButtonProps>(
  ({ className, children, as: Component = "button", ...props }, forwardedRef) => {
    const localRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
      const element = localRef.current;
      if (!element) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const handleMouseMove = (e: MouseEvent) => {
        const rect = element.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        gsap.to(element, {
          x: x * 0.4,
          y: y * 0.4,
          rotationX: -y * 0.15,
          rotationY: x * 0.15,
          scale: 1.05,
          ease: "power2.out",
          duration: 0.4,
        });
      };

      const handleMouseLeave = () => {
        gsap.to(element, {
          x: 0,
          y: 0,
          rotationX: 0,
          rotationY: 0,
          scale: 1,
          ease: "elastic.out(1, 0.3)",
          duration: 1.2,
        });
      };

      element.addEventListener("mousemove", handleMouseMove);
      element.addEventListener("mouseleave", handleMouseLeave);
      return () => {
        element.removeEventListener("mousemove", handleMouseMove);
        element.removeEventListener("mouseleave", handleMouseLeave);
        gsap.killTweensOf(element);
      };
    }, []);

    return (
      <Component
        ref={(node: HTMLElement | null) => {
          localRef.current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={cn("cursor-pointer", className)}
        {...props}
      >
        {children}
      </Component>
    );
  }
);
MagneticButton.displayName = "MagneticButton";

// -------------------------------------------------------------------------
// 3. MAIN COMPONENT
// -------------------------------------------------------------------------
export function CinematicFooter() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const giantTextRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);

  // Stay updated: same demo behaviour as the store footer (nothing is stored yet)
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  useEffect(() => {
    if (!subscribed) return;
    const t = window.setTimeout(() => setSubscribed(false), 4000);
    return () => window.clearTimeout(t);
  }, [subscribed]);
  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError("Enter a valid email address");
      return;
    }
    setEmailError("");
    setEmail("");
    setSubscribed(true);
  };

  useEffect(() => {
    if (!wrapperRef.current) return;

    const ctx = gsap.context(() => {
      // Background parallax
      gsap.fromTo(
        giantTextRef.current,
        { y: "10vh", scale: 0.8, opacity: 0 },
        {
          y: "0vh",
          scale: 1,
          opacity: 1,
          ease: "power1.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 80%",
            end: "bottom bottom",
            scrub: 1,
          },
        }
      );

      // Staggered content reveal
      gsap.fromTo(
        [headingRef.current, linksRef.current],
        { y: 50, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 40%",
            end: "bottom bottom",
            scrub: 1,
          },
        }
      );
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />

      {/* Curtain-reveal wrapper: clip-path limits the fixed footer to this box */}
      <div
        ref={wrapperRef}
        className="relative h-screen w-full"
        style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
      >
        <footer className="forest-theme fixed bottom-0 left-0 flex h-screen w-full flex-col justify-between overflow-hidden">
          {/* Ambient light & grid */}
          <div className="forest-aurora absolute left-1/2 top-1/2 h-[60vh] w-[80vw] -translate-x-1/2 -translate-y-1/2 animate-forest-breathe rounded-[50%] blur-[80px] pointer-events-none z-0" />
          <InteractiveGrid
            cellSize={60}
            className="text-[var(--forest-primary-soft)] [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]"
          />

          {/* Giant background wordmark */}
          <div
            ref={giantTextRef}
            aria-hidden="true"
            className="footer-giant-bg-text forest-giant-text absolute -bottom-[3vh] left-1/2 -translate-x-1/2 whitespace-nowrap z-0 pointer-events-none select-none"
          >
            SMARTMART
          </div>

          {/* Main content */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 mt-24 w-full max-w-5xl mx-auto">
            <h2
              ref={headingRef}
              className="font-serif text-5xl md:text-8xl font-normal forest-text-glow tracking-tight mb-12 text-center leading-[1.05]"
            >
              Ready to <span className="italic">stock up?</span>
            </h2>

            <div ref={linksRef} className="flex flex-col items-center gap-6 w-full">
              {/* Primary actions */}
              <div className="flex flex-wrap justify-center gap-4 w-full">
                <MagneticButton
                  as={Link}
                  href="/products"
                  className="forest-pill-solid px-10 py-5 rounded-full font-bold text-sm md:text-base flex items-center gap-3 group"
                >
                  Start shopping
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </MagneticButton>

                <MagneticButton
                  as={Link}
                  href="/#categories"
                  className="forest-glass-pill px-10 py-5 rounded-full text-[var(--forest-fg)] font-bold text-sm md:text-base flex items-center gap-3 group"
                >
                  <LayoutGrid className="w-5 h-5 text-[var(--forest-muted)] group-hover:text-[var(--forest-fg)] transition-colors" />
                  Browse categories
                </MagneticButton>
              </div>

              {/* Stay updated */}
              <form
                onSubmit={handleSubscribe}
                noValidate
                className="w-full max-w-md flex flex-col items-center gap-2 mt-2"
              >
                <label
                  htmlFor="footer-email"
                  className="text-[10px] md:text-xs font-semibold tracking-widest uppercase text-[var(--forest-muted)]"
                >
                  Stay updated on fresh arrivals and deals
                </label>
                <div className="forest-glass-pill w-full flex items-center gap-2 rounded-full p-1.5 pl-5 focus-within:ring-2 focus-within:ring-[var(--forest-primary-soft)]/40 transition-shadow">
                  <input
                    id="footer-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError("");
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    aria-invalid={emailError ? true : undefined}
                    aria-describedby="footer-email-status"
                    className="flex-1 min-w-0 bg-transparent text-sm text-[var(--forest-fg)] placeholder:text-[var(--forest-muted)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe"
                    className="forest-pill-solid w-10 h-10 shrink-0 rounded-full flex items-center justify-center group cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
                <p id="footer-email-status" role="status" className="min-h-[1rem] text-xs font-medium">
                  {emailError ? (
                    <span className="text-[#F6C9A8]">{emailError}</span>
                  ) : subscribed ? (
                    <span className="inline-flex items-center gap-1.5 text-[var(--forest-fg)]">
                      <Check className="w-3.5 h-3.5" /> You&apos;re on the list
                    </span>
                  ) : null}
                </p>
              </form>

              {/* Account links */}
              <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs md:text-sm font-semibold text-[var(--forest-muted)]">
                <Link href="/orders" className="hover:text-[var(--forest-fg)] transition-colors">My Orders</Link>
                <Link href="/wishlist" className="hover:text-[var(--forest-fg)] transition-colors">Wishlist</Link>
                <Link href="/cart" className="hover:text-[var(--forest-fg)] transition-colors">Cart</Link>
                <Link href="/profile" className="hover:text-[var(--forest-fg)] transition-colors">Profile</Link>
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="relative z-20 w-full pb-8 px-6 md:px-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 md:grid md:grid-cols-[1fr_auto_1fr]">
            <div className="text-[var(--forest-muted)] text-[10px] md:text-xs font-semibold tracking-widest uppercase">
              © {new Date().getFullYear()} SmartMart. All rights reserved.
            </div>

            {/* Quick links */}
            <nav
              aria-label="Quick links"
              className="order-first w-full md:order-none md:w-auto flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-xs font-semibold text-[var(--forest-muted)]"
            >
              <Link href="/" className="hover:text-[var(--forest-fg)] transition-colors">Home</Link>
              <Link href="/products" className="hover:text-[var(--forest-fg)] transition-colors">All products</Link>
              <Link href="/#categories" className="hover:text-[var(--forest-fg)] transition-colors">Categories</Link>
              <Link href="/#products" className="hover:text-[var(--forest-fg)] transition-colors">Popular picks</Link>
              <Link href="/privacy" className="hover:text-[var(--forest-fg)] transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-[var(--forest-fg)] transition-colors">Terms</Link>
            </nav>

            <MagneticButton
              as="button"
              type="button"
              onClick={scrollToTop}
              aria-label="Back to top"
              className="w-12 h-12 rounded-full forest-glass-pill flex items-center justify-center text-[var(--forest-muted)] hover:text-[var(--forest-fg)] group shrink-0 md:justify-self-end"
            >
              <ArrowUp className="w-5 h-5 transition-transform duration-300 group-hover:-translate-y-1.5" />
            </MagneticButton>
          </div>
        </footer>
      </div>
    </>
  );
}
