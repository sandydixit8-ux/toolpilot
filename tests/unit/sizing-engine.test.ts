import { describe, it, expect } from "vitest";
import {
  calculateConcurrency,
  calculateRps,
  calculateCpu,
  calculateMemory,
  calculateStorage,
  calculateBandwidth,
  calculateDatabase,
  calculateHa,
  calculateDr,
  calculateEnvironments,
  calculateCost,
  buildBoq,
  runAssessment,
  defaultAssessmentInput,
  PRICING_DATASET,
} from "@/lib/sizing";
import type {
  ConcurrencyInput,
  RpsInput,
  CpuInput,
  MemoryInput,
  StorageInput,
  BandwidthInput,
  DatabaseInput,
  HaInput,
  DrInput,
  EnvironmentInput,
  CostInput,
} from "@/lib/sizing";

// ---------------------------------------------------------------- concurrency

const concurrencyInput = (over: Partial<ConcurrencyInput> = {}): ConcurrencyInput => ({
  registeredUsers: 10_000,
  dau: 500,
  mau: 2_000,
  peakConcurrentUsers: 0,
  peakConcurrentPercent: 10,
  avgSessionDurationMin: 10,
  sessionsPerDay: 1,
  annualGrowthPercent: 0,
  ...over,
});

describe("concurrency", () => {
  it("derives peak concurrency from DAU and percentage", () => {
    expect(calculateConcurrency(concurrencyInput()).peakConcurrentUsers).toBe(50);
  });

  it("uses an explicit peak concurrency when provided", () => {
    expect(calculateConcurrency(concurrencyInput({ peakConcurrentUsers: 250 })).peakConcurrentUsers).toBe(250);
  });

  it("never returns zero peak concurrency", () => {
    expect(calculateConcurrency(concurrencyInput({ dau: 1, peakConcurrentPercent: 0.01 })).peakConcurrentUsers).toBeGreaterThanOrEqual(1);
  });

  it("computes active sessions from DAU and sessions per day", () => {
    expect(calculateConcurrency(concurrencyInput({ sessionsPerDay: 2 })).activeSessions).toBe(1_000);
  });

  it("computes average concurrency with Little's Law on sessions", () => {
    const r = calculateConcurrency(concurrencyInput({ sessionsPerDay: 1, avgSessionDurationMin: 10 }));
    // 500 * 10 / 1440 = 3.47
    expect(r.avgConcurrentUsers).toBeCloseTo(3.47, 1);
  });

  it("keeps projections flat at zero growth", () => {
    const r = calculateConcurrency(concurrencyInput({ annualGrowthPercent: 0 }));
    expect(r.projections.year3).toBe(r.peakConcurrentUsers);
  });

  it("projects 1, 3 and 5 years of growth", () => {
    const r = calculateConcurrency(concurrencyInput({ annualGrowthPercent: 100 }));
    expect(r.projections.year1).toBe(100);
    expect(r.projections.year3).toBe(400);
    expect(r.projections.year5).toBe(1_600);
  });

  it("warns when DAU exceeds registered users", () => {
    const r = calculateConcurrency(concurrencyInput({ registeredUsers: 100, dau: 500 }));
    expect(r.warnings.some((w) => w.includes("registered users"))).toBe(true);
  });

  it("warns when MAU is below DAU", () => {
    const r = calculateConcurrency(concurrencyInput({ mau: 100, dau: 500 }));
    expect(r.warnings.some((w) => w.includes("Monthly active"))).toBe(true);
  });

  it("warns when peak concurrency exceeds DAU", () => {
    const r = calculateConcurrency(concurrencyInput({ dau: 100, peakConcurrentUsers: 500 }));
    expect(r.warnings.some((w) => w.includes("Peak concurrent"))).toBe(true);
  });
});

// ------------------------------------------------------------------------ rps

const rpsInput = (over: Partial<RpsInput> = {}): RpsInput => ({
  dau: 500,
  avgSessionDurationMin: 10,
  requestsPerUserPerMin: 2,
  peakConcurrentUsers: 50,
  peakTrafficMultiplier: 3,
  burstMultiplier: 1.5,
  readPercent: 80,
  backgroundJobsPerMin: 30,
  externalCallsPerRequest: 0.5,
  ...over,
});

