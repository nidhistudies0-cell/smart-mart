import type { Metadata } from "next";
import { ContactLine, LegalCrossLink, LegalHeader, LegalSection } from "@/components/store/legal";

export const metadata: Metadata = {
  title: "Privacy Policy — SmartMart",
  description: "What SmartMart collects, why, and how you can have it deleted.",
};

export default function PrivacyPage() {
  return (
    <>
      <LegalHeader eyebrow="Your data" title="Privacy" accent="Policy" />

      <LegalSection title="Who we are">
        <p>
          SmartMart is an online grocery store. This policy explains what information we collect when you use this
          website, how we use it, and the choices you have.
        </p>
      </LegalSection>

      <LegalSection title="What we collect">
        <ul>
          <li>
            <strong>Account details:</strong> your name and email address. If you sign up with an email and password,
            we store your password only in hashed form, never as plain text.
          </li>
          <li>
            <strong>Google sign-in:</strong> if you continue with Google, we receive your name, email address and
            profile photo from Google. We don&apos;t get your Google password or any other Google data.
          </li>
          <li>
            <strong>Profile details you add:</strong> phone number and delivery address.
          </li>
          <li>
            <strong>Orders:</strong> what you bought, prices, your shipping address, the payment method you chose and
            the order&apos;s status. We never collect or store card numbers, UPI IDs or bank details.
          </li>
          <li>
            <strong>Cart and wishlist:</strong> your cart is saved to your account. Your wishlist is saved only in
            your browser.
          </li>
          <li>
            <strong>Sign-in sessions:</strong> a cookie that keeps you signed in, and the IP address and browser type
            of each session, which we use to keep accounts secure.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="How we use it">
        <p>We use your information only to run the store:</p>
        <ul>
          <li>to create your account and sign you in</li>
          <li>to process, deliver and show you your orders</li>
          <li>to save your cart and profile between visits</li>
          <li>to protect accounts from misuse</li>
        </ul>
        <p>
          We don&apos;t sell your information, show you ads, or use analytics or tracking tools.
        </p>
      </LegalSection>

      <LegalSection title="Google user data">
        <p>
          SmartMart requests only the basic Google scopes needed for sign-in (openid, email and profile). We use that
          data only to create your account and sign you in. We don&apos;t share it with anyone, use it for
          advertising, or let people read it, except where the law requires us to.
        </p>
      </LegalSection>

      <LegalSection title="Who else handles your data">
        <p>We use a few service providers to run the site. They process data only on our behalf:</p>
        <ul>
          <li><strong>Vercel</strong> hosts the website and its servers.</li>
          <li><strong>Neon</strong> hosts our database.</li>
          <li><strong>Google</strong> handles sign-in if you choose &ldquo;Continue with Google&rdquo;.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          We use only the cookies needed to keep you signed in. We don&apos;t use advertising or tracking cookies.
        </p>
      </LegalSection>

      <LegalSection title="Keeping and deleting your data">
        <p>
          We keep your information while your account is open. You can ask us to see, correct or delete your
          account and personal data at any time using the contact details below. Once we delete your account, it
          can&apos;t be recovered.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          The site is served only over HTTPS, and passwords are stored hashed. No system is perfectly secure, but we
          take reasonable steps to protect your information.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>SmartMart is not intended for children under 13, and we don&apos;t knowingly collect their data.</p>
      </LegalSection>

      <LegalSection title="Changes to this policy">
        <p>
          If we change this policy, we&apos;ll update the date at the top of this page. Significant changes will be
          announced on the site.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <ContactLine />
      </LegalSection>

      <LegalCrossLink href="/terms" label="Terms of Service" />
    </>
  );
}
