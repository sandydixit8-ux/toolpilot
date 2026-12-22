import type { Metadata } from "next";
import { SITE_URL } from "@/lib/constants";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Disclaimer",
  description:
    "What ToolPilot's calculators, resume tools and AI tools can and cannot tell you, and why official sources and a qualified professional come first.",
  alternates: { canonical: `${SITE_URL}/disclaimer` },
};

export default function DisclaimerPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 prose dark:prose-invert">
      <h1>Disclaimer</h1>
      <p>
        <em>
          Last updated: <time dateTime={LEGAL.updatedIso}>{LEGAL.updatedLabel}</time>
        </em>
      </p>

      <h2>General</h2>
      <p>
        Everything on ToolPilot — tools, calculators, guides and AI output — is published for general
        information and convenience. It is not professional advice, and using the site does not create
        an adviser–client relationship.
      </p>

      <h2>Financial, tax and salary calculators</h2>
      <p>
        Our EMI, income tax, GST, salary, EPF, SIP, gratuity and similar calculators produce{" "}
        <strong>estimates</strong> from the inputs you provide and the rules in force on the date shown
        at the foot of the tool.
      </p>
      <ul>
        <li>
          They do not account for your full circumstances: other income, deductions you have not
          entered, surcharge and cess edge cases, state-specific professional tax, employer-specific
          structure, or treaty relief.
        </li>
        <li>
          Tax slabs, rebate limits, GST rates and interest rates change. A tool can be out of date
          between a rule change and our next review.
        </li>
        <li>Rounding differs between our implementation and official utilities.</li>
      </ul>
      <p>
        <strong>Where a result conflicts with an official source, the official source is correct.</strong>{" "}
        Check with{" "}
        <a href="https://www.incometax.gov.in" rel="noopener noreferrer" target="_blank">
          incometax.gov.in
        </a>
        ,{" "}
        <a href="https://www.gst.gov.in" rel="noopener noreferrer" target="_blank">
          gst.gov.in
        </a>
        ,{" "}
        <a href="https://www.epfindia.gov.in" rel="noopener noreferrer" target="_blank">
          epfindia.gov.in
        </a>
        , the relevant state commercial-tax portal, HMRC or the IRS before you file, borrow, or make a
        payment. For decisions that matter, consult a qualified chartered accountant, tax practitioner
        or financial adviser.
      </p>

      <h2>Career and resume tools</h2>
      <p>
        ATS scores, resume analyses and keyword matches are <strong>indicative</strong>. Applicant
        tracking systems differ between vendors — Workday, Taleo, Greenhouse and others parse documents
        differently — so a score from ToolPilot is a guide to improving your document, not a prediction
        of any employer&apos;s decision. We do not guarantee an interview, a shortlist or a job.
      </p>

      <h2>AI tools</h2>
      <p>
        The AI humaniser, summariser, paraphrasing and cover-letter tools generate text statistically.
        Output can be inaccurate, can invent details, and can reflect biases in the underlying models.{" "}
        <strong>Read and edit everything before you use it.</strong> Do not rely on AI output for legal,
        medical, financial or safety-critical purposes, and do not present generated work as your own
        where the rules of an employer, university or platform forbid it.
      </p>

      <h2>Health calculators</h2>
      <p>
        BMI and similar tools use population-level formulas that do not account for muscle mass, age,
        pregnancy or medical conditions. They are not a diagnosis and not medical advice.
      </p>

      <h2>External links and third parties</h2>
      <p>
        We link to other websites and use third-party services. We do not control them and are not
        responsible for their content, accuracy, availability or privacy practices. Following an
        external link is at your own risk.
      </p>

      <h2>Advertising and affiliate links</h2>
      <p>
        Some links are affiliate links: if you buy through them we may earn a commission at no extra cost
        to you. They are labelled. Advertising and commissions never influence a tool&apos;s behaviour or
        a guide&apos;s recommendation, and advertisers have no sight of your files or inputs.
      </p>
      <p>
        Investment and trading products we link to (for example a demat account) carry market risk,
        including loss of capital. We are not a SEBI-registered investment adviser or research analyst
        and nothing here is a recommendation to buy or sell any security.
      </p>

      <h2>Accuracy and corrections</h2>
      <p>
        We work to keep everything correct and current, but we do not warrant that any page is complete
        or error-free. If you find a mistake, email{" "}
        <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a> with the page URL —
        confirmed errors are fixed and the page&apos;s review date updated. See our{" "}
        <a href="/editorial-policy">Editorial &amp; Review Policy</a>.
      </p>

      <h2>Limitation</h2>
      <p>
        To the maximum extent permitted by law, we accept no liability for loss arising from reliance on
        information or results on this site. The <a href="/terms">Terms of Service</a> govern your use of
        ToolPilot.
      </p>
    </div>
  );
}