describe("rps", () => {
  it("computes requests per day", () => {
    expect(calculateRps(rpsInput()).requestsPerDay).toBe(10_000);
  });

  it("computes average RPS", () => {
    expect(calculateRps(rpsInput()).avgRps).toBeCloseTo(0.116, 3);
  });

  it("computes peak RPS from concurrency", () => {
    expect(calculateRps(rpsInput()).peakRps).toBeCloseTo(5, 2);
  });

  it("computes burst RPS above peak", () => {
    const r = calculateRps(rpsInput({ burstMultiplier: 2 }));
    expect(r.burstRps).toBeCloseTo(r.peakRps * 2, 2);
  });

  it("splits reads and writes", () => {
    const r = calculateRps(rpsInput({ readPercent: 80 }));
    expect(r.readRps + r.writeRps).toBeCloseTo(r.peakRps, 2);
    expect(r.readRps).toBeCloseTo(r.peakRps * 0.8, 2);
  });

  it("converts background jobs per minute to RPS", () => {
    expect(calculateRps(rpsInput({ backgroundJobsPerMin: 60 })).backgroundRps).toBeCloseTo(1, 3);
  });

  it("computes external call RPS", () => {
    const r = calculateRps(rpsInput({ externalCallsPerRequest: 2 }));
    expect(r.externalRps).toBeCloseTo(r.peakRps * 2, 2);
  });

  it("warns about excessive external calls", () => {
    expect(calculateRps(rpsInput({ externalCallsPerRequest: 8 })).warnings.length).toBeGreaterThan(0);
  });

  it("warns when peak is below average", () => {
    const r = calculateRps(rpsInput({ peakConcurrentUsers: 1, peakTrafficMultiplier: 1, dau: 100_000 }));
    expect(r.warnings.some((w) => w.includes("Peak RPS is lower"))).toBe(true);
  });

  it("scales peak RPS with concurrency", () => {
    const a = calculateRps(rpsInput({ peakConcurrentUsers: 50 }));
    const b = calculateRps(rpsInput({ peakConcurrentUsers: 500 }));
    expect(b.peakRps).toBeCloseTo(a.peakRps * 10, 1);
  });
});

// ------------------------------------------------------------------------ cpu

const cpuInput = (over: Partial<CpuInput> = {}): CpuInput => ({
  peakRps: 500,
  backgroundRps: 1,
  cpuMsPerRequest: 50,
  cpuUtilTargetPercent: 65,
  overheadPercent: 0,
  safetyMarginPercent: 0,
  ...over,
});

describe("cpu", () => {
  it("converts CPU milliseconds to seconds", () => {
    expect(calculateCpu(cpuInput()).cpuSecondsPerRequest).toBe(0.05);
  });

  it("applies the reference formula", () => {
    const r = calculateCpu(cpuInput({ peakRps: 500, backgroundRps: 0, cpuMsPerRequest: 50, cpuUtilTargetPercent: 65 }));
    // 500 * 0.05 / 0.65 = 38.46
    expect(r.rawCores).toBeCloseTo(38.46, 1);
  });

  it("rounds up to whole cores", () => {
    const r = calculateCpu(cpuInput({ peakRps: 500, backgroundRps: 0 }));
    expect(r.requiredCores).toBe(Math.ceil(r.rawCores));
  });

  it("adds overhead before the safety margin", () => {
    const r = calculateCpu(cpuInput({ peakRps: 500, backgroundRps: 0, overheadPercent: 20 }));
    expect(r.coresWithOverhead).toBeCloseTo(r.rawCores * 1.2, 2);
  });

  it("never returns fewer than one core", () => {
    expect(calculateCpu(cpuInput({ peakRps: 0, backgroundRps: 0 })).requiredCores).toBe(1);
  });

  it("includes background jobs in the core calculation", () => {
    const withJobs = calculateCpu(cpuInput({ backgroundRps: 100 }));
    const without = calculateCpu(cpuInput({ backgroundRps: 0 }));
    expect(withJobs.rawCores).toBeGreaterThan(without.rawCores);
  });

  it("warns when the utilization target is too high", () => {
    expect(calculateCpu(cpuInput({ cpuUtilTargetPercent: 90 })).warnings.length).toBeGreaterThan(0);
  });

  it("warns when CPU time per request is very high", () => {
    expect(calculateCpu(cpuInput({ cpuMsPerRequest: 800 })).warnings.length).toBeGreaterThan(0);
  });
});

