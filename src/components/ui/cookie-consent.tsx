"use client";

import { useEffect, useState } from "react";
import {
  CONSENT_KEY,
  CONSENT_EVENT,
  CONSENT_OPEN_EVENT,
  CONSENT_PURPOSES,
  NOTICE_VERSION,
  applyConsentMode,
  hasConsent,
  logConsent,
  newConsent,
  parseConsent,
  serializeConsent,
  type ConsentPurpose,
  type ConsentState,
} from "@/lib/consent";

const CMP_READY_EVENT = "toolpilot-cmp-ready";

export { CONSENT_KEY, CONSENT_EVENT, CONSENT_OPEN_EVENT } from "@/lib/consent";

/** Reopens the banner from anywhere — used by the footer's "Privacy settings". */
export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
}

export function CookieSettingsButton({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button type="button" className={className} onClick={openConsentSettings}>
      {children ?? "Privacy settings"}
    </button>
  );
}

const PURPOSE_COPY: Record<ConsentPurpose, { en: string; hi: string }> = {
  analytics: {
    en: "Analytics — page views and tool usage (Google Analytics, Microsoft Clarity, our own usage counters).",
    hi: "विश्लेषण — पृष्ठ दर्शन और टूल उपयोग (Google Analytics, Microsoft Clarity, हमारे स्वयं के काउंटर)।",
  },
  ads: {
    en: "Advertising — personalised ads and ad measurement (Google AdSense).",
    hi: "विज्ञापन — वैयक्तिकृत विज्ञापन और मापन (Google AdSense)।",
  },
  affiliate: {
    en: "Affiliate tracking — attributing referrals to partner links (Impact.com).",
    hi: "एफिलिएट ट्रैकिंग — साझेदार लिंक से आने वाले रेफरल की पहचान (Impact.com)।",
  },
  marketing: {
    en: "Marketing — occasional email updates if you subscribe (separate double opt-in).",
    hi: "मार्केटिंग — यदि आप सदस्यता लें तो कभी-कभी ईमेल अपडेट (अलग डबल ऑप्ट-इन)।",
  },
};

