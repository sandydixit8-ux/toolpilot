import { describe, it, expect } from "vitest";
import {
  interpretMyMemoryResponse,
  isSameLanguage,
  isSupportedLanguage,
  MAX_TRANSLATE_CHARS,
  parseGoogleResponse,
  SUPPORTED_LANGUAGES,
  translateText,
} from "@/lib/translate";

const ok = (translatedText: string, extra: Record<string, unknown> = {}) => ({
  responseStatus: 200,
  quotaFinished: false,
  responseData: { translatedText },
  responseDetails: "",
  ...extra,
});

const googleBody = (translated: string) => [[[translated, "source", null, null, 10]]];

function fakeFetch(handler: (url: string) => unknown) {
  const calls: string[] = [];
  const fetcher = (url: string) => {
    calls.push(url);
    const result = handler(url);
    if (result instanceof Error) return Promise.reject(result);
    return Promise.resolve({
      ok: true,
      status: 200,
      json: async () => result,
    } as unknown as Response);
  };
  return { fetcher, calls };
}

describe("translate response parser", () => {
  it("accepts a normal translation", () => {
    const result = interpretMyMemoryResponse(ok("नमस्ते"));
    expect(result).toEqual({ ok: true, text: "नमस्ते" });
  });

  it("trims surrounding whitespace", () => {
    const result = interpretMyMemoryResponse(ok("  Hola mundo  "));
    expect(result).toEqual({ ok: true, text: "Hola mundo" });
  });

  it("falls back to matches[0].translation", () => {
    const result = interpretMyMemoryResponse({
      responseStatus: 200,
      quotaFinished: false,
      responseData: { translatedText: "" },
      matches: [{ translation: "Bonjour" }],
    });
    expect(result).toEqual({ ok: true, text: "Bonjour" });
  });

  it("accepts a numeric string responseStatus of 200", () => {
    const result = interpretMyMemoryResponse(ok("Hola", { responseStatus: "200" }));
    expect(result.ok).toBe(true);
  });

  it("rejects the same-language error even when it is returned as text", () => {
    const result = interpretMyMemoryResponse(
      ok("PLEASE SELECT TWO DISTINCT LANGUAGES", { responseStatus: 403 })
    );
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects an invalid target language", () => {
    const result = interpretMyMemoryResponse(
      ok("'ZZ' IS AN INVALID TARGET LANGUAGE . EXAMPLE: LANGPAIR=EN|IT", {
        responseStatus: 403,
      })
    );
    expect(result).toMatchObject({ ok: false, status: 422 });
    expect((result as { message: string }).message).toMatch(/not supported/i);
  });

  it("rejects a missing query", () => {
    const result = interpretMyMemoryResponse(
      ok("NO QUERY SPECIFIED. EXAMPLE REQUEST: GET?Q=HELLO&LANGPAIR=EN|IT", {
        responseStatus: 403,
      })
    );
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects text over the service limit", () => {
    const result = interpretMyMemoryResponse(
      ok("QUERY LENGTH LIMIT EXCEEDED. MAX ALLOWED QUERY : 500 CHARS", {
        responseStatus: 403,
      })
    );
    expect(result).toMatchObject({ ok: false, status: 413 });
  });

  it("reports quota exhaustion as 429", () => {
    const result = interpretMyMemoryResponse(
      ok("MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY", {
        quotaFinished: true,
      })
    );
    expect(result).toMatchObject({ ok: false, status: 429 });
  });

  it("reports quotaFinished even if the text looks normal", () => {
    const result = interpretMyMemoryResponse(ok("Hola", { quotaFinished: true }));
    expect(result).toMatchObject({ ok: false, status: 429 });
  });

  it("rejects an empty translation", () => {
    const result = interpretMyMemoryResponse(ok(""));
    expect(result).toMatchObject({ ok: false, status: 422 });
  });

  it("rejects a generic 403 without a known message", () => {
    const result = interpretMyMemoryResponse(ok("Something odd", { responseStatus: 403 }));
    expect(result).toMatchObject({ ok: false, status: 422 });
  });

  it("rejects unreadable upstream data", () => {
    expect(interpretMyMemoryResponse(null)).toMatchObject({ ok: false, status: 502 });
    expect(interpretMyMemoryResponse("not an object")).toMatchObject({ ok: false, status: 502 });
  });
});

describe("google response parser", () => {
  it("extracts the first translated segment", () => {
    expect(parseGoogleResponse(googleBody("शुभ प्रभात"))).toBe("शुभ प्रभात");
  });

  it("joins multiple segments", () => {
    const body = [[["Good ", "a", null], ["morning", "b", null]]];
    expect(parseGoogleResponse(body)).toBe("Good morning");
  });

  it("rejects empty or malformed payloads", () => {
    expect(parseGoogleResponse(null)).toBeNull();
    expect(parseGoogleResponse("nope")).toBeNull();
    expect(parseGoogleResponse([[["   "]]])).toBeNull();
    expect(parseGoogleResponse([[null, null]])).toBeNull();
  });
});

