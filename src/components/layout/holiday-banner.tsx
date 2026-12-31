"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, X, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/i18n";

const STORAGE_KEY = "toolpilot-ny2027-banner-dismissed";

// Visible window in absolute time so server and client agree regardless of
// timezone: 31 Dec 2026 00:00 IST .. 1 Feb 2027 00:00 IST.
const WINDOW_START = Date.UTC(2026, 11, 30, 18, 30);
const WINDOW_END = Date.UTC(2027, 0, 31, 18, 30);

export function HolidayBanner() {
  const { t } = useI18n();
  // First render always matches the server markup (banner present). Dismissal
  // and the date window are applied after mount to avoid hydration mismatches.
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const now = Date.now();
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      dismissed = false;
    }
    if (dismissed || now < WINDOW_START || now >= WINDOW_END) {
      setHidden(true);
    }
  }, []);

  if (hidden) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Storage unavailable (private mode etc.); banner still closes for this visit.
    }
    setHidden(true);
  };

  return (
    <div
      role="region"
      aria-label={t("ny2027.greeting")}
      className="relative isolate overflow-hidden bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-700 text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_160%_at_15%_0%,rgba(255,255,255,0.18),transparent_55%),radial-gradient(120%_160%_at_85%_100%,rgba(252,211,77,0.22),transparent_55%)]"
      />
      <div className="relative mx-auto flex max-w-7xl items-center justify-center gap-2 px-10 py-2 sm:px-12">
        <Sparkles className="hidden h-4 w-4 shrink-0 text-amber-200 sm:block" aria-hidden="true" />
        <p className="text-center text-xs font-medium leading-relaxed sm:text-sm">
          <span className="font-bold">{t("ny2027.greeting")}</span>{" "}
          <span className="text-blue-50">{t("ny2027.message")}</span>{" "}
          <Link
            href="/tools"
            className="inline-flex items-center gap-0.5 font-semibold text-white underline decoration-white/60 underline-offset-2 transition-colors hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-blue-700"
          >
            {t("ny2027.cta")}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("ny2027.close")}
          className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:right-3"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
