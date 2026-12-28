"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

interface AdUnitProps {
  slotId: string;
  format?: string;
  responsive?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

import { CONSENT_KEY, CONSENT_EVENT, hasConsent } from "@/lib/consent";

let adsScriptPromise: Promise<void> | null = null;

/**
 * AdSense ships ~145 KB of third-party JavaScript that Lighthouse flags as
 * mostly unused on first load. Loading it only when a slot is about to be
 * scrolled into view keeps it off the critical path for the mobile LCP.
 * Above-the-fold slots still load straight away because they intersect
 * immediately, so revenue is unaffected for the ads that matter.
 */
function loadAdsScript(publisherId: string): Promise<void> {
  if (adsScriptPromise) return adsScriptPromise;
  adsScriptPromise = new Promise<void>((resolve) => {
    // Use an id, not a custom data attribute: AdSense warns when unknown
    // attributes are present on its bootstrap script tag.
    if (document.getElementById("tp-adsense-script") || document.querySelector('script[src*="adsbygoogle.js?client="]')) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.id = "tp-adsense-script";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`;
    script.onload = () => resolve();
    // A blocked ad request must never leave the slot hanging.
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });
  return adsScriptPromise;
}

function readConsent(): boolean {
  return hasConsent(localStorage.getItem(CONSENT_KEY), "ads");
}

export function AdUnit({ slotId, format = "auto", responsive = true, className = "", style }: AdUnitProps) {
  const adRef = useRef<HTMLModElement>(null);
  const [consent, setConsent] = useState(false);
  const [nearViewport, setNearViewport] = useState(false);
  const [pushed, setPushed] = useState(false);
  const publisherId = process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID;

  useEffect(() => {
    setConsent(readConsent());
    // The banner fires this as soon as the reader accepts, so ads can appear
    // without a reload.
    const onChange = () => setConsent(readConsent());
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  // Warm the third-party download shortly before the slot is visible so the ad
  // still fills in by the time the reader reaches it.
  useEffect(() => {
    const element = adRef.current;
    if (!element || nearViewport) return;
    if (typeof IntersectionObserver === "undefined") {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [nearViewport]);

  useEffect(() => {
    if (consent !== true || !nearViewport || pushed || !publisherId) return;
    if (!adRef.current) return;

    let cancelled = false;
    void (async () => {
      await loadAdsScript(publisherId);
      if (cancelled || !adRef.current) return;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        setPushed(true);
      } catch {
        // AdSense not loaded yet or blocked
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [consent, nearViewport, pushed, publisherId]);

  if (!publisherId) return null;

  return (
    <div
      className={`ad-container flex w-full justify-center ${consent ? "my-6" : "my-0"} ${className}`}
      style={style}
    >
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{
          display: "block",
          // AdSense sizes a responsive creative from the slot's own box. A
          // block-level <ins> inside a centred flex container has no content,
          // so it measured 0x0 and the request went out as format=0x0 with no
          // usable position, which returns no ad even for a valid slot.
          // Filling the container gives it a real width to fill.
          width: "100%",
          // Nothing is requested until consent is given, so keep the reserved
          // space from collapsing to zero and shifting the page later.
          minHeight: consent ? 90 : 0,
          ...(responsive ? {} : { width: "728px", height: "90px" }),
        }}
        data-ad-client={publisherId}
        data-ad-slot={slotId}
        data-ad-format={responsive ? format : undefined}
        data-full-width-responsive={responsive ? "true" : undefined}
      />
    </div>
  );
}
