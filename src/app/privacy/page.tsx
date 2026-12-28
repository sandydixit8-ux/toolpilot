import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What ToolPilot collects, which tools run only in your browser, which send data to a processor, and how to exercise your rights under India's DPDP Act and the GDPR.",
  alternates: { canonical: `${SITE_URL}/privacy` },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 prose dark:prose-invert">
      <h1>Privacy Policy</h1>
      <p>
        <em>
          Last updated: <time dateTime={LEGAL.updatedIso}>{LEGAL.updatedLabel}</time>
        </em>
      </p>

      <h2>Who we are</h2>
      <p>
        ToolPilot (&quot;ToolPilot&quot;, &quot;we&quot;, &quot;us&quot;) is operated by{" "}
        <strong>{LEGAL.operatorName}</strong>
        {LEGAL.operatorAddress ? `, ${LEGAL.operatorAddress}` : ""}, India.
      </p>
      <ul>
        <li>
          Under India&apos;s <strong>Digital Personal Data Protection Act, 2023</strong> (&quot;DPDP
          Act&quot;), {LEGAL.operatorName} is the <strong>Data Fiduciary</strong> for the personal data
          described in this policy.
        </li>
        <li>
          For visitors in the EU, UK and Switzerland, {LEGAL.operatorName} is the{" "}
          <strong>data controller</strong> under the GDPR and UK GDPR.
        </li>
      </ul>
      <p>
        <strong>Grievance Officer:</strong> {LEGAL.grievanceOfficer},{" "}
        <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a>. We acknowledge
        grievances within 7 days and aim to resolve them within 30 days. Under the DPDP Rules 2025
        the outer limit is 90 days.
      </p>
      <p>
        <strong>General contact:</strong>{" "}
        <a href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a>
      </p>

      <h2>The short version</h2>
      <ul>
        <li>
          <strong>Most tools run entirely in your browser.</strong> Files you compress, merge, convert
          with WebAssembly, format or analyse are never sent to us.
        </li>
        <li>
          <strong>A few tools send your file or text to a processor</strong> — PDF↔Word and PDF→JPG
          conversion, translation, and Hindi transliteration. Those are named below.
        </li>
        <li>
          <strong>We show ads through Google AdSense</strong> and measure traffic with Google Analytics
          and Microsoft Clarity. All three are loaded only after you accept them in our cookie banner.
        </li>
        <li>
          <strong>We do not sell your personal data</strong>, and we do not use your files or text to
          train AI models.
        </li>
        <li>
          <strong>Adults only.</strong> You must be 18 or older to create an account, subscribe to the
          newsletter or use the site.
        </li>
        <li>
          <strong>You can ask us to access, correct or delete your data</strong> at any time.
        </li>
      </ul>

      <h2>1. What we collect and why</h2>
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Where it comes from</th>
            <th>Why we have it</th>
            <th>How long we keep it</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Name, email, message</td>
            <td>You, via the contact form</td>
            <td>To reply to you</td>
            <td>24 months</td>
          </tr>
          <tr>
            <td>Email address</td>
            <td>You, via newsletter signup</td>
            <td>To send occasional updates</td>
            <td>Until you unsubscribe, then 30 days</td>
          </tr>
          <tr>
            <td>Uploaded file or pasted text</td>
            <td>You, for server-side tools only</td>
            <td>To produce the result you asked for</td>
            <td>Deleted after processing; 24 hours maximum in temporary storage</td>
          </tr>
          <tr>
            <td>IP address, browser, timestamps, requested URL</td>
            <td>Automatically, from your request</td>
            <td>Security, abuse prevention, debugging</td>
            <td>90 days</td>
          </tr>
          <tr>
            <td>Page views, referrer, approximate location, device type</td>
            <td>Google Analytics</td>
            <td>To understand which tools are used and fix what isn&apos;t</td>
            <td>14 months</td>
          </tr>
          <tr>
            <td>Session replays and heatmaps (inputs masked)</td>
            <td>Microsoft Clarity</td>
            <td>To see where an interface confuses people</td>
            <td>30 days</td>
          </tr>
          <tr>
            <td>Cookie and advertising identifiers, ad interactions</td>
            <td>Google AdSense and its partners</td>
            <td>To serve and measure advertising</td>
            <td>Per Google&apos;s retention schedule</td>
          </tr>
        </tbody>
      </table>
      <p>
        We do <strong>not</strong> ask for or store passwords, payment card numbers, government ID
        numbers, or health records. The salary, tax and loan figures you type into calculators stay in
        your browser; we do not receive them.
      </p>

      <h2>2. Tools that run in your browser</h2>
      <p>
        PDF merging, splitting, compression and PDF-to-JPG rendering; image compression, resizing and conversion; the
        financial, health and math calculators; the resume builder and ATS checker; JSON, Base64 and
        URL tools; QR codes; the invoice generator; and video compression and GIF conversion.
      </p>
      <p>
        These use WebAssembly, the Canvas API and the File System Access API inside your browser. Your
        file is not uploaded. You can confirm this yourself: with DevTools open on the Network tab, run
        the tool and watch that no request carries your file.
      </p>

      <h2>3. Tools that use a server or a third party</h2>
      <table>
        <thead>
          <tr>
            <th>Tool</th>
            <th>Who processes it</th>
            <th>What leaves your device</th>
            <th>Retention</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>PDF → Word, Word → PDF</td>
            <td>{LEGAL.hostingProvider || "Our conversion service"}</td>
            <td>The file, over HTTPS</td>
            <td>Deleted after conversion; 24h maximum for failed or retried jobs</td>
          </tr>
          <tr>
            <td>Text translation</td>
            <td>Google Translate endpoint (primary); MyMemory / Translated Srl, Italy (fallback)</td>
            <td>The text you paste</td>
            <td>Governed by the corresponding provider&apos;s policy</td>
          </tr>
          <tr>
            <td>Hindi ↔ Devanagari transliteration</td>
            <td>Google (transliteration service)</td>
            <td>The text you paste</td>
            <td>Governed by Google&apos;s policy</td>
          </tr>
          <tr>
            <td>AI text humanizer, summariser, paraphraser, cover letter</td>
            <td>None - these tools run entirely in your browser; no server or model endpoint is called</td>
            <td>The text you paste</td>
            <td>Not retained after the response is returned</td>
          </tr>
        </tbody>
      </table>
      <p>
        Please do not paste confidential material — client files, medical records, identity documents —
        into the tools in this table. Use the browser-based alternatives where they exist.
      </p>

      <h2>4. Cookies</h2>
      <p>
        We use a small number of cookies and local-storage keys: one to remember your theme, one to
        remember your cookie choice, analytics cookies, and advertising cookies. Our cookie banner asks
        for your choice before any non-essential script is loaded, and you can change or withdraw that
        choice at any time using <strong>&quot;Privacy settings&quot;</strong> in the footer. Full
        detail, including every cookie name and its lifetime, is in our{" "}
        <a href="/cookies">Cookie Policy</a>.
      </p>

      <h2>5. Advertising</h2>
      <p>
        We display advertising through <strong>Google AdSense</strong> (publisher{" "}
        <code>pub-4061352218175288</code>).
      </p>
      <p>
        Third-party vendors, including Google, use cookies to serve ads based on your prior visits to
        this website and other websites. Google&apos;s use of advertising cookies enables it and its
        partners to serve ads to you based on your visits to this site and/or other sites on the
        internet.
      </p>
      <p>You can opt out of personalised advertising at any time:</p>
      <ul>
        <li>
          <strong>Google Ads Settings</strong> —{" "}
          <a href="https://www.google.com/settings/ads" rel="noopener noreferrer" target="_blank">
            google.com/settings/ads
          </a>
        </li>
        <li>
          <strong>About Ads</strong> —{" "}
          <a href="https://www.aboutads.info/choices/" rel="noopener noreferrer" target="_blank">
            aboutads.info/choices
          </a>
        </li>
        <li>
          <strong>Your Online Choices</strong> (EU) —{" "}
          <a href="https://www.youronlinechoices.eu/" rel="noopener noreferrer" target="_blank">
            youronlinechoices.eu
          </a>
        </li>
      </ul>
      <p>
        Where required by law, we only serve personalised advertising with your consent, collected
        through our cookie banner. If you decline, the advertising scripts are not loaded at all and you
        will not see advertising on this site.
      </p>
      <p>
        Ads on ToolPilot are always labelled &quot;Advertisement&quot; and are visually separated from
        our content and tools. We do not place ads in a way that could be mistaken for a tool result or
        a recommendation.
      </p>

      <h2>6. Analytics and session insight</h2>
      <p>
        <strong>Google Analytics 4</strong> records aggregate statistics: pages viewed, referring site,
        approximate country, device type, and whether a tool was used. We use this to decide which tools
        to improve and which to retire.
      </p>
      <p>
        <strong>Microsoft Clarity</strong> records anonymised session replays and heatmaps so we can see
        where an interface confuses people. Form fields are masked, and we do not record the contents of
        files. Replays are retained for 30 days.
      </p>

      <h2>7. Legal bases for processing (EEA, UK, Switzerland)</h2>
      <ul>
        <li>
          <strong>Consent</strong> — advertising cookies, analytics cookies, newsletter. Withdrawable at
          any time.
        </li>
        <li>
          <strong>Performance of a service you requested</strong> — converting a file you uploaded,
          translating text you submitted.
        </li>
        <li>
          <strong>Legitimate interests</strong> — keeping the service secure, preventing abuse, fixing
          broken tools.
        </li>
        <li>
          <strong>Legal obligation</strong> — responding to lawful requests, tax and accounting records.
        </li>
      </ul>

      <h2>8. Your rights</h2>
      <p>
        <strong>Under the DPDP Act</strong> you may: access a summary of the personal data we hold about
        you, request correction or completion, request erasure, nominate someone to exercise your rights
        in the event of death or incapacity, and complain to us or to the Data Protection Board of India.
      </p>
      <p>
        <strong>Under the GDPR and UK GDPR</strong> you may: access, rectify, erase, restrict, object,
        receive your data in a portable format, and withdraw consent. You may also complain to your local
        supervisory authority.
      </p>
      <p>
        To exercise any right, email <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a>{" "}
        or use the <a href="/contact">contact page</a>. We may ask you to verify your identity. We
        respond within <strong>30 days</strong>, and in any event within the 90-day outer limit under
        the DPDP Rules 2025 (one month under GDPR, extendable by two months for complex requests).
      </p>

      <h2>9. Children</h2>
      <p>
        ToolPilot is for adults. You must be at least <strong>18</strong> to create an account,
        subscribe to the newsletter or use the site, and we ask you to confirm this when you sign in
        or subscribe. We do not knowingly collect personal data from anyone under 18. Because
        under-18 use is not permitted, we do not operate a parental-consent or age-assurance process.
        This is stricter than the EEA threshold of 16 and the United States threshold of 13. If you
        believe someone under 18 has given us personal data, email{" "}
        <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a> and we will delete it.
      </p>

      <h2>10. International transfers</h2>
      <p>
        Our processors are located in India, the EU and the United States, so your data may be processed
        outside your country. Where data leaves the EEA or UK we rely on Standard Contractual Clauses
        and, where applicable, the UK Addendum or the EU–US Data Privacy Framework. Where data leaves
        India we do so in accordance with the DPDP Act.
      </p>

      <h2>11. Security</h2>
      <p>
        All traffic is served over HTTPS/TLS. Access to servers and analytics is limited to the people
        who need it. Uploaded files are deleted after conversion. No system is perfectly secure; if you
        find a vulnerability, report it to{" "}
        <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a> and we will not pursue you
        for responsible disclosure.
      </p>

      <h2>12. Data breach</h2>
      <p>
        If a personal data breach affects you, we notify the Data Protection Board of India and the
        affected individuals as required by the DPDP Act, and our EU/UK supervisory authority where
        GDPR applies.
      </p>

      <h2>13. Changes to this policy</h2>
      <p>
        When we change this policy we update the &quot;Last updated&quot; date at the top and, for
        material changes, show a notice on the site for 30 days. Previous versions are available on
        request.
      </p>

      <h2>14. Contact</h2>
      <p>
        {LEGAL.operatorName}
        {LEGAL.operatorAddress ? `, ${LEGAL.operatorAddress}` : ""}, India.
        <br />
        Grievance Officer: {LEGAL.grievanceOfficer},{" "}
        <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a>.
        <br />
        General: <a href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a>.
      </p>
    </div>
  );
}