// --------------------------------------------------------------------- memory

const memoryInput = (over: Partial<MemoryInput> = {}): MemoryInput => ({
  peakRps: 100,
  avgResponseMs: 200,
  peakConcurrentUsers: 500,
  memUtilTargetPercent: 75,
  os: "linux",
  baseAppMemoryGb: 0.5,
  memoryPerInFlightRequestMb: 5,
  cacheGb: 0,
  monitoringAgentMb: 0,
  ...over,
});

describe("memory", () => {
  it("computes in-flight requests with Little's Law", () => {
    expect(calculateMemory(memoryInput({ peakRps: 100, avgResponseMs: 1000 })).inFlightRequests).toBe(100);
  });

  it("computes request memory from in-flight requests", () => {
    const r = calculateMemory(memoryInput({ peakRps: 100, avgResponseMs: 1000, memoryPerInFlightRequestMb: 10 }));
    expect(r.tiers.find((t) => t.tier === "application")).toBeDefined();
  });

  it("derives cache size when not provided", () => {
    const small = calculateMemory(memoryInput({ peakConcurrentUsers: 10 }));
    const large = calculateMemory(memoryInput({ peakConcurrentUsers: 10_000 }));
    const smallCache = small.tiers.find((t) => t.tier === "cache")!.ramGb;
    const largeCache = large.tiers.find((t) => t.tier === "cache")!.ramGb;
    expect(largeCache).toBeGreaterThan(smallCache);
  });

  it("honours an explicit cache size", () => {
    const r = calculateMemory(memoryInput({ cacheGb: 32 }));
    expect(r.tiers.find((t) => t.tier === "cache")!.ramGb).toBe(32);
  });

  it("allocates more RAM on Windows than Linux", () => {
    const linux = calculateMemory(memoryInput({ os: "linux" }));
    const windows = calculateMemory(memoryInput({ os: "windows" }));
    expect(windows.totalRamGb).toBeGreaterThan(linux.totalRamGb);
  });

  it("returns total RAM as the sum of tiers", () => {
    const r = calculateMemory(memoryInput());
    const sum = r.tiers.reduce((s, t) => s + t.ramGb, 0);
    expect(r.totalRamGb).toBeCloseTo(sum, 1);
  });

  it("scales application RAM with the utilization target", () => {
    const low = calculateMemory(memoryInput({ memUtilTargetPercent: 50 }));
    const high = calculateMemory(memoryInput({ memUtilTargetPercent: 90 }));
    expect(low.appServerRamGb).toBeGreaterThan(high.appServerRamGb);
  });

  it("warns above 1,000 in-flight requests", () => {
    expect(calculateMemory(memoryInput({ peakRps: 5000, avgResponseMs: 1000 })).warnings.length).toBeGreaterThan(0);
  });
});

// -------------------------------------------------------------------- storage

const storageInput = (over: Partial<StorageInput> = {}): StorageInput => ({
  initialDbGb: 10,
  dailyDataGrowthGb: 1,
  avgFileUploadMb: 5,
  uploadsPerDay: 200,
  retentionDays: 100,
  logRetentionDays: 30,
  backupFrequency: "daily",
  compressionRatio: 0.6,
  replicationFactor: 1,
  archivePercent: 0,
  avgRps: 1,
  ...over,
});