describe("translateText provider chain", () => {
  const input = { text: "I love you", sourceLang: "en", targetLang: "hi" };

  it("uses Google first", async () => {
    const { fetcher, calls } = fakeFetch(() => googleBody("मुझे तुमसे प्यार है"));
    const result = await translateText(input, { fetch: fetcher });
    expect(result).toMatchObject({ ok: true, provider: "google", text: "मुझे तुमसे प्यार है" });
    expect(calls).toHaveLength(1);
    expect(calls[0]).toContain("translate.googleapis.com");
    expect(calls[0]).toContain("sl=en");
    expect(calls[0]).toContain("tl=hi");
    expect(calls[0]).toContain(encodeURIComponent("I love you"));
  });

  it("falls back to MyMemory when Google fails", async () => {
    const { fetcher, calls } = fakeFetch((url) =>
      url.includes("googleapis") ? new Error("network") : ok("मैं तुमसे प्यार करता हूँ")
    );
    const result = await translateText(input, { fetch: fetcher });
    expect(result).toMatchObject({ ok: true, provider: "mymemory", text: "मैं तुमसे प्यार करता हूँ" });
    expect(calls).toHaveLength(2);
    expect(calls[1]).toContain("mymemory.translated.net");
    expect(calls[1]).toContain(encodeURIComponent("en|hi"));
  });

  it("falls back when Google returns an empty translation", async () => {
    const { fetcher } = fakeFetch((url) =>
      url.includes("googleapis") ? [[[""]]] : ok("Hola")
    );
    const result = await translateText({ ...input, targetLang: "es" }, { fetch: fetcher });
    expect(result).toMatchObject({ ok: true, provider: "mymemory", text: "Hola" });
  });

  it("returns a clear error when both providers fail", async () => {
    const { fetcher } = fakeFetch(() => new Error("down"));
    const result = await translateText(input, { fetch: fetcher });
    expect(result).toMatchObject({ ok: false, status: 502 });
    expect(result.message).toMatch(/temporarily unavailable/i);
  });

  it("does not call any provider for the same language", async () => {
    const { fetcher, calls } = fakeFetch(() => googleBody("x"));
    const result = await translateText({ ...input, targetLang: "en" }, { fetch: fetcher });
    expect(result).toMatchObject({ ok: false, status: 400 });
    expect(calls).toHaveLength(0);
  });

  it("does not call any provider for empty text", async () => {
    const { fetcher, calls } = fakeFetch(() => googleBody("x"));
    const result = await translateText({ ...input, text: "   " }, { fetch: fetcher });
    expect(result).toMatchObject({ ok: false, status: 400 });
    expect(calls).toHaveLength(0);
  });

  it("does not call any provider above the character limit", async () => {
    const { fetcher, calls } = fakeFetch(() => googleBody("x"));
    const result = await translateText(
      { ...input, text: "a".repeat(MAX_TRANSLATE_CHARS + 1) },
      { fetch: fetcher }
    );
    expect(result).toMatchObject({ ok: false, status: 400 });
    expect(calls).toHaveLength(0);
  });

  it("passes the MyMemory email when configured", async () => {
    const { fetcher, calls } = fakeFetch((url) =>
      url.includes("googleapis") ? new Error("network") : ok("Hola")
    );
    await translateText({ ...input, email: "dev@example.com" }, { fetch: fetcher });
    expect(calls[1]).toContain("de=dev%40example.com");
  });

  it("keeps a specific MyMemory validation error over a generic failure", async () => {
    const { fetcher } = fakeFetch((url) =>
      url.includes("googleapis")
        ? new Error("network")
        : ok("'HI' IS AN INVALID TARGET LANGUAGE", { responseStatus: 403 })
    );
    const result = await translateText(input, { fetch: fetcher });
    expect(result).toMatchObject({ ok: false, status: 422 });
  });

  it("rejects an unsupported language code without calling a provider", async () => {
    const { fetcher, calls } = fakeFetch(() => googleBody("Hello"));
    const result = await translateText({ ...input, targetLang: "zz" }, { fetch: fetcher });
    expect(result).toMatchObject({ ok: false, status: 422 });
    expect(result.message).toMatch(/not supported/i);
    expect(calls).toHaveLength(0);
  });

  it("accepts language codes case-insensitively", async () => {
    const { fetcher } = fakeFetch(() => googleBody("早上好"));
    const result = await translateText(
      { text: "Good morning", sourceLang: "EN", targetLang: "zh-cn" },
      { fetch: fetcher }
    );
    expect(result).toMatchObject({ ok: true, text: "早上好" });
  });

  it("keeps the MyMemory quota error as 429", async () => {
    const { fetcher } = fakeFetch((url) =>
      url.includes("googleapis")
        ? new Error("network")
        : ok("MYMEMORY WARNING: QUOTA EXCEEDED", { quotaFinished: true })
    );
    const result = await translateText(input, { fetch: fetcher });
    expect(result).toMatchObject({ ok: false, status: 429 });
  });
});

describe("isSameLanguage", () => {
  it("detects identical codes", () => {
    expect(isSameLanguage("en", "en")).toBe(true);
  });
  it("is case-insensitive and trims", () => {
    expect(isSameLanguage("EN", " en ")).toBe(true);
  });
  it("treats different codes as different", () => {
    expect(isSameLanguage("en", "hi")).toBe(false);
    expect(isSameLanguage("zh-CN", "zh-cn")).toBe(true);
  });
});

describe("character limit", () => {
  it("matches the value shown in the UI", () => {
    expect(MAX_TRANSLATE_CHARS).toBe(5000);
  });
});

describe("supported languages", () => {
  it("offers 20 languages with unique codes", () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(20);
    expect(new Set(SUPPORTED_LANGUAGES.map((l) => l.code)).size).toBe(20);
  });

  it("recognises listed codes and rejects others", () => {
    expect(isSupportedLanguage("en")).toBe(true);
    expect(isSupportedLanguage(" ZH-cn ")).toBe(true);
    expect(isSupportedLanguage("zz")).toBe(false);
    expect(isSupportedLanguage("")).toBe(false);
  });
});