const COPY = {
  en: {
    title: "Your privacy choices",
    intro:
      "We use essential storage for your theme, security and this choice. Optional analytics, advertising, affiliate tracking and marketing are off until you choose. Before you choose, our consent provider (Google Funding Choices) and essential security storage may be set. Withdraw any time via Privacy settings in the footer.",
    manage: "Manage preferences",
    acceptSelected: "Accept selected",
    rejectOptional: "Reject optional",
    withdraw: "Withdraw consent",
    close: "Hide",
    notice: "Notice version",
    complaint: "You can complain to the Data Protection Board of India once it is operational.",
    links: "Read our Cookie Policy and Privacy Policy.",
  },
  hi: {
    title: "आपकी गोपनीयता पसंद",
    intro:
      "हम थीम, सुरक्षा और इस चयन के लिए आवश्यक स्टोरेज इस्तेमाल करते हैं। वैकल्पिक विश्लेषण, विज्ञापन, एफिलिएट ट्रैकिंग और मार्केटिंग आपके चयन तक बंद रहते हैं। चयन से पहले हमारे सहमति प्रदाता (Google Funding Choices) और आवश्यक सुरक्षा स्टोरेज सेट हो सकते हैं। आप फुटर में Privacy settings से कभी भी सहमति वापस ले सकते हैं।",
    manage: "पसंद प्रबंधित करें",
    acceptSelected: "चुना हुआ स्वीकार करें",
    rejectOptional: "वैकल्पिक अस्वीकार करें",
    withdraw: "सहमति वापस लें",
    close: "छिपाएँ",
    notice: "सूचना संस्करण",
    complaint: "जब डेटा प्रोटेक्शन बोर्ड ऑफ इंडिया कार्यरत होगा, आप उससे शिकायत कर सकते हैं।",
    links: "हमारी कुकी नीति और गोपनीयता नीति पढ़ें।",
  },
};

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [purposes, setPurposes] = useState<Record<ConsentPurpose, boolean>>({
    analytics: false,
    ads: false,
    affiliate: false,
    marketing: false,
  });
  const [hasChoice, setHasChoice] = useState(false);
  const t = COPY[lang];

  useEffect(() => {
    const raw = localStorage.getItem(CONSENT_KEY);
    const existing = parseConsent(raw);
    if (!existing) setVisible(true);
    else {
      setPurposes(existing.purposes);
      setHasChoice(true);
      applyConsentMode(existing);
    }
    const open = () => {
      const current = parseConsent(localStorage.getItem(CONSENT_KEY));
      if (current) setPurposes(current.purposes);
      setManaging(true);
      setVisible(true);
    };
    // Funding Choices owns the choice in EEA/UK — never show two banners.
    const onCmpReady = () => setVisible(false);
    window.addEventListener(CONSENT_OPEN_EVENT, open);
    window.addEventListener(CMP_READY_EVENT, onCmpReady);
    return () => {
      window.removeEventListener(CONSENT_OPEN_EVENT, open);
      window.removeEventListener(CMP_READY_EVENT, onCmpReady);
    };
  }, []);

  const save = (state: ConsentState, method: ConsentState["method"] = "banner") => {
    localStorage.setItem(CONSENT_KEY, serializeConsent(state));
    setPurposes(state.purposes);
    setHasChoice(true);
    window.dispatchEvent(new Event(CONSENT_EVENT));
    applyConsentMode(state);
    void logConsent(state, method);
    setVisible(false);
    setManaging(false);
  };

  const acceptSelected = () => save(newConsent(purposes, hasChoice ? "withdrawal" : "banner"));
  const rejectOptional = () =>
    save(
      newConsent({ analytics: false, ads: false, affiliate: false, marketing: false }, hasChoice ? "withdrawal" : "banner")
    );

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={t.title}
      aria-modal="false"
      className="fixed bottom-0 left-0 right-0 z-50 max-h-[70vh] overflow-y-auto border-t border-gray-200 bg-white p-4 shadow-lg dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">{t.title}</h2>
          <button
            type="button"
            onClick={() => setLang((l) => (l === "en" ? "hi" : "en"))}
            className="rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"
            aria-label="Change notice language / सूचना की भाषा बदलें"
          >
            {lang === "en" ? "हिंदी" : "English"}
          </button>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-400">
          {t.intro} {t.links} <span className="block text-xs text-gray-500">{t.notice}: {NOTICE_VERSION}</span>
        </p>

        <ul className="grid gap-2 sm:grid-cols-2">
          {CONSENT_PURPOSES.map((purpose) => (
            <li
              key={purpose}
              className="rounded-lg border border-gray-200 p-3 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-300"
            >
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 shrink-0 rounded border-gray-300"
                  checked={purposes[purpose]}
                  onChange={(e) => setPurposes((prev) => ({ ...prev, [purpose]: e.target.checked }))}
                />
                <span>{PURPOSE_COPY[purpose][lang]}</span>
              </label>
            </li>
          ))}
        </ul>

        <p className="text-xs text-gray-500">{t.complaint}</p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={acceptSelected}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {t.acceptSelected}
          </button>
          <button
            type="button"
            onClick={rejectOptional}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            {t.rejectOptional}
          </button>
          {!managing && (
            <button
              type="button"
              onClick={() => setManaging(true)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {t.manage}
            </button>
          )}
          {hasChoice && (
            <button
              type="button"
              onClick={() => save(newConsent({ analytics: false, ads: false, affiliate: false, marketing: false }, "withdrawal"))}
              className="text-sm font-medium text-blue-600 underline dark:text-blue-400"
            >
              {t.withdraw}
            </button>
          )}
          {hasChoice && (
            <button
              type="button"
              onClick={() => setVisible(false)}
              className="text-sm text-gray-500 underline"
            >
              {t.close}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