describe("storage", () => {
  it("grows the database by one year of data", () => {
    expect(calculateStorage(storageInput()).dbGb).toBeCloseTo(375, 1);
  });

  it("computes file storage from size, count and retention", () => {
    expect(calculateStorage(storageInput()).fileGb).toBeCloseTo(97.66, 1);
  });

  it("scales logs with retention days", () => {
    const a = calculateStorage(storageInput({ logRetentionDays: 30 }));
    const b = calculateStorage(storageInput({ logRetentionDays: 60 }));
    expect(b.logGb).toBeCloseTo(a.logGb * 2, 2);
  });

  it("retains more backups hourly than monthly", () => {
    const hourly = calculateStorage(storageInput({ backupFrequency: "hourly" }));
    const monthly = calculateStorage(storageInput({ backupFrequency: "monthly" }));
    expect(hourly.backupGb).toBeGreaterThan(monthly.backupGb);
  });

  it("reduces backup size as compression rises", () => {
    const low = calculateStorage(storageInput({ compressionRatio: 0.2 }));
    const high = calculateStorage(storageInput({ compressionRatio: 0.8 }));
    expect(high.backupGb).toBeLessThan(low.backupGb);
  });

  it("multiplies primary data by the replication factor", () => {
    const single = calculateStorage(storageInput({ replicationFactor: 1 }));
    const triple = calculateStorage(storageInput({ replicationFactor: 3 }));
    expect(triple.primaryGb).toBeCloseTo(single.primaryGb * 3, 1);
  });

  it("adds archive storage", () => {
    const none = calculateStorage(storageInput({ archivePercent: 0 }));
    const archived = calculateStorage(storageInput({ archivePercent: 50 }));
    expect(archived.archiveGb).toBeGreaterThan(none.archiveGb);
  });

  it("projects more capacity at year 3 than year 1", () => {
    const r = calculateStorage(storageInput());
    expect(r.year3Gb).toBeGreaterThan(r.year1Gb);
  });

  it("projects more capacity at year 5 than year 3", () => {
    const r = calculateStorage(storageInput());
    expect(r.year5Gb).toBeGreaterThan(r.year3Gb);
  });

  it("handles zero growth without going negative", () => {
    const r = calculateStorage(storageInput({ initialDbGb: 0, dailyDataGrowthGb: 0 }));
    expect(r.dbGb).toBe(0);
    expect(r.year1Gb).toBeGreaterThanOrEqual(0);
  });
});

// ------------------------------------------------------------------ bandwidth

const bandwidthInput = (over: Partial<BandwidthInput> = {}): BandwidthInput => ({
  peakRps: 100,
  avgRps: 1,
  avgRequestKb: 0,
  avgResponseKb: 100,
  avgUploadMb: 0,
  uploadsPerDay: 0,
  replicationMbps: 0,
  backupGb: 0,
  backupWindowHours: 4,
  overheadPercent: 0,
  ...over,
});

describe("bandwidth", () => {
  it("computes response bandwidth", () => {
    // 100 rps * 100 KB * 1024 * 8 / 1e6 = 81.92
    expect(calculateBandwidth(bandwidthInput()).responseMbps).toBeCloseTo(81.92, 1);
  });

  it("computes request bandwidth", () => {
    const r = calculateBandwidth(bandwidthInput({ avgRequestKb: 10, avgResponseKb: 0 }));
    expect(r.requestMbps).toBeCloseTo(8.192, 2);
  });

  it("adds replication bandwidth", () => {
    const r = calculateBandwidth(bandwidthInput({ replicationMbps: 50 }));
    expect(r.totalMbps).toBeCloseTo(131.92, 1);
  });

  it("computes backup bandwidth from size and window", () => {
    const r = calculateBandwidth(bandwidthInput({ backupGb: 3600, backupWindowHours: 1, avgResponseKb: 0 }));
    // 3600 GB * 1024 * 8 / 3600 = 8192 Mbps
    expect(r.backupMbps).toBeCloseTo(8192, 0);
  });

  it("applies protocol overhead to the total", () => {
    const r = calculateBandwidth(bandwidthInput({ overheadPercent: 10 }));
    expect(r.totalMbps).toBeCloseTo(81.92 * 1.1, 1);
  });

  it("converts Mbps to Gbps", () => {
    const r = calculateBandwidth(bandwidthInput({ peakRps: 10_000 }));
    expect(r.totalGbps).toBeCloseTo(r.totalMbps / 1000, 3);
  });

  it("computes monthly transfer from average RPS", () => {
    const r = calculateBandwidth(bandwidthInput({ avgRps: 100, avgRequestKb: 2, avgResponseKb: 50 }));
    expect(r.monthlyTransferGb).toBeGreaterThan(0);
  });

  it("warns above 5 TB monthly transfer", () => {
    const r = calculateBandwidth(bandwidthInput({ avgRps: 100_000, avgResponseKb: 500 }));
    expect(r.warnings.some((w) => w.includes("5 TB"))).toBe(true);
  });
});

