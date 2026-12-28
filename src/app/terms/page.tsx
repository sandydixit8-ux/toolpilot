import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The rules for using ToolPilot: what you may upload, who owns the output, what the tools do and do not guarantee, and how disputes are handled.",
  alternates: { canonical: `${SITE_URL}/terms` },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 prose dark:prose-invert">
      <h1>Terms of Service</h1>
      <p>
        <em>
          Last updated: <time dateTime={LEGAL.updatedIso}>{LEGAL.updatedLabel}</time>
        </em>
      </p>

      <h2>1. Who we are</h2>
      <p>
        ToolPilot is operated by <strong>{LEGAL.operatorName}</strong>
        {LEGAL.operatorAddress ? `, ${LEGAL.operatorAddress}` : ""}, India
        {LEGAL.gstin ? ` (GSTIN: ${LEGAL.gstin})` : ""}. In these terms &quot;we&quot;, &quot;us&quot;
        and &quot;ToolPilot&quot; mean that operator; &quot;you&quot; means the person using the site.
      </p>

      <h2>2. Accepting these terms</h2>
      <p>
        By using ToolPilot you agree to these terms and to our <a href="/privacy">Privacy Policy</a>,{" "}
        <a href="/cookies">Cookie Policy</a> and <a href="/disclaimer">Disclaimer</a>. If you do not
        agree, please do not use the site.
      </p>

      <h2>3. Who may use it</h2>
      <p>
        You must be at least <strong>18</strong> years old, and legally able to enter into a contract.
        If you use ToolPilot on behalf of a company, you confirm you are authorised to bind it.
      </p>

      <h2>4. The service</h2>
      <p>
        ToolPilot provides free browser-based and server-based utilities, plus written guides. It is
        free of charge, needs no account, and is provided <strong>as it is</strong>. We may add, change,
        suspend or retire any tool at any time. We aim to keep every tool working, but we do not
        guarantee uninterrupted availability, and we may impose rate limits to stop abuse.
      </p>

      <h2>5. Your content and what you create</h2>
      <ul>
        <li>
          <strong>You keep ownership of everything you put in.</strong> We claim no ownership of files
          you upload or text you paste.
        </li>
        <li>
          <strong>You own the output.</strong> Resumes, invoices, quotations, humanised text, converted
          files and every other result generated from your input belong to you, and we assign to you any
          rights we might otherwise have in that output. You do not need to credit ToolPilot.
        </li>
        <li>
          <strong>You are responsible for what you upload.</strong> Do not upload material you do not
          have the right to process — someone else&apos;s confidential documents, identity papers,
          medical records, or content that infringes copyright.
        </li>
        <li>
          <strong>We do not keep it.</strong> Server-processed files are deleted after conversion.
          Browser-processed files never leave your device.
        </li>
      </ul>

      <h2>6. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>use ToolPilot for anything unlawful, or to process illegal content;</li>
        <li>upload malware, or attempt to break, overload or probe our infrastructure;</li>
        <li>
          scrape or bulk-download the site, or call our server-side tools automatically at scale,
          without written permission;
        </li>
        <li>resell, white-label or rebrand the tools as your own product without written permission;</li>
        <li>
          remove or obscure our branding, or misrepresent our results as an official government or
          institutional calculation;
        </li>
        <li>
          use the AI tools to generate content that is defamatory, harassing, or intended to deceive
          (including academic fraud and fake testimonials).
        </li>
      </ul>
      <p>We may suspend access, block an IP address, or remove content that breaches these rules.</p>

      <h2>7. Estimates, not advice</h2>
      <p>
        Calculators and AI tools produce estimates. They are not financial, tax, legal, medical or
        career advice, and using ToolPilot creates no professional relationship. Read the{" "}
        <a href="/disclaimer">Disclaimer</a> before relying on any result for a real decision.
      </p>

      <h2>8. Advertising and affiliate links</h2>
      <p>
        ToolPilot is funded by advertising and by affiliate links to products we use. Affiliate links
        are labelled and never change a tool&apos;s behaviour or a guide&apos;s recommendation. See
        section 5 of our Privacy Policy for how advertising cookies work.
      </p>

      <h2>9. Our intellectual property</h2>
      <p>
        The ToolPilot name, logo, design, code and written guides belong to us and are protected by
        copyright. We grant you a personal, non-exclusive, non-transferable licence to use the site for
        its intended purpose. You may quote short extracts from a guide with a link back; you may not
        republish a guide in full.
      </p>

      <h2>10. Copyright complaints</h2>
      <p>
        If you believe content on ToolPilot infringes your copyright, email{" "}
        <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a> with: the work you own,
        the URL of the infringing material, your contact details, a statement that you have a good-faith
        belief the use is unauthorised, and a statement that your notice is accurate. We acknowledge
        within 7 days and remove or disable access to material that is clearly infringing while we
        investigate. Knowingly false notices may attract liability under section 63 of the Copyright
        Act, 1957.
      </p>

      <h2>11. No warranties</h2>
      <p>
        To the maximum extent permitted by law, ToolPilot is provided without warranties of any kind,
        express or implied, including fitness for a particular purpose, accuracy, and non-infringement.
        We do not warrant that results are error-free or that the service will be uninterrupted.
      </p>

      <h2>12. Limitation of liability</h2>
      <p>
        To the maximum extent permitted by law, we are not liable for indirect, incidental, special or
        consequential loss, or for lost profits, lost data, or decisions taken in reliance on a
        calculator result. Where liability cannot be excluded, our total liability to you is limited to{" "}
        <strong>INR 1,000</strong>. Nothing in these terms limits liability that cannot lawfully be
        limited, including for fraud or death or personal injury caused by negligence.
      </p>

      <h2>13. Indemnity</h2>
      <p>
        You agree to indemnify us against claims, losses and reasonable legal costs arising from your
        breach of these terms, from content you uploaded, or from your misuse of a tool.
      </p>

      <h2>14. Third-party services and links</h2>
      <p>
        Some tools rely on third parties (Google for transliteration, MyMemory for translation{" "}
        {LEGAL.hostingProvider ? `, ${LEGAL.hostingProvider} for document conversion` : ""}) and some
        pages link to other websites. We do not control those services and are not responsible for their
        content, availability or privacy practices.
      </p>

      <h2>15. Changes to these terms</h2>
      <p>
        We may update these terms. The &quot;Last updated&quot; date at the top always reflects the
        current version. Material changes are announced on the site for 30 days. Continuing to use
        ToolPilot after a change means you accept it.
      </p>

      <h2>16. Governing law and jurisdiction</h2>
      <p>
        These terms are governed by the laws of India. The courts at{" "}
        <strong>{LEGAL.city || "the operator's place of business"}</strong> have exclusive jurisdiction,
        subject to any mandatory consumer-protection rights you have where you live.
      </p>

      <h2>17. General</h2>
      <p>
        If any provision is found unenforceable, the rest stays in force. Our failure to enforce a
        provision is not a waiver. You may not assign your rights under these terms; we may assign ours
        in connection with a merger or sale. These terms, together with the Privacy Policy, Cookie
        Policy and Disclaimer, are the entire agreement between us.
      </p>

      <h2>18. Contact</h2>
      <p>
        {LEGAL.operatorName}
        {LEGAL.operatorAddress ? `, ${LEGAL.operatorAddress}` : ""}, India. Email:{" "}
        <a href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a>.
      </p>
    </div>
  );
}
