"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { useI18n } from "@/components/i18n";

const STORAGE_KEY = "toolpilot-ny2027-banner-image-dismissed";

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
      className="relative isolate overflow-hidden bg-[#07152F]"
    >
      <Link href="/tools" className="mx-auto block w-full max-w-[1920px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300">
        <Image
          src="/images/banners/happy-new-year-2027.png"
          alt="Happy New Year 2027 from ToolPilotPro.in - Your Everyday Digital Toolkit. New Year. New Goals. New Possibilities. Explore ToolPilotPro."
          width={1920}
          height={700}
          priority
          className="h-auto w-full"
          sizes="100vw"
        />
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t("ny2027.close")}
        className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/90 shadow-lg backdrop-blur-sm transition-colors hover:bg-black/65 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:right-4 sm:top-4"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
