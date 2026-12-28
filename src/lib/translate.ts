/**
 * Translation providers.
 *
 * Two things matter here:
 *
 * 1. MyMemory answers HTTP 200 even when it fails, and puts the failure text
 *    inside `responseData.translatedText`. Treating that as a translation is
 *    what showed "PLEASE SELECT TWO DISTINCT LANGUAGES" in the output box.
 * 2. MyMemory's free tier is a translation *memory*: for short phrases it
 *    returns unrelated stored matches ("I love you" came back untranslated,
 *    "Good morning" became "don't say good night to me"). Its `mt=1` flag did
 *    not change that for anonymous requests.
 *
 * So Google's public translate endpoint is the primary provider (it returns a
 * real machine translation for every pair we ship) and MyMemory is the
 * fallback for when Google is unreachable or rate-limited. Every provider's
 * output is parsed and validated before it can reach the UI.
 */

export const MAX_TRANSLATE_CHARS = 5000;

/**
 * The one list of languages the tool offers. The UI renders it and the API
 * rejects anything outside it, so a stale or tampered request can never reach
 * a provider. Codes are ISO 639-1, except Chinese which needs the script tag.
 */
export const SUPPORTED_LANGUAGES: ReadonlyArray<{ code: string; name: string }> = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "ta", name: "Tamil" },
  { code: "te", name: "Telugu" },
  { code: "kn", name: "Kannada" },
  { code: "ml", name: "Malayalam" },
  { code: "bn", name: "Bengali" },
  { code: "gu", name: "Gujarati" },
  { code: "mr", name: "Marathi" },
  { code: "pa", name: "Punjabi" },
  { code: "ur", name: "Urdu" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "ar", name: "Arabic" },
  { code: "zh-CN", name: "Chinese (Simplified)" },
  { code: "ja", name: "Japanese" },
  { code: "ru", name: "Russian" },
  { code: "pt", name: "Portuguese" },
  { code: "it", name: "Italian" },
];

export function isSupportedLanguage(code: string): boolean {
  const normalized = code.trim().toLowerCase();
  return SUPPORTED_LANGUAGES.some((l) => l.code.toLowerCase() === normalized);
}

export interface MyMemoryMatch {
  translation?: string;
}

export interface MyMemoryResponse {
  responseStatus?: number | string | null;
  quotaFinished?: boolean | null;
  responseData?: { translatedText?: string | null } | null;
  responseDetails?: string | null;
  matches?: MyMemoryMatch[] | null;
}

export type TranslateOutcome =
  | { ok: true; text: string }
  | { ok: false; status: number; message: string };

export interface TranslateResult {
  ok: boolean;
  text?: string;
  provider?: "google" | "mymemory";
  status?: number;
  message?: string;
}

export function isSameLanguage(source: string, target: string): boolean {
  return source.trim().toLowerCase() === target.trim().toLowerCase();
}

/**
 * Google's translate_a/single response is a nested array:
 *   [ [ ["translated", "source", null, null, 10], ... ], null, "en", ... ]
 * Each inner array's first element is a translated segment.
 */
export function parseGoogleResponse(data: unknown): string | null {
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
  const segments = data[0] as unknown[];
  const text = segments
    .map((segment) => (Array.isArray(segment) && typeof segment[0] === "string" ? segment[0] : ""))
    .join("")
    .trim();
  return text || null;
}

export function interpretMyMemoryResponse(data: unknown): TranslateOutcome {
  if (!data || typeof data !== "object") {
    return {
      ok: false,
      status: 502,
      message: "The translation service returned an unreadable response. Please try again.",
    };
  }

  const body = data as MyMemoryResponse;
  const primary =
    typeof body.responseData?.translatedText === "string" ? body.responseData.translatedText : "";
  const fallback =
    Array.isArray(body.matches) && typeof body.matches[0]?.translation === "string"
      ? body.matches[0].translation
      : "";
  const text = (primary || fallback || "").trim();
  const upper = text.toUpperCase();

  // Quota is the only case where MyMemory returns a warning *as* the text.
  if (body.quotaFinished === true || upper.startsWith("MYMEMORY WARNING")) {
    return {
      ok: false,
      status: 429,
      message:
        "The free translation service has reached its daily limit. Please try again later, or translate a shorter piece of text.",
    };
  }

  if (!text) {
    return {
      ok: false,
      status: 422,
      message: "No translation was returned. The text may be too short or the language pair may be unsupported.",
    };
  }

  const statusValue =
    typeof body.responseStatus === "string" ? Number(body.responseStatus) : body.responseStatus;
  const failedByStatus = typeof statusValue === "number" && statusValue !== 200;

  if (upper.includes("PLEASE SELECT TWO DISTINCT LANGUAGES")) {
    return {
      ok: false,
      status: 400,
      message: "Choose two different languages — the source and target cannot be the same.",
    };
  }
  if (upper.includes("INVALID TARGET LANGUAGE") || upper.includes("INVALID SOURCE LANGUAGE")) {
    return {
      ok: false,
      status: 422,
      message: "That language pair is not supported by the translation service.",
    };
  }
  if (upper.includes("NO QUERY SPECIFIED")) {
    return { ok: false, status: 400, message: "Enter some text to translate." };
  }
  if (upper.includes("QUERY LENGTH LIMIT EXCEEDED")) {
    return {
      ok: false,
      status: 413,
      message: "That text is too long for the free translation service. Try a shorter passage.",
    };
  }
  if (failedByStatus) {
    return {
      ok: false,
      status: 422,
      message: "The translation service could not translate this text. Try shorter, simpler text or another language pair.",
    };
  }

  return { ok: true, text };
}

