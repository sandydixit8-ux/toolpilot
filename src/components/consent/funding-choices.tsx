"use client";

import Script from "next/script";
import { useEffect } from "react";
import { CONSENT_KEY, CONSENT_EVENT, applyConsentMode, logConsent, newConsent } from "@/lib/consent";

/**
 * Google Funding Choices.
 *
 * The self-hosted banner in `cookie-consent.tsx` cannot serve EEA/UK traffic:
 * AdSense requires a Google-certified CMP there (TCF v2.2). Funding Choices
 * only activates for visitors it considers in scope, so this component is
 * safe to mount for everyone — everywhere else it does nothing and the
 * self-hosted banner keeps working.
 *
 * When the certified message resolves a choice, it is written into the same
 * localStorage key the rest of the site already reads, so analytics and ads
 * load without any other change.
 */
export const CMP_READY_EVENT = "toolpilot-cmp-ready";

const PUBLISHER_ID = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID;

declare global {
  interface Window {
    googlefc?: {
      callbackQueue?: unknown[];
      getConsentData?: () => { consentStatus?: string } | undefined;
      showRevocationMessage?: () => void;
    };
  }
}

export function FundingChoices() {
  useEffect(() => {
    if (!PUBLISHER_ID) return;

    window.googlefc = window.googlefc || {};
    window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
    window.googlefc.callbackQueue.push({
      CONSENT_DATA_READY: () => {
        const status = window.googlefc?.getConsentData?.()?.consentStatus;
        // No status means the visitor is out of scope; leave the choice to the
        // self-hosted banner.
        if (!status) return;
        const granted = status === "CONSENTED";
        const state = newConsent(
          { analytics: granted, ads: granted, affiliate: granted, marketing: false },
          "cmp"
        );
        try {
          localStorage.setItem(CONSENT_KEY, JSON.stringify(state));
        } catch {
          // Storage blocked — fall through and still let the UI react.
        }
        window.dispatchEvent(new Event(CONSENT_EVENT));
        window.dispatchEvent(new Event(CMP_READY_EVENT));
        applyConsentMode(state);
        void logConsent(state, "cmp");
      },
    });
  }, []);

  if (!PUBLISHER_ID) return null;

  // Funding Choices expects the publisher id without the "ca-" account prefix.
  const messageId = PUBLISHER_ID.replace(/^ca-/, "");

  return (
    <Script
      id="googlefc"
      strategy="afterInteractive"
      src={`https://fundingchoicesmessages.google.com/i/${messageId}?ers=1`}
    />
  );
}
