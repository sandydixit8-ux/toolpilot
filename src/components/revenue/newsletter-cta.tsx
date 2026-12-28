"use client";

import { useState } from "react";
import { Mail, X, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gaEvent } from "@/lib/analytics";

export function NewsletterCTA({ className }: { className?: string }) {
  const [dismissed, setDismissed] = useState(false);
  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [resendStatus, setResendStatus] = useState<"idle" | "loading" | "done">("idle");

  const handleResend = async () => {
    if (!submittedEmail) return;
    setResendStatus("loading");
    try {
      await fetch("/api/newsletter/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: submittedEmail }),
      });
      setResendStatus("done");
    } catch {
      setResendStatus("idle");
    }
  };

  if (dismissed) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !ageConfirmed) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, ageConfirmed }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus("success");
        setSubmittedEmail(email);
        setEmail("");
        // GA4 conversion: newsletter signup = a returning-visitor signal.
        gaEvent("newsletter_signup", { page_path: window.location.pathname });
      } else {
        setStatus("idle");
      }
    } catch {
      setStatus("idle");
    }
  };

  return (
    <div className={`my-8 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-6 relative ${className || ""}`}>
      <button
        onClick={() => setDismissed(true)}
        aria-label="Close newsletter"
        className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-center gap-2 mb-2">
        <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">Get tool tips & updates</h3>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        Get weekly tips on free tools, shortcuts &amp; productivity hacks. Confirm your email to subscribe — it only takes a second. Every email has a one-click unsubscribe link.
      </p>
      {status === "success" ? (
        <div role="status" className="space-y-2 text-sm text-green-600 dark:text-green-400">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Check your inbox to confirm your subscription.
          </div>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendStatus === "loading"}
            className="text-xs font-medium text-blue-600 underline dark:text-blue-400 disabled:opacity-50"
          >
            {resendStatus === "loading" ? "Sending…" : resendStatus === "done" ? "Confirmation link sent again" : "Didn't get it? Resend confirmation"}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="flex gap-2">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <Input
              id="newsletter-email"
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-9 text-sm bg-white dark:bg-gray-800"
            />
            <Button type="submit" size="sm" disabled={status === "loading" || !ageConfirmed}>
              {status === "loading" ? "..." : "Subscribe"}
            </Button>
          </div>
          <label className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400">
            <input
              type="checkbox"
              checked={ageConfirmed}
              onChange={(e) => setAgeConfirmed(e.target.checked)}
              required
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
            />
            <span>
              I am 18 or older and agree to the{" "}
              <a href="/privacy" className="underline hover:text-blue-600 dark:hover:text-blue-400">
                Privacy Policy
              </a>
              .
            </span>
          </label>
        </form>
      )}
    </div>
  );
}
