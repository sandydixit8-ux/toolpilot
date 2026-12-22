import type { AssessmentInput, AssessmentResult, Assumption } from "./types";
import { n } from "./utils";
import { calculateConcurrency } from "./modules/concurrency";
import { calculateRps } from "./modules/rps";
import { calculateCpu } from "./modules/cpu";
import { calculateMemory } from "./modules/memory";
import { calculateStorage } from "./modules/storage";
import { calculateBandwidth } from "./modules/bandwidth";
import { calculateDatabase } from "./modules/database";
import { calculateHa } from "./modules/ha";
import { calculateDr } from "./modules/dr";
import { calculateEnvironments } from "./modules/environments";
import { calculateCost } from "./modules/pricing";
import { buildBoq } from "./modules/boq";

const dedupe = (items: string[]): string[] => [...new Set(items)];

const dedupeAssumptions = (items: Assumption[]): Assumption[] => {
  const seen = new Set<string>();
  const out: Assumption[] = [];
  for (const item of items) {
    const key = `${item.label}::${item.value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
};

/**
 * Runs the full assessment in dependency order:
 * concurrency → RPS → CPU/memory/storage/bandwidth/database → HA → DR →
 * environments → cost → BOQ.
 *
 * Every stage receives concrete numbers, never a hidden global.
 */
export function runAssessment(input: AssessmentInput): AssessmentResult {
  const concurrency = calculateConcurrency(input.concurrency);

  const rps = calculateRps({
    dau: input.concurrency.dau,
    avgSessionDurationMin: input.concurrency.avgSessionDurationMin,
    peakConcurrentUsers: concurrency.peakConcurrentUsers,
    ...input.rps,
  });

  const cpu = calculateCpu({
    peakRps: rps.peakRps,
    backgroundRps: rps.backgroundRps,
    ...input.cpu,
  });

  const memory = calculateMemory({
    peakRps: rps.peakRps,
    peakConcurrentUsers: concurrency.peakConcurrentUsers,
    ...input.memory,
  });

  const storage = calculateStorage({ ...input.storage, avgRps: rps.avgRps });

  const bandwidth = calculateBandwidth({
    peakRps: rps.peakRps,
    avgRps: rps.avgRps,
    backupGb: storage.backupGb,
    ...input.bandwidth,
  });

  const database = calculateDatabase({
    peakRps: rps.peakRps,
    writeRps: rps.writeRps,
    totalDbGb: storage.dbGb,
    ...input.database,
    // The overall HA mode is the single source of truth for replication.
    haMode: input.ha.mode,
  });

  const vCpuPerInstance = Math.max(1, input.vCpuPerInstance);
  const ramPerInstanceGb = Math.max(1, input.ramPerInstanceGb);
  const requiredInstances = Math.max(
    1,
    Math.ceil(cpu.requiredCores / vCpuPerInstance),
    Math.ceil(memory.appServerRamGb / ramPerInstanceGb)
  );

  const ha = calculateHa({ requiredInstances, ...input.ha });

  const dr = calculateDr({
    productionInstances: ha.totalInstances,
    productionStorageGb: storage.year1Gb,
    ...input.dr,
  });

  const environments = calculateEnvironments({
    productionInstances: ha.totalInstances,
    productionStorageGb: storage.year1Gb,
    allocations: input.environments,
  });

  const totalVCpu = ha.totalInstances * vCpuPerInstance;

  const cost = calculateCost({
    totalVCpu,
    dbRamGb: database.ramGb,
    storageGb: storage.year1Gb,
    monthlyTransferGb: bandwidth.monthlyTransferGb,
    backupGb: storage.backupGb,
    drInstances: dr.drInstances,
    ...input.pricing,
  });

  const boq = buildBoq({
    instanceCount: ha.totalInstances,
    vCpuPerInstance,
    ramPerInstanceGb,
    os: input.memory.os === "windows" ? "Windows Server" : "Linux",
    dbEngine: input.database.engine,
    dbCpuCores: database.cpuCores,
    dbRamGb: database.ramGb,
    dbReplicas: database.replicas,
    cacheGb: memory.tiers.find((t) => t.tier === "cache")?.ramGb ?? 1,
    storageGb: storage.year1Gb,
    backupGb: storage.backupGb,
    totalMbps: bandwidth.totalMbps,
    haMode: input.ha.mode,
    drInstances: dr.drInstances,
    provider: input.pricing.provider.toUpperCase(),
    region: input.pricing.region,
  });

  // Cross-checks that the per-module results cannot catch on their own.
  // `requiredInstances` already guarantees the *total* fleet can carry the
  // load, so the useful question is whether one instance is viable at all.
  const crossWarnings: string[] = [];
  const baselineRamGb =
    Math.max(0, input.memory.baseAppMemoryGb) +
    Math.max(0, input.memory.monitoringAgentMb) / 1024 +
    (input.memory.os === "windows" ? 1 : 0.5);
  if (ramPerInstanceGb < baselineRamGb) {
    crossWarnings.push(
      `A ${n(ramPerInstanceGb, 1)} GB instance cannot hold the ${n(baselineRamGb, 2)} GB application baseline (heap + OS + agents) before serving a single request. Increase RAM per instance.`
    );
  }
  if (ha.totalInstances > 20) {
    crossWarnings.push(
      `${ha.totalInstances} instances is a large fleet to operate. Consider a larger instance shape to reduce load-balancer fan-out and patch overhead.`
    );
  }
  if (ha.totalInstances * vCpuPerInstance > cpu.requiredCores * 1.5 && cpu.requiredCores > 2) {
    crossWarnings.push(
      `The fleet provides ${ha.totalInstances * vCpuPerInstance} vCPU against a requirement of ${cpu.requiredCores}. That is more than 1.5× the need, so a smaller instance shape or fewer instances may cut cost.`
    );
  }

  const warnings = dedupe([
    ...concurrency.warnings,
    ...rps.warnings,
    ...cpu.warnings,
    ...memory.warnings,
    ...storage.warnings,
    ...bandwidth.warnings,
    ...database.warnings,
    ...ha.warnings,
    ...dr.warnings,
    ...environments.warnings,
    ...cost.warnings,
    ...crossWarnings,
  ]);

  const assumptions = dedupeAssumptions([
    ...concurrency.assumptions,
    ...rps.assumptions,
    ...cpu.assumptions,
    ...memory.assumptions,
    ...storage.assumptions,
    ...bandwidth.assumptions,
    ...database.assumptions,
    ...ha.assumptions,
    ...dr.assumptions,
    ...environments.assumptions,
    ...cost.assumptions,
  ]);

  return {
    input,
    project: input.project,
    concurrency,
    rps,
    cpu,
    memory,
    storage,
    bandwidth,
    database,
    ha,
    dr,
    environments,
    cost,
    boq,
    warnings,
    assumptions,
    generatedAt: new Date().toISOString(),
  };
}
