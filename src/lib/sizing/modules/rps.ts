import type { RpsInput, RpsOutput } from "../types";
import { clamp, n, round } from "../utils";

const SECONDS_PER_DAY = 86_400;

/**
 * Derives average, peak and burst request rates, then splits them by workload
 * type. Peak RPS uses concurrency; average RPS uses daily volume.
 */
export function calculateRps(input: RpsInput): RpsOutput {
  const steps: RpsOutput["steps"] = [];
  const assumptions: RpsOutput["assumptions"] = [];
  const warnings: string[] = [];

  const readPercent = clamp(input.readPercent, 0, 100);
  const burstMultiplier = Math.max(1, input.burstMultiplier);

  const requestsPerUserPerSec = input.requestsPerUserPerMin / 60;
  const requestsPerDay = input.dau * input.requestsPerUserPerMin * input.avgSessionDurationMin;
  const avgRps = requestsPerDay / SECONDS_PER_DAY;
  const peakRps = input.peakConcurrentUsers * requestsPerUserPerSec * Math.max(1, input.peakTrafficMultiplier);
  const burstRps = peakRps * burstMultiplier;

  const readRps = peakRps * (readPercent / 100);
  const writeRps = peakRps - readRps;
  const backgroundRps = Math.max(0, input.backgroundJobsPerMin) / 60;
  const externalRps = peakRps * Math.max(0, input.externalCallsPerRequest);

  steps.push({
    label: "Requests per day",
    formula: `DAU × req/min × session = ${n(input.dau, 0)} × ${n(input.requestsPerUserPerMin, 2)} × ${n(input.avgSessionDurationMin, 1)}`,
    result: `${n(requestsPerDay, 0)} requests`,
  });
  steps.push({
    label: "Average RPS",
    formula: `requests per day ÷ 86,400`,
    result: `${n(avgRps, 3)} rps`,
  });
  steps.push({
    label: "Peak RPS",
    formula: `concurrent × (req/min ÷ 60) × burst = ${n(input.peakConcurrentUsers, 0)} × ${n(requestsPerUserPerSec, 3)} × ${n(input.peakTrafficMultiplier, 2)}`,
    result: `${n(peakRps)} rps`,
  });
  steps.push({
    label: "Burst RPS",
    formula: `peak RPS × burst multiplier = ${n(peakRps)} × ${n(burstMultiplier, 2)}`,
    result: `${n(burstRps)} rps`,
  });
  steps.push({
    label: "Read / write split",
    formula: `peak RPS × ${n(readPercent, 1)}% read`,
    result: `${n(readRps)} read / ${n(writeRps)} write rps`,
  });
  steps.push({
    label: "Background + external calls",
    formula: `background ${n(input.backgroundJobsPerMin, 1)}/min + external ${n(input.externalCallsPerRequest, 2)} per request`,
    result: `${n(backgroundRps, 3)} + ${n(externalRps)} rps`,
  });

  assumptions.push({
    label: "Read/write ratio",
    value: `${n(readPercent, 0)}% reads`,
    risk: "Low",
    note: "Read-heavy workloads benefit from replicas and caching; write-heavy workloads need faster storage and larger connection pools.",
  });
  assumptions.push({
    label: "Burst multiplier",
    value: `${n(burstMultiplier, 2)}× peak`,
    risk: burstMultiplier > 3 ? "High" : "Medium",
    note: "Models retries, launches and cron collisions above normal peak. Size connection pools and rate limits for burst, not average.",
  });

  if (peakRps < avgRps) {
    warnings.push("Peak RPS is lower than average RPS, which usually means the concurrency or session inputs disagree. Check them.");
  }
  if (input.externalCallsPerRequest > 5) {
    warnings.push("More than five external calls per request: add caching and circuit breakers, or latency will dominate.");
  }

  return {
    avgRps: round(avgRps, 3),
    peakRps: round(peakRps, 2),
    burstRps: round(burstRps, 2),
    readRps: round(readRps, 2),
    writeRps: round(writeRps, 2),
    backgroundRps: round(backgroundRps, 3),
    externalRps: round(externalRps, 2),
    requestsPerDay: Math.round(requestsPerDay),
    steps,
    assumptions,
    warnings,
  };
}