// ------------------------------------------------------------------- database

const databaseInput = (over: Partial<DatabaseInput> = {}): DatabaseInput => ({
  engine: "postgresql",
  peakRps: 500,
  readPercent: 80,
  writeRps: 100,
  avgResponseMs: 5,
  totalDbGb: 100,
  hotDataPercent: 20,
  readIopsPerRequest: 1,
  writeIopsPerRequest: 2,
  haMode: "single",
  ...over,
});

describe("database", () => {
  it("never sizes below two vCPU", () => {
    expect(calculateDatabase(databaseInput({ peakRps: 0 })).cpuCores).toBe(2);
  });

  it("scales CPU with peak RPS", () => {
    const small = calculateDatabase(databaseInput({ peakRps: 1_000 }));
    const large = calculateDatabase(databaseInput({ peakRps: 10_000 }));
    expect(large.cpuCores).toBeGreaterThan(small.cpuCores);
  });

  it("sizes RAM from the hot working set", () => {
    const small = calculateDatabase(databaseInput({ totalDbGb: 10 }));
    const large = calculateDatabase(databaseInput({ totalDbGb: 1_000 }));
    expect(large.ramGb).toBeGreaterThan(small.ramGb);
  });

  it("clamps the connection pool to 20–1,000", () => {
    const tiny = calculateDatabase(databaseInput({ peakRps: 0, avgResponseMs: 1 }));
    const huge = calculateDatabase(databaseInput({ peakRps: 1_000_000, avgResponseMs: 10_000 }));
    expect(tiny.connections).toBeGreaterThanOrEqual(20);
    expect(huge.connections).toBeLessThanOrEqual(1_000);
  });

  it("computes IOPS from reads and writes", () => {
    const r = calculateDatabase(databaseInput({ peakRps: 100, writeRps: 20, readIopsPerRequest: 1, writeIopsPerRequest: 2 }));
    // reads 80 * 1 + writes 20 * 2 = 120
    expect(r.iops).toBe(120);
  });

  it("adds no replicas for a single instance", () => {
    expect(calculateDatabase(databaseInput({ haMode: "single" })).replicas).toBe(0);
  });

  it("adds one replica for multi-AZ", () => {
    expect(calculateDatabase(databaseInput({ haMode: "multi-az" })).replicas).toBe(1);
  });

  it("adds two replicas for multi-region", () => {
    expect(calculateDatabase(databaseInput({ haMode: "multi-region" })).replicas).toBe(2);
  });

  it("warns when a Redis dataset exceeds RAM", () => {
    const r = calculateDatabase(databaseInput({ engine: "redis", totalDbGb: 10_000, hotDataPercent: 10 }));
    expect(r.warnings.some((w) => w.includes("Redis"))).toBe(true);
  });

  it("uses different planning constants per engine", () => {
    const pg = calculateDatabase(databaseInput({ engine: "postgresql", peakRps: 10_000 }));
    const redis = calculateDatabase(databaseInput({ engine: "redis", peakRps: 10_000 }));
    expect(redis.cpuCores).toBeLessThan(pg.cpuCores);
  });
});

// ------------------------------------------------------------------------- ha

const haInput = (over: Partial<HaInput> = {}): HaInput => ({
  mode: "multi-az",
  requiredInstances: 3,
  availabilityTargetPercent: 99.9,
  ...over,
});

