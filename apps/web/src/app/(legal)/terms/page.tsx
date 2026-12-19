import type { Metadata } from "next";
import { ContactLine, LegalCrossLink, LegalHeader, LegalSection } from "@/components/store/legal";

export const metadata: Metadata = {
  title: "Terms of Service — SmartMart",
  description: "The terms for using SmartMart and placing orders.",
};

export default function TermsPage() {
  return (
    <>
      <LegalHeader eyebrow="The fine print" title="Terms of" accent="Service" />

      <LegalSection title="Using SmartMart">
        <p>
          By creating an account or placing an order on SmartMart, you agree to these terms. If you don&apos;t agree,
          please don&apos;t use the site.
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <ul>
          <li>Give accurate details, including a delivery address we can reach.</li>
          <li>Keep your password private. You&apos;re responsible for orders placed from your account.</li>
          <li>We may suspend accounts that are used for fraud or abuse.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Orders and prices">
        <ul>
          <li>Prices are in Indian rupees (₹) and are confirmed at checkout.</li>
          <li>
            Delivery costs ₹40, and is free on orders of ₹1,000 or more.
          </li>
          <li>
            An order is accepted once it is confirmed. We may cancel an order if an item is out of stock or was listed
            at the wrong price, and we&apos;ll tell you if we do.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Cancellations and refunds">
        <p>
          You can cancel an order yourself from your order history while it is <strong>Pending</strong> or{" "}
          <strong>Confirmed</strong>. Once an order has shipped, it can no longer be cancelled from your account. If a
          cancelled order was already paid, it is marked for a refund to your original payment method.
        </p>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <p>
          Don&apos;t misuse the site. That includes trying to break into other accounts or our systems, interfering
          with how the site works, or scraping it in bulk.
        </p>
      </LegalSection>

      <LegalSection title="Liability">
        <p>
          We work to keep product information, stock levels and prices accurate and the site available, but the
          service is provided &ldquo;as is&rdquo;. To the extent the law allows, SmartMart isn&apos;t liable for
          indirect losses arising from your use of the site.
        </p>
      </LegalSection>

      <LegalSection title="Changes to these terms">
        <p>
          We may update these terms from time to time. The date at the top of this page shows the latest version, and
          continuing to use SmartMart means you accept the updated terms.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <ContactLine />
      </LegalSection>

      <LegalCrossLink href="/privacy" label="Privacy Policy" />
    </>
  );
}
