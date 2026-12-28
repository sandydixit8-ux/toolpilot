import { Metadata } from "next";
import { LEGAL } from "@/config/legal";
import { getSiteUrl } from "@/lib/utils";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact ToolPilot for support, feedback, or privacy questions. Reach us by email or the contact form.",
  alternates: { canonical: `${getSiteUrl()}/contact` },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Contact Us</h1>
      <p className="text-gray-500 dark:text-gray-400 mb-6">Have a question or feedback? We&apos;d love to hear from you.</p>

      <div className="mb-8 space-y-2 rounded-xl border border-border bg-muted/30 px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
        <p>
          <strong className="text-gray-900 dark:text-gray-100">Email:</strong>{" "}
          <a href={`mailto:${LEGAL.supportEmail}`} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
            {LEGAL.supportEmail}
          </a>
        </p>
        {LEGAL.operatorAddress && (
          <p>
            <strong className="text-gray-900 dark:text-gray-100">Postal address:</strong>{" "}
            {LEGAL.operatorAddress}, India
          </p>
        )}
        <p>
          <strong className="text-gray-900 dark:text-gray-100">Grievance / data-protection requests:</strong>{" "}
          email{" "}
          <a href={`mailto:${LEGAL.grievanceEmail}`} className="font-medium text-blue-600 hover:underline dark:text-blue-400">
            {LEGAL.grievanceEmail}
          </a>{" "}
          with the subject <span className="font-medium text-gray-800 dark:text-gray-200">&quot;DPDP request&quot;</span>. You
          can also use the <a href="/contact#grievance" className="underline underline-offset-2">form below</a>.
        </p>
      </div>

      <div id="grievance">
        <ContactForm />
      </div>
    </div>
  );
}