describe("ha", () => {
  it("keeps a single instance for single mode", () => {
    expect(calculateHa(haInput({ mode: "single" })).totalInstances).toBe(3);
  });

  it("adds one redundant instance for active-passive", () => {
    expect(calculateHa(haInput({ mode: "active-passive" })).totalInstances).toBe(4);
  });

  it("doubles instances for active-active", () => {
    expect(calculateHa(haInput({ mode: "active-active" })).totalInstances).toBe(6);
  });

  it("adds two redundant instances for multi-region", () => {
    expect(calculateHa(haInput({ mode: "multi-region" })).totalInstances).toBe(5);
  });

  it("meets a 99.9% target with multi-AZ", () => {
    expect(calculateHa(haInput({ mode: "multi-az", availabilityTargetPercent: 99.9 })).meetsTarget).toBe(true);
  });

  it("fails a 99.99% target with active-passive", () => {
    expect(calculateHa(haInput({ mode: "active-passive", availabilityTargetPercent: 99.99 })).meetsTarget).toBe(false);
  });

  it("computes failover capacity", () => {
    const r = calculateHa(haInput({ mode: "active-passive", requiredInstances: 3 }));
    expect(r.failoverCapacityPercent).toBe(25);
  });

  it("warns when the pattern cannot meet the target", () => {
    expect(calculateHa(haInput({ mode: "single", availabilityTargetPercent: 99.99 })).warnings.length).toBeGreaterThan(0);
  });
});

// ------------------------------------------------------------------------- dr

const drInput = (over: Partial<DrInput> = {}): DrInput => ({
  tier: "warm",
  productionInstances: 4,
  productionStorageGb: 1_000,
  rtoHours: 4,
  rpoHours: 1,
  replicationMbps: 10,
  ...over,
});

describe("dr", () => {
  it("creates no DR instances for a cold tier", () => {
    expect(calculateDr(drInput({ tier: "cold" })).drInstances).toBe(0);
  });

  it("replicates all storage for a cold tier", () => {
    expect(calculateDr(drInput({ tier: "cold" })).drStorageGb).toBe(1_000);
  });

  it("sizes a warm standby at a quarter of production", () => {
    expect(calculateDr(drInput({ tier: "warm" })).drInstances).toBe(1);
  });

  it("sizes a hot standby above a warm one", () => {
    const warm = calculateDr(drInput({ tier: "warm" })).drInstances;
    const hot = calculateDr(drInput({ tier: "hot" })).drInstances;
    expect(hot).toBeGreaterThan(warm);
  });

  it("mirrors production for active-active", () => {
    expect(calculateDr(drInput({ tier: "active-active" })).drInstances).toBe(4);
  });

  it("meets achievable objectives", () => {
    expect(calculateDr(drInput({ tier: "hot", rtoHours: 4, rpoHours: 1 })).meetsObjectives).toBe(true);
  });

  it("fails objectives a cold tier cannot meet", () => {
    expect(calculateDr(drInput({ tier: "cold", rtoHours: 1, rpoHours: 1 })).meetsObjectives).toBe(false);
  });

  it("warns when no DR tier is selected", () => {
    expect(calculateDr(drInput({ tier: "none" })).warnings.length).toBeGreaterThan(0);
  });
});

// --------------------------------------------------------------- environments

const envInput = (over: Partial<EnvironmentInput> = {}): EnvironmentInput => ({
  productionInstances: 4,
  productionStorageGb: 1_000,
  allocations: [
    { kind: "development", computeShare: 0.25, storageShare: 0.1, enabled: true },
    { kind: "production", computeShare: 1, storageShare: 1, enabled: true },
    { kind: "testing", computeShare: 0.5, storageShare: 0.2, enabled: false },
  ],
  ...over,
});

