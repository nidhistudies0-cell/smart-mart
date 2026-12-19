import Link from "next/link";

export const LEGAL_LAST_UPDATED = "19 December 2026";

export function LegalHeader({ eyebrow, title, accent }: { eyebrow: string; title: string; accent: string }) {
  return (
    <header className="mb-10 sm:mb-14 border-b border-stone-200 pb-8">
      <span className="text-xs sm:text-sm font-bold tracking-widest uppercase text-stone-500 block mb-3">
        {eyebrow}
      </span>
      <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight text-stone-900">
        {title}{" "}
        <span className="text-[#215E3F] font-serif italic font-medium tracking-normal">{accent}</span>
      </h1>
      <p className="mt-4 text-sm text-stone-500">Last updated: {LEGAL_LAST_UPDATED}</p>
    </header>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10 space-y-3 text-[15px] leading-relaxed text-stone-700 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_strong]:text-stone-900 [&_a]:text-[#1E4D38] [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2">
      <h2 className="font-serif text-2xl text-stone-900 mb-1">{title}</h2>
      {children}
    </section>
  );
}

export function ContactLine() {
  const email = process.env.SUPPORT_EMAIL;
  if (!email) {
    return <p>You can reach the SmartMart team through the support email shown on Google&apos;s sign-in screen for this site.</p>;
  }
  return (
    <p>
      Email us at <a href={`mailto:${email}`}>{email}</a>. We reply to every request about your data.
    </p>
  );
}

export function LegalCrossLink({ href, label }: { href: string; label: string }) {
  return (
    <p className="mt-14 pt-8 border-t border-stone-200 text-sm text-stone-500">
      See also our{" "}
      <Link href={href} className="text-[#1E4D38] font-semibold underline underline-offset-2">
        {label}
      </Link>
      .
    </p>
  );
}
