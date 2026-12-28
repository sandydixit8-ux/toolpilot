import { describe, it, expect } from "vitest";
import {
  CONSENT_KEY,
  NOTICE_VERSION,
  parseConsent,
  hasConsent,
  newConsent,
  serializeConsent,
  emptyPurposes,
} from "@/lib/consent";

describe("consent model", () => {
  it("uses the stable storage key and notice version", () => {
    expect(CONSENT_KEY).toBe("toolpilot-cookie-consent");
    expect(NOTICE_VERSION).toBe("2026-12-v1");
  });

  it("returns null when nothing is stored or value is corrupt", () => {
    expect(parseConsent(null)).toBeNull();
    expect(parseConsent("")).toBeNull();
    expect(parseConsent("{oops")).toBeNull();
    expect(parseConsent('{"version":"v1"}')).toBeNull();
  });

  it("maps legacy choices for backward compatibility", () => {
    const accepted = parseConsent("accepted");
    const rejected = parseConsent("rejected");
    expect(accepted?.version).toBe("legacy");
    expect(accepted?.purposes.analytics).toBe(true);
    expect(accepted?.purposes.marketing).toBe(true);
    expect(rejected?.purposes.ads).toBe(false);
  });

  it("keeps optional purposes off by default", () => {
    const state = newConsent({});
    expect(state.purposes).toEqual(emptyPurposes());
    expect(Object.values(state.purposes).every((v) => v === false)).toBe(true);
    expect(state.version).toBe(NOTICE_VERSION);
    expect(state.method).toBe("banner");
  });

  it("round-trips granular purposes and ignores unknown keys", () => {
    const state = newConsent({ analytics: true, ads: false, affiliate: true, evil: true } as never, "cmp");
    const parsed = parseConsent(serializeConsent(state));
    expect(parsed?.purposes).toEqual({ analytics: true, ads: false, affiliate: true, marketing: false });
    expect(parsed?.method).toBe("cmp");
  });

  it("checks a single purpose without assuming others", () => {
    const raw = serializeConsent(newConsent({ analytics: true }));
    expect(hasConsent(raw, "analytics")).toBe(true);
    expect(hasConsent(raw, "ads")).toBe(false);
    expect(hasConsent("rejected", "analytics")).toBe(false);
    expect(hasConsent("accepted", "ads")).toBe(true);
  });
});