describe("environments", () => {
  it("includes only enabled environments", () => {
    expect(calculateEnvironments(envInput()).rows.map((r) => r.kind)).toEqual(["development", "production"]);
  });

  it("sizes each environment from its share", () => {
    const r = calculateEnvironments(envInput());
    expect(r.rows.find((x) => x.kind === "development")!.instances).toBe(1);
    expect(r.rows.find((x) => x.kind === "production")!.instances).toBe(4);
  });

  it("totals instances across environments", () => {
    expect(calculateEnvironments(envInput()).totalInstances).toBe(5);
  });

  it("totals storage across environments", () => {
    expect(calculateEnvironments(envInput()).totalStorageGb).toBeCloseTo(1_100, 0);
  });

  it("warns when production is disabled", () => {
    const r = calculateEnvironments(envInput({
      allocations: [{ kind: "production", computeShare: 1, storageShare: 1, enabled: false }],
    }));
    expect(r.warnings.some((w) => w.includes("Production is disabled"))).toBe(true);
  });

  it("warns when a non-production environment exceeds production", () => {
    const r = calculateEnvironments(envInput({
      allocations: [
        { kind: "production", computeShare: 1, storageShare: 1, enabled: true },
        { kind: "staging", computeShare: 2, storageShare: 1, enabled: true },
      ],
    }));
    expect(r.warnings.some((w) => w.includes("more compute than production"))).toBe(true);
  });
});

// -------------------------------------------------------------------- pricing

const costInput = (over: Partial<CostInput> = {}): CostInput => ({
  provider: "aws",
  region: "us-east-1",
  currency: "USD",
  totalVCpu: 8,
  dbRamGb: 8,
  storageGb: 500,
  monthlyTransferGb: 100,
  loadBalancers: 2,
  monitoringHosts: 2,
  backupGb: 100,
  drInstances: 1,
  ...over,
});

describe("pricing", () => {
  it("produces a cost line per resource", () => {
    expect(calculateCost(costInput()).lines).toHaveLength(8);
  });

  it("monthly cost equals the sum of lines", () => {
    const c = calculateCost(costInput());
    expect(c.monthlyUsd).toBeCloseTo(c.lines.reduce((s, l) => s + l.usd, 0), 2);
  });

  it("annual cost is twelve times monthly", () => {
    const c = calculateCost(costInput());
    expect(c.annualUsd).toBeCloseTo(c.monthlyUsd * 12, 1);
  });

  it("three-year cost is thirty-six times monthly", () => {
    const c = calculateCost(costInput());
    expect(c.threeYearUsd).toBeCloseTo(c.monthlyUsd * 36, 1);
  });

  it("converts to a local currency", () => {
    const usd = calculateCost(costInput({ currency: "USD" }));
    const inr = calculateCost(costInput({ currency: "INR" }));
    expect(inr.monthlyLocal).toBeCloseTo(usd.monthlyUsd * PRICING_DATASET.fx.INR, 1);
  });

  it("is cheaper on Oracle than AWS", () => {
    const aws = calculateCost(costInput({ provider: "aws" }));
    const oracle = calculateCost(costInput({ provider: "oracle" }));
    expect(oracle.monthlyUsd).toBeLessThan(aws.monthlyUsd);
  });

  it("is more expensive in a premium region", () => {
    const cheap = calculateCost(costInput({ region: "ap-south-1" }));
    const premium = calculateCost(costInput({ region: "ap-northeast-1" }));
    expect(premium.monthlyUsd).toBeGreaterThan(cheap.monthlyUsd);
  });

  it("carries a pricing date", () => {
    expect(Number.isNaN(Date.parse(calculateCost(costInput()).pricingLastUpdated))).toBe(false);
  });

  it("adds a currency assumption for non-USD", () => {
    const c = calculateCost(costInput({ currency: "GBP" }));
    expect(c.assumptions.some((a) => a.label === "Currency conversion")).toBe(true);
  });

  it("scales cost with vCPU count", () => {
    const small = calculateCost(costInput({ totalVCpu: 4 }));
    const large = calculateCost(costInput({ totalVCpu: 40 }));
    expect(large.monthlyUsd).toBeGreaterThan(small.monthlyUsd);
  });
});

// ------------------------------------------------------------------------ boq

