import { createHash } from "node:crypto";

const BOT_PATTERNS = [
  /googlebot/i,
  /bingbot/i,
  /bytespider/i,
  /ahrefsbot/i,
  /semrushbot/i,
  /dotbot/i,
  /anchorfree/i,
  /petalbot/i,
  /amazonbot/i,
  /applebot/i,
  /yandex/i,
  /baiduspider/i,
  /duckduckbot/i,
  /facebookexternalhit/i,
  /meta-externalagent/i,
  /linkedinbot/i,
  /twitterbot/i,
  /whatsapp/i,
  /slackbot/i,
  /telegrambot/i,
  /discordbot/i,
  /gptbot/i,
  /ccbot/i,
  /anthropic-ai/i,
  /claude-www/i,
  /dataforseo/i,
  /mediapartners-google/i,
  /adsbot-google/i,
  /google-adwords/i,
  /google-read-aloud/i,
  /feedfetcher-google/i,
  /zelenka/i,
  /uptimerobot/i,
  /pingdom/i,
  /statuscake/i,
  /google-inspectiontool/i,
  /lighthouse/i,
  /phantom/i,
  /headlesschrome/i,
  /python-requests/i,
  /python-urllib/i,
  /aiohttp/i,
  /go-http-client/i,
  /okhttp/i,
  /node-fetch/i,
  /axios/i,
  /undici/i,
  /postmanruntime/i,
  /insomnia/i,
  /\bk6/i,
  /\bcurl\/?\d/i,
  /\bwget/i,
  /mozilla\/5\.0\s*$/, // bare UA without version details
];

export function isBot(request: Request): boolean {
  const ua = request.headers.get("user-agent") || "";
  if (!ua.trim()) return true;
  if (BOT_PATTERNS.some((p) => p.test(ua))) return true;
  // Every real browser UA carries a version number. Crawlers that slip past the
  // pattern list (the AdSense renderer reports a bare "Mediapartners-Google")
  // do not, so a missing digit is a reliable cheap signal.
  if (!/\d/.test(ua)) return true;
  const secChUa = request.headers.get("sec-ch-ua") || "";
  return secChUa.includes("HeadlessChrome");
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

/**
 * One-way salted hash for any IP that has to be persisted (throttle keys).
 * The raw address stays in memory for burst detection only. Set IP_HASH_SALT
 * in production so the hash cannot be brute-forced from the small IPv4 space.
 */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT || process.env.NEXTAUTH_SECRET || "toolpilot-ip-hash-v1";
  return createHash("sha256").update(`${salt}|${ip}`).digest("hex").slice(0, 32);
}

export function getCountry(request: Request): string {
  return (
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("x-vercel-country") ||
    request.headers.get("cf-ipcountry") ||
    "unknown"
  ).toUpperCase();
}

const burstTracker = new Map<string, { start: number; count: number }>();
const BURST_WINDOW_MS = 60_000;
const BURST_MAX = 12;

export function isBurst(ip: string): boolean {
  const now = Date.now();
  const track = burstTracker.get(ip);
  if (!track || now - track.start > BURST_WINDOW_MS) {
    burstTracker.set(ip, { start: now, count: 1 });
    return false;
  }
  track.count += 1;
  if (burstTracker.size > 50_000) burstTracker.clear();
  return track.count > BURST_MAX;
}

export const getClientCountry = getCountry;

export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function istDateKey(d: Date = new Date()): string {
  return new Date(d.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}
