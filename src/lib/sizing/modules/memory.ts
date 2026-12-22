import type { MemoryInput, MemoryOutput, TierMemory } from "../types";
import { clamp, n, round } from "../utils";

export const OS_BASE_GB = { linux: 0.5, windows: 1 } as const;

/**
 * Sizes RAM per tier using Little's Law for in-flight requests, an explicit
 * cache allocation, and the memory utilization target.
 */
export function calculateMemory(input: MemoryInput): MemoryOutput {
  const steps: MemoryOutput["steps"] = [];
  const assumptions: MemoryOutput["assumptions"] = [];
  const warnings: string[] = [];

  const memTarget = clamp(input.memUtilTargetPercent, 10, 95) / 100;
  const inFlightRequests = Math.max(0, input.peakRps) * (Math.max(1, input.avgResponseMs) / 1000);

  const derivedCache = clamp(input.peakConcurrentUsers * 0.001, 0.5, 16);
  const cacheGb = input.cacheGb > 0 ? input.cacheGb : derivedCache;
  const requestMemoryGb = (inFlightRequests * Math.max(0, input.memoryPerInFlightRequestMb)) / 1024;
  const agentGb = Math.max(0, input.monitoringAgentMb) / 1024;
  const osGb = OS_BASE_GB[input.os];

  // Cache is its own tier (Redis/Memcached on a separate host), so it is not
  // added to the application tier. Counting it in both places inflated total
  // RAM and hid the real per-server requirement.
  const appRawGb = Math.max(0, input.baseAppMemoryGb) + requestMemoryGb + agentGb + osGb;
  const appAtTargetGb = appRawGb / memTarget;

  // Report the application tier at 0.1 GB precision so real differences (for
  // example the larger Windows baseline) stay visible. Only the purchase size
  // exposed as `appServerRamGb` is rounded up to a whole GB.
  const tiers: TierMemory[] = [
    { tier: "web", ramGb: 0.5, note: "Reverse proxy / TLS termination" },
    { tier: "application", ramGb: round(appAtTargetGb, 1), note: "App runtime, request buffers, agents" },
    { tier: "cache", ramGb: Math.max(1, Math.ceil(cacheGb)), note: "Redis / Memcached" },
    { tier: "monitoring", ramGb: Math.max(0.5, round(agentGb * 2, 1)), note: "Metrics + log collection" },
  ];

  const totalRamGb = tiers.reduce((sum, t) => sum + t.ramGb, 0);

  steps.push({
    label: "In-flight requests (Little's Law)",
    formula: `peak RPS × response time = ${n(input.peakRps)} × ${n(input.avgResponseMs, 0)} ms`,
    result: `${n(inFlightRequests)} requests`,
  });
  steps.push({
    label: "Concurrent request memory",
    formula: `in-flight × ${n(input.memoryPerInFlightRequestMb, 1)} MB ÷ 1,024`,
    result: `${n(requestMemoryGb)} GB`,
  });
  steps.push({
    label: "Cache allocation",
    formula: input.cacheGb > 0 ? "user-provided" : `clamp(concurrent × 1 MB, 0.5, 16) = ${n(input.peakConcurrentUsers, 0)}`,
    result: `${n(cacheGb)} GB`,
  });
  steps.push({
    label: "Application RAM at target",
    formula: `(base ${n(input.baseAppMemoryGb, 1)} + requests ${n(requestMemoryGb)} + agents ${n(agentGb)} + OS ${n(osGb)}) ÷ ${n(memTarget, 2)}`,
    result: `${n(appAtTargetGb)} GB`,
  });
  steps.push({
    label: "Total RAM across tiers",
    formula: tiers.map((t) => `${t.tier} ${n(t.ramGb, 1)}`).join(" + "),
    result: `${n(totalRamGb, 1)} GB`,
  });

  assumptions.push({
    label: "Memory per in-flight request",
    value: `${n(input.memoryPerInFlightRequestMb, 1)} MB`,
    risk: "Medium",
    note: "JSON APIs are usually 2–8 MB. Streaming, image processing and large exports can be an order of magnitude higher.",
  });
  assumptions.push({
    label: "Operating system overhead",
    value: `${n(osGb, 1)} GB`,
    risk: "Low",
    note: "Windows Server carries a larger baseline than a minimal Linux image.",
  });

  if (inFlightRequests > 1_000) {
    warnings.push("Over 1,000 in-flight requests: bound the connection pool and add request timeouts before scaling RAM.");
  }
  if (cacheGb > 16) {
    warnings.push("Cache above 16 GB: split cache into its own cluster rather than growing the application server.");
  }

  return {
    inFlightRequests: round(inFlightRequests, 2),
    tiers,
    totalRamGb: round(totalRamGb, 1),
    appServerRamGb: Math.ceil(appAtTargetGb),
    steps,
    assumptions,
    warnings,
  };
}