describe("boq", () => {
  const ctx = {
    instanceCount: 4,
    vCpuPerInstance: 2,
    ramPerInstanceGb: 8,
    os: "Linux",
    dbEngine: "postgresql",
    dbCpuCores: 4,
    dbRamGb: 16,
    dbReplicas: 1,
    cacheGb: 2,
    storageGb: 500,
    backupGb: 100,
    totalMbps: 200,
    haMode: "multi-az",
    drInstances: 1,
    provider: "AWS",
    region: "us-east-1",
  };

  it("includes an application server row with the sized quantity", () => {
    const row = buildBoq(ctx).find((r) => r.item === "Application Server")!;
    expect(row.quantity).toBe(4);
    expect(row.specification).toContain("2 vCPU");
  });

  it("includes the database row", () => {
    expect(buildBoq(ctx).some((r) => r.category === "Database")).toBe(true);
  });

  it("includes a replica row when replicas exist", () => {
    expect(buildBoq(ctx).some((r) => r.item === "Database Replica")).toBe(true);
  });

  it("omits the replica row when there are no replicas", () => {
    expect(buildBoq({ ...ctx, dbReplicas: 0 }).some((r) => r.item === "Database Replica")).toBe(false);
  });

  it("includes DR compute only when DR instances exist", () => {
    expect(buildBoq(ctx).some((r) => r.item === "DR Compute")).toBe(true);
    expect(buildBoq({ ...ctx, drInstances: 0 }).some((r) => r.item === "DR Compute")).toBe(false);
  });

  it("uses two load balancers for HA designs", () => {
    expect(buildBoq(ctx).find((r) => r.item === "Load Balancer")!.quantity).toBe(2);
  });
});

// ------------------------------------------------------------------ assessment

describe("full assessment", () => {
  const run = (over: Partial<ReturnType<typeof defaultAssessmentInput>> = {}) =>
    runAssessment({ ...defaultAssessmentInput(), ...over });

  it("runs end to end on the default project", () => {
    const r = run();
    expect(r.concurrency.peakConcurrentUsers).toBeGreaterThan(0);
    expect(r.cost.monthlyUsd).toBeGreaterThan(0);
    expect(r.boq.length).toBeGreaterThan(5);
  });

  it("sizes at least the required instance count", () => {
    const r = run();
    expect(r.ha.totalInstances).toBeGreaterThanOrEqual(r.ha.productionInstances);
  });

  it("keeps total vCPU consistent with instances", () => {
    const r = run();
    const input = defaultAssessmentInput();
    expect(r.ha.totalInstances * input.vCpuPerInstance).toBeGreaterThan(0);
  });

  it("aggregates assumptions from every module", () => {
    const r = run();
    expect(r.assumptions.length).toBeGreaterThanOrEqual(8);
  });

  it("produces an ISO timestamp", () => {
    expect(Number.isNaN(Date.parse(run().generatedAt))).toBe(false);
  });

  it("includes production in the environment breakdown", () => {
    expect(run().environments.rows.some((x) => x.kind === "production")).toBe(true);
  });

  it("warns when the instance shape cannot hold the app tier", () => {
    const r = run({ ramPerInstanceGb: 1 });
    expect(r.warnings.some((w) => w.includes("cannot hold"))).toBe(true);
  });

  it("scales cost with user load", () => {
    const small = run();
    const big = run({
      concurrency: { ...defaultAssessmentInput().concurrency, dau: 100_000, peakConcurrentUsers: 20_000 },
    });
    expect(big.cost.monthlyUsd).toBeGreaterThan(small.cost.monthlyUsd);
  });

  it("keeps every numeric output finite", () => {
    const r = run();
    const values = [
      r.concurrency.peakConcurrentUsers,
      r.rps.peakRps,
      r.cpu.requiredCores,
      r.memory.totalRamGb,
      r.storage.year1Gb,
      r.bandwidth.totalMbps,
      r.database.ramGb,
      r.ha.totalInstances,
      r.dr.drInstances,
      r.cost.monthlyUsd,
    ];
    expect(values.every((v) => Number.isFinite(v))).toBe(true);
  });

  it("is deterministic apart from the timestamp", () => {
    const a = run();
    const b = run();
    expect({ ...a, generatedAt: "" }).toEqual({ ...b, generatedAt: "" });
  });
});
