"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { gaEvent } from "@/lib/analytics";
import { CONSENT_EVENT, CONSENT_KEY, hasConsent } from "@/lib/consent";

export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api")) return;
    // navigator.webdriver catches standard automation; the ?_qa query flag is
    // for this repo's Playwright runs, which drive a normal Chrome profile.
    const automated =
      navigator.webdriver === true ||
      new URLSearchParams(window.location.search).has("_qa");
    let sent = false;

    const record = () => {
      // First-party usage analytics is optional: do not send it before the
      // visitor grants the analytics purpose (DPDP s.4(a) / s.6).
      if (sent || !hasConsent(localStorage.getItem(CONSENT_KEY), "analytics")) return;
      sent = true;

      fetch("/api/analytics/pageview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: pathname,
          referrer: document.referrer || "",
          automated,
        }),
        keepalive: true,
      }).catch(() => {});

      // GA4 client-side pageview. gtag('config') only fires once on load, so
      // soft navigations between tool pages would otherwise never be counted.
      gaEvent("page_view", {
        page_path: pathname,
        page_location: window.location.href,
        page_title: document.title,
      });
    };

    record();
    const onConsent = () => record();
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, [pathname]);

  // Delegated listeners so every tool's download and every outbound click is
  // measured without touching each component. GA4 then shows which tools and
  // which content actually convert visitors — the signal that drives growth.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = (e.target as HTMLElement)?.closest("a") as HTMLAnchorElement | null;
      if (!target) return;
      const href = target.getAttribute("href") || "";
      const download = target.hasAttribute("download");
      const isBlob = href.startsWith("blob:");

      if (download || isBlob) {
        gaEvent("tool_download", {
          page_path: window.location.pathname,
          file_name: target.getAttribute("download") || "",
        });
        return;
      }

      // Outbound link (different host): shows referral/affiliate flows.
      try {
        const url = new URL(target.href, window.location.href);
        if (url.host && url.host !== window.location.host && !url.host.endsWith("toolpilotpro.in")) {
          gaEvent("outbound_click", {
            link_url: target.href,
            link_domain: url.host,
            page_path: window.location.pathname,
          });
        }
      } catch {
        // ignore malformed hrefs
      }
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
