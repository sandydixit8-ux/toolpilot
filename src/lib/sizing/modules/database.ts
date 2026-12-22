import type { DatabaseEngine, DatabaseInput, DatabaseOutput, HaMode } from "../types";
import { clamp, n, round } from "../utils";

interface EngineProfile {
  rpsPerCore: number;
  connectionsPerRps: number;
  ramOverheadGb: number;
  defaultHotDataPercent: number;
  note: string;
}

/**
 * Per-engine starting points. These are conservative planning constants, not
 * benchmarks: they exist so database sizing is not a copy of app-server math.
 * Replace with measured values from your own load test when available.
 */
export const ENGINE_PROFILES: Record<DatabaseEngine, EngineProfile> = {
  postgresql: { rpsPerCore: 400, connectionsPerRps: 3, ramOverheadGb: 2, defaultHotDataPercent: 20, note: "MVCC; keep the hot working set in shared buffers." },
  mysql: { rpsPerCore: 500, connectionsPerRps: 2.5, ramOverheadGb: 2, defaultHotDataPercent: 20, note: "InnoDB buffer pool should hold the hot set." },
  mssql: { rpsPerCore: 300, connectionsPerRps: 3, ramOverheadGb: 4, defaultHotDataPercent: 25, note: "Licensing is per core; memory is the main tuning lever." },
  oracle: { rpsPerCore: 350, connectionsPerRps: 3, ramOverheadGb: 4, defaultHotDataPercent: 25, note: "SGA/PGA split matters more than raw core count." },
  mongodb: { rpsPerCore: 450, connectionsPerRps: 2, ramOverheadGb: 2, defaultHotDataPercent: 30, note: "WiredTiger cache wants the working set resident." },
  redis: { rpsPerCore: 5_000, connectionsPerRps: 1, ramOverheadGb: 1, defaultHotDataPercent: 100, note: "In-memory: RAM is the dataset, not a cache of it." },
  elasticsearch: { rpsPerCore: 150, connectionsPerRps: 1.5, ramOverheadGb: 4, defaultHotDataPercent: 30, note: "Heap should stay near half of RAM; the rest is filesystem cache." },
};

const REPLICAS_BY_HA: Record<HaMode, number> = {
  single: 0,
  "active-passive": 1,
  "active-active": 1,
  "n-plus-1": 1,
  "multi-az": 1,
  "multi-region": 2,
};

export function calculateDatabase(input: DatabaseInput): DatabaseOutput {
  const steps: DatabaseOutput["steps"] = [];
  const assumptions: DatabaseOutput["assumptions"] = [];
  const warnings: string[] = [];

  const profile = ENGINE_PROFILES[input.engine];
  const peakRps = Math.max(0, input.peakRps);
  const writeRps = clamp(input.writeRps, 0, peakRps);
  const readRps = Math.max(0, peakRps - writeRps);
  const hotPercent = input.hotDataPercent > 0 ? clamp(input.hotDataPercent, 1, 100) : profile.defaultHotDataPercent;

  const cpuCores = Math.max(2, Math.ceil(peakRps / profile.rpsPerCore) + 2);
  const workingSetGb = Math.max(0, input.totalDbGb) * (hotPercent / 100);
  const ramGb = Math.max(2, Math.ceil(workingSetGb + profile.ramOverheadGb));

  const inFlightQueries = peakRps * (Math.max(1, input.avgResponseMs) / 1000);
  const connections = clamp(Math.ceil(inFlightQueries * profile.connectionsPerRps) + 10, 20, 1_000);

  const iops = Math.ceil(
    readRps * Math.max(0.1, input.readIopsPerRequest) + writeRps * Math.max(0.1, input.writeIopsPerRequest)
  );
  const throughputMbps = ((readRps * 8 + writeRps * 16) * 1024 * 8) / 1e6;
  const replicas = REPLICAS_BY_HA[input.haMode] ?? 0;

  steps.push({
    label: "Database CPU",
    formula: `max(2, ceil(peak RPS ÷ ${n(profile.rpsPerCore, 0)}) + 2) = max(2, ceil(${n(peakRps)} ÷ ${n(profile.rpsPerCore, 0)}) + 2)`,
    result: `${cpuCores} vCPU`,
  });
  steps.push({
    label: "Database RAM",
    formula: `hot set = ${n(input.totalDbGb)} GB × ${n(hotPercent, 0)}% + ${n(profile.ramOverheadGb, 1)} GB overhead`,
    result: `${ramGb} GB`,
  });
  steps.push({
    label: "Connection pool",
    formula: `in-flight queries × ${n(profile.connectionsPerRps, 1)} + 10, clamped 20–1,000`,
    result: `${connections} connections`,
  });
  steps.push({
    label: "IOPS",
    formula: `reads ${n(readRps)} × ${n(input.readIopsPerRequest, 1)} + writes ${n(writeRps)} × ${n(input.writeIopsPerRequest, 1)}`,
    result: `${iops} IOPS`,
  });
  steps.push({
    label: "Throughput",
    formula: `(reads × 8 KB + writes × 16 KB) × 8`,
    result: `${n(throughputMbps)} Mbps`,
  });
  steps.push({
    label: "Replicas",
    formula: `HA mode "${input.haMode}"`,
    result: `${replicas} replica(s)`,
  });

  assumptions.push({
    label: "Engine planning constant",
    value: `${n(profile.rpsPerCore, 0)} RPS per core (${input.engine})`,
    risk: "High",
    note: `${profile.note} Replace this constant with a measured benchmark for your schema and query mix.`,
  });
  assumptions.push({
    label: "Hot working set",
    value: `${n(hotPercent, 0)}% of data`,
    risk: "Medium",
    note: "If the hot set is larger than RAM, latency is dominated by storage IOPS.",
  });

  if (input.engine === "redis" && input.totalDbGb > ramGb) {
    warnings.push("Redis dataset exceeds the sized RAM. Redis stores everything in memory, so size RAM to the dataset, not the hot set.");
  }
  if (iops > 20_000) {
    warnings.push("IOPS above 20,000: choose a provisioned-IOPS volume tier and verify it during a load test.");
  }

  return {
    cpuCores,
    ramGb,
    connections,
    iops,
    throughputMbps: round(throughputMbps),
    replicas,
    storageGb: round(input.totalDbGb),
    steps,
    assumptions,
    warnings,
  };
}