export interface TranslateInput {
  text: string;
  sourceLang: string;
  targetLang: string;
  email?: string;
}

type Fetcher = (url: string, init?: { signal?: AbortSignal }) => Promise<Response>;

const PROVIDER_TIMEOUT_MS = 15000;

async function fromGoogle(input: TranslateInput, fetcher: Fetcher): Promise<TranslateOutcome> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx` +
    `&sl=${encodeURIComponent(input.sourceLang)}` +
    `&tl=${encodeURIComponent(input.targetLang)}` +
    `&dt=t&q=${encodeURIComponent(input.text)}`;
  try {
    const response = await fetcher(url, { signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) });
    if (!response.ok) {
      return { ok: false, status: 502, message: "Translation service unavailable." };
    }
    const parsed = parseGoogleResponse(await response.json());
    if (!parsed) {
      return { ok: false, status: 422, message: "No translation was returned." };
    }
    return { ok: true, text: parsed };
  } catch {
    return { ok: false, status: 502, message: "Translation service unreachable." };
  }
}

async function fromMyMemory(input: TranslateInput, fetcher: Fetcher): Promise<TranslateOutcome> {
  const langPair = `${input.sourceLang}|${input.targetLang}`;
  const url =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(input.text)}` +
    `&langpair=${encodeURIComponent(langPair)}` +
    (input.email ? `&de=${encodeURIComponent(input.email)}` : "");
  try {
    const response = await fetcher(url, { signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) });
    if (!response.ok) {
      return { ok: false, status: 502, message: "Translation service unavailable." };
    }
    return interpretMyMemoryResponse(await response.json());
  } catch {
    return { ok: false, status: 502, message: "Translation service unreachable." };
  }
}

/**
 * Translate with provider fallback. Google first because its output is an
 * actual translation; MyMemory second because it is free and needs no key.
 */
export async function translateText(
  input: TranslateInput,
  deps: { fetch?: Fetcher } = {}
): Promise<TranslateResult> {
  const text = input.text ?? "";
  if (!text.trim()) {
    return { ok: false, status: 400, message: "Enter some text to translate." };
  }
  if (text.length > MAX_TRANSLATE_CHARS) {
    return {
      ok: false,
      status: 400,
      message: `Text is too long. Maximum ${MAX_TRANSLATE_CHARS} characters.`,
    };
  }
  if (!isSupportedLanguage(input.sourceLang) || !isSupportedLanguage(input.targetLang)) {
    return {
      ok: false,
      status: 422,
      message: "That language is not supported. Pick one from the language list.",
    };
  }
  if (isSameLanguage(input.sourceLang, input.targetLang)) {
    return {
      ok: false,
      status: 400,
      message: "Choose two different languages — the source and target cannot be the same.",
    };
  }

  const fetcher: Fetcher = deps.fetch ?? ((url, init) => fetch(url, init));

  const google = await fromGoogle({ ...input, text }, fetcher);
  if (google.ok) {
    return { ok: true, text: google.text, provider: "google" };
  }

  const memory = await fromMyMemory({ ...input, text }, fetcher);
  if (memory.ok) {
    return { ok: true, text: memory.text, provider: "mymemory" };
  }

  // Prefer the more specific error message when MyMemory explains the failure
  // (invalid pair, quota, text too long) instead of a generic outage.
  if (memory.status === 400 || memory.status === 413 || memory.status === 422 || memory.status === 429) {
    return { ok: false, status: memory.status, message: memory.message };
  }
  return {
    ok: false,
    status: 502,
    message: "Translation service is temporarily unavailable. Please try again in a moment.",
  };
}
