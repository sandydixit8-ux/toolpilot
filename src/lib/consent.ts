/**
 * Central consent model used by the banner, CMP bridge, analytics, ads and
 * first-party tracking. One localStorage key holds a versioned JSON record;
 * legacy "accepted"/"rejected" strings remain readable for existing visitors.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export const CONSENT_KEY = "toolpilot-cookie-consent";
export const CONSENT_EVENT = "toolpilot-consent-change";
export const CONSENT_OPEN_EVENT = "toolpilot-consent-open";
export const NOTICE_VERSION = "2026-12-v1";

export type ConsentPurpose = "analytics" | "ads" | "affiliate" | "marketing";

export const CONSENT_PURPOSES: ConsentPurpose[] = ["analytics", "ads", "affiliate", "marketing"];

export interface ConsentState {
  version: string;
  purposes: Record<ConsentPurpose, boolean>;
  decidedAt: string;
  method: "banner" | "cmp" | "withdrawal";
}

export function emptyPurposes(): Record<ConsentPurpose, boolean> {
  return { analytics: false, ads: false, affiliate: false, marketing: false };
}

export function newConsent(
  purposes: Partial<Record<ConsentPurpose, boolean>>,
  method: ConsentState["method"] = "banner"
): ConsentState {
  return {
    version: NOTICE_VERSION,
    purposes: { ...emptyPurposes(), ...purposes },
    decidedAt: new Date().toISOString(),
    method,
  };
}

/** Parse legacy and current storage values. Returns null when no choice exists. */
export function parseConsent(raw: string | null | undefined): ConsentState | null {
  if (!raw) return null;
  if (raw === "accepted" || raw === "rejected") {
    const granted = raw === "accepted";
    return {
      version: "legacy",
      purposes: {
        analytics: granted,
        ads: granted,
        affiliate: granted,
        marketing: granted,
      },
      decidedAt: "",
      method: "banner",
    };
  }
  try {
    const value = JSON.parse(raw) as Partial<ConsentState>;
    if (!value || typeof value !== "object" || !value.purposes || typeof value.purposes !== "object") return null;
    const purposes = emptyPurposes();
    for (const purpose of CONSENT_PURPOSES) {
      purposes[purpose] = value.purposes[purpose] === true;
    }
    return {
      version: typeof value.version === "string" ? value.version : "unknown",
      purposes,
      decidedAt: typeof value.decidedAt === "string" ? value.decidedAt : "",
      method: value.method === "cmp" || value.method === "withdrawal" ? value.method : "banner",
    };
  } catch {
    return null;
  }
}

export function hasConsent(raw: string | null | undefined, purpose: ConsentPurpose): boolean {
  const state = parseConsent(raw);
  return !!state && state.purposes[purpose] === true;
}

export function serializeConsent(state: ConsentState): string {
  return JSON.stringify(state);
}

/** Stable, rotating pseudonymous id used only for consent audit records. */
export function getConsentVisitorId(): string {
  try {
    const existing = localStorage.getItem("tp-consent-id");
    if (existing) return existing;
    const id = crypto.randomUUID();
    localStorage.setItem("tp-consent-id", id);
    return id;
  } catch {
    return "anonymous";
  }
}

/**
 * Google Consent Mode v2 update. The bootstrap in layout.tsx sends the
 * `default` command before any Google tag; this sends `update` after a choice.
 * Queued commands are processed in order when gtag.js loads (post-consent).
 */
export function applyConsentMode(state: ConsentState | null): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  const granted = (purpose: ConsentPurpose) => (state?.purposes[purpose] === true ? "granted" : "denied");
  window.gtag("consent", "update", {
    analytics_storage: granted("analytics"),
    ad_storage: granted("ads"),
    ad_user_data: granted("ads"),
    ad_personalization: granted("ads"),
  });
}

/** Append-only audit record. No IP, no raw visitor id is stored server-side. */
export async function logConsent(state: ConsentState, method: ConsentState["method"] = state.method) {
  try {
    await fetch("/api/privacy/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        noticeVersion: state.version,
        purposes: state.purposes,
        method,
        decidedAt: state.decidedAt,
        visitorId: getConsentVisitorId(),
      }),
      keepalive: true,
    });
  } catch {
    // Consent logging must never block the user interface.
  }
}
