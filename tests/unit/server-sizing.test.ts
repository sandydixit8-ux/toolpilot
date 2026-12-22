import { describe, it, expect } from "vitest";
import {
  computeSizing,
  defaultSizingInput,
  normalizeInput,
  validateInput,
  DEFAULT_CPU_MS,
  PROVIDER_MULTIPLIER,
  STANDARD_RAM_GB,
} from "@/lib/server-sizing/engine";
import { SizingValidationError } from "@/lib/server-sizing/types";

const base = () => defaultSizingInput();

describe("defaults & normalization", () => {
  it("produces a complete result for the default input", () => {
    const r = computeSizing();
    expect(r.traffic.concurrentUsers).toBeGreaterThan(0);
    expect(r.compute.instanceCount).toBeGreaterThanOrEqual(1);
    expect(r.cost.totalMonthly).toBeGreaterThan(0);
  });

  it("echoes the normalized input back", () => {
    const r = computeSizing({ appName: "Test App" });
    expect(r.input.appName).toBe("Test App");
  });

  it("fills missing fields with defaults", () => {
    const { input } = normalizeInput({ dau: 100 });
    expect(input.dau).toBe(100);
    expect(input.requestsPerUserPerMin).toBe(base().requestsPerUserPerMin);
  });

  it("coerces numeric strings", () => {
    const { input } = normalizeInput({ dau: "250" as unknown as number });
    expect(input.dau).toBe(250);
  });

  it("replaces non-numeric values with defaults and warns", () => {
    const { input, warnings } = normalizeInput({ dau: "abc" as unknown as number });
    expect(input.dau).toBe(base().dau);
    expect(warnings.some((w) => w.includes("dau"))).toBe(true);
  });

  it("clamps values below a hard minimum", () => {
    const { input, warnings } = normalizeInput({ cpuUtilTarget: 1 });
    expect(input.cpuUtilTarget).toBe(10);
    expect(warnings.length).toBeGreaterThan(0);
  });

  it("clamps values above a hard maximum", () => {
    const { input } = normalizeInput({ peakTrafficMultiplier: 999 });
    expect(input.peakTrafficMultiplier).toBe(100);
  });

  it("clamps negative counts to zero", () => {
    const { input } = normalizeInput({ registeredUsers: -50 });
    expect(input.registeredUsers).toBe(0);
  });

  it("keeps peak concurrency percentage within 1..100", () => {
    expect(normalizeInput({ peakConcurrentPercent: 0 }).input.peakConcurrentPercent).toBeGreaterThanOrEqual(0.01);
    expect(normalizeInput({ peakConcurrentPercent: 500 }).input.peakConcurrentPercent).toBe(100);
  });
});

describe("validation", () => {
  it("accepts a valid default input", () => {
    expect(validateInput(base())).toEqual([]);
  });

  it("rejects an empty application name", () => {
    expect(validateInput({ ...base(), appName: "  " })).toContain("Application name is required.");
  });

  it("rejects zero daily active users", () => {
    expect(validateInput({ ...base(), dau: 0 }).length).toBeGreaterThan(0);
  });

  it("rejects a zero request rate", () => {
    expect(validateInput({ ...base(), requestsPerUserPerMin: 0 }).length).toBeGreaterThan(0);
  });

  it("rejects an out-of-range CPU target", () => {
    expect(validateInput({ ...base(), cpuUtilTarget: 99 }).length).toBeGreaterThan(0);
  });

  it("rejects an out-of-range memory target", () => {
    expect(validateInput({ ...base(), memUtilTarget: 5 }).length).toBeGreaterThan(0);
  });

  it("rejects an impossible availability target", () => {
    expect(validateInput({ ...base(), availabilityTarget: 100 }).length).toBeGreaterThan(0);
  });

  it("rejects an out-of-range read ratio", () => {
    expect(validateInput({ ...base(), readWriteRatio: 120 }).length).toBeGreaterThan(0);
  });

  it("exposes a typed validation error class", () => {
    const err = new SizingValidationError("dau", "bad");
    expect(err).toBeInstanceOf(Error);
    expect(err.field).toBe("dau");
  });
});

describe("traffic", () => {
  it("estimates concurrent users from DAU and percentage", () => {
    const r = computeSizing({ dau: 1000, peakConcurrentPercent: 10, peakConcurrentUsers: 0 });
    expect(r.traffic.concurrentUsers).toBe(100);
  });

  it("uses an explicit peak concurrency when provided", () => {
    const r = computeSizing({ dau: 1000, peakConcurrentPercent: 10, peakConcurrentUsers: 250 });
    expect(r.traffic.concurrentUsers).toBe(250);
  });

  it("never returns zero concurrent users", () => {
    const r = computeSizing({ dau: 1, peakConcurrentPercent: 0.01, peakConcurrentUsers: 0 });
    expect(r.traffic.concurrentUsers).toBeGreaterThanOrEqual(1);
  });

  it("computes daily requests from DAU, rate and session length", () => {
    const r = computeSizing({ dau: 500, requestsPerUserPerMin: 2, avgSessionDurationMin: 10 });
    expect(r.traffic.requestsPerDay).toBe(10_000);
  });

  it("computes average RPS as daily requests over 86,400", () => {
    const r = computeSizing({ dau: 864, requestsPerUserPerMin: 1, avgSessionDurationMin: 100 });
    expect(r.traffic.avgRps).toBeCloseTo(1, 2);
  });

  it("computes peak RPS from concurrency, rate and burst", () => {
    const r = computeSizing({
      peakConcurrentUsers: 60,
      requestsPerUserPerMin: 60,
      peakTrafficMultiplier: 2,
    });
    expect(r.traffic.peakRps).toBeCloseTo(120, 1);
  });

  it("applies Little's Law for in-flight requests", () => {
    const r = computeSizing({
      peakConcurrentUsers: 50,
      requestsPerUserPerMin: 60,
      peakTrafficMultiplier: 1,
      avgApiResponseMs: 1000,
    });
    // 50 rps * 1s = 50 in flight
    expect(r.traffic.inFlightRequests).toBeCloseTo(50, 1);
  });

  it("increases peak RPS when DAU doubles", () => {
    const a = computeSizing({ dau: 500 });
    const b = computeSizing({ dau: 1000 });
    expect(b.traffic.peakRps).toBeGreaterThan(a.traffic.peakRps);
  });

  it("projects year-3 peak RPS using the growth rate", () => {
    const r = computeSizing({ annualGrowthPercent: 100, peakConcurrentUsers: 100 });
    // 100% growth over 3 years = 8x
    expect(r.traffic.projectedPeakRps).toBeCloseTo(r.traffic.peakRps * 8, 0);
  });

  it("keeps the projection equal to peak RPS at zero growth", () => {
    const r = computeSizing({ annualGrowthPercent: 0 });
    expect(r.traffic.projectedPeakRps).toBeCloseTo(r.traffic.peakRps, 2);
  });

  it("warns when growth outpaces the CPU headroom", () => {
    const r = computeSizing({ annualGrowthPercent: 200 });
    expect(r.warnings.some((w) => w.includes("annual growth"))).toBe(true);
  });

  it("does not warn about growth when growth is zero", () => {
    const r = computeSizing({ annualGrowthPercent: 0 });
    expect(r.warnings.some((w) => w.includes("annual growth"))).toBe(false);
  });
});

describe("compute sizing", () => {
  it("derives CPU seconds from CPU milliseconds", () => {
    const r = computeSizing({ cpuMsPerRequest: 80 });
    expect(r.compute.cpuSecondsPerRequest).toBeCloseTo(0.08, 4);
  });

  it("increases CPU cores with heavier requests", () => {
    const light = computeSizing({ cpuMsPerRequest: 10, dau: 100_000, peakConcurrentUsers: 5000 });
    const heavy = computeSizing({ cpuMsPerRequest: 200, dau: 100_000, peakConcurrentUsers: 5000 });
    expect(heavy.compute.totalCpuCores).toBeGreaterThan(light.compute.totalCpuCores);
  });

  it("never reports fewer than one CPU core", () => {
    const r = computeSizing({ dau: 1, peakConcurrentUsers: 1, requestsPerUserPerMin: 0.01 });
    expect(r.compute.totalCpuCores).toBeGreaterThanOrEqual(1);
  });

  it("adds 30% CPU headroom on top of the raw requirement", () => {
    const r = computeSizing({ dau: 50_000, peakConcurrentUsers: 5000, cpuMsPerRequest: 100 });
    expect(r.compute.totalCpuCores).toBe(Math.ceil(r.compute.rawCpuCores * 1.3));
  });

  it("reserves more RAM on Windows than Linux", () => {
    const linux = computeSizing({ os: "linux", memUtilTarget: 95 });
    const windows = computeSizing({ os: "windows", memUtilTarget: 95 });
    expect(windows.compute.totalRamGb).toBeGreaterThanOrEqual(linux.compute.totalRamGb);
  });

  it("never reports less than 2 GB of RAM", () => {
    expect(computeSizing({ dau: 1 }).compute.totalRamGb).toBeGreaterThanOrEqual(2);
  });

  it("forces at least two instances for 99.9% availability", () => {
    const r = computeSizing({ dau: 10, availabilityTarget: 99.9 });
    expect(r.compute.instanceCount).toBeGreaterThanOrEqual(2);
  });

  it("forces at least three instances for 99.99% availability", () => {
    const r = computeSizing({ dau: 10, availabilityTarget: 99.99 });
    expect(r.compute.instanceCount).toBeGreaterThanOrEqual(3);
  });

  it("allows a single instance below 99.9% availability", () => {
    const r = computeSizing({ dau: 10, availabilityTarget: 95 });
    expect(r.compute.instanceCount).toBe(1);
  });

  it("uses only standard instance RAM sizes", () => {
    const r = computeSizing({ dau: 50_000, peakConcurrentUsers: 5000 });
    expect(STANDARD_RAM_GB).toContain(r.compute.ramPerInstanceGb);
  });

  it("provisions at least the required total RAM", () => {
    const r = computeSizing({ dau: 200_000, peakConcurrentUsers: 20_000, avgApiResponseMs: 800 });
    expect(r.compute.totalProvisionedRamGb).toBeGreaterThanOrEqual(r.compute.totalRamGb);
  });

  it("computes total vCPU as instances times vCPU per instance", () => {
    const r = computeSizing({ dau: 100_000, peakConcurrentUsers: 10_000 });
    expect(r.compute.totalVCpu).toBe(r.compute.instanceCount * r.compute.vCpuPerInstance);
  });

  it("scales instance count with load", () => {
    const small = computeSizing({ dau: 1000, peakConcurrentUsers: 100 });
    const large = computeSizing({ dau: 1_000_000, peakConcurrentUsers: 100_000 });
    expect(large.compute.instanceCount).toBeGreaterThan(small.compute.instanceCount);
  });
});

describe("storage", () => {
  it("grows the database by 365 days of data", () => {
    const r = computeSizing({ initialDbSizeGb: 10, dailyDataGrowthGb: 1 });
    expect(r.storage.dbStorageGb).toBeCloseTo(375, 1);
  });

  it("computes file storage from size, count and retention", () => {
    const r = computeSizing({ avgFileUploadSizeMb: 5, fileUploadsPerDay: 200, retentionDays: 100 });
    // 5 * 200 * 100 / 1024 = 97.65625
    expect(r.storage.fileStorageGb).toBeCloseTo(97.66, 1);
  });

  it("returns zero file storage when there are no uploads", () => {
    const r = computeSizing({ fileUploadsPerDay: 0 });
    expect(r.storage.fileStorageGb).toBe(0);
  });

  it("scales log storage with retention days", () => {
    const a = computeSizing({ logRetentionDays: 30 });
    const b = computeSizing({ logRetentionDays: 60 });
    expect(b.storage.logStorageGb).toBeCloseTo(a.storage.logStorageGb * 2, 1);
  });

  it("keeps more backups when running hourly than monthly", () => {
    const hourly = computeSizing({ backupFrequency: "hourly" });
    const monthly = computeSizing({ backupFrequency: "monthly" });
    expect(hourly.storage.backupStorageGb).toBeGreaterThan(monthly.storage.backupStorageGb);
  });

  it("adds a 30% growth buffer on data", () => {
    const r = computeSizing();
    const data = r.storage.dbStorageGb + r.storage.fileStorageGb;
    expect(r.storage.growthBufferGb).toBeCloseTo(data * 0.3, 1);
  });

  it("total storage equals the sum of its parts", () => {
    const r = computeSizing();
    const sum =
      r.storage.dbStorageGb +
      r.storage.fileStorageGb +
      r.storage.logStorageGb +
      r.storage.backupStorageGb +
      r.storage.growthBufferGb;
    expect(r.storage.totalStorageGb).toBeCloseTo(sum, 1);
  });

  it("projects more storage at year three than year one", () => {
    const r = computeSizing({ dailyDataGrowthGb: 0.5 });
    expect(r.storage.storage3YearGb).toBeGreaterThan(r.storage.totalStorageGb);
  });

  it("handles zero database growth", () => {
    const r = computeSizing({ initialDbSizeGb: 0, dailyDataGrowthGb: 0 });
    expect(r.storage.dbStorageGb).toBe(0);
  });
});

describe("bandwidth", () => {
  it("computes peak bandwidth in Mbps", () => {
    const r = computeSizing({
      peakConcurrentUsers: 100,
      requestsPerUserPerMin: 60,
      peakTrafficMultiplier: 1,
      avgResponsePayloadKb: 100,
      avgRequestPayloadKb: 0,
    });
    // 100 rps * 100 KB * 1024 bytes * 8 = 81.92 Mbps (1 KB = 1024 bytes)
    expect(r.bandwidth.bandwidthMbps).toBeCloseTo(81.92, 1);
  });

  it("falls back to page size when response payload is zero", () => {
    const r = computeSizing({ avgResponsePayloadKb: 0, avgPageSizeKb: 300 });
    expect(r.bandwidth.avgResponseKb).toBe(300);
  });

  it("converts Mbps to Gbps correctly", () => {
    const r = computeSizing({ peakConcurrentUsers: 5000, requestsPerUserPerMin: 60, avgResponsePayloadKb: 200 });
    expect(r.bandwidth.bandwidthGbps).toBeCloseTo(r.bandwidth.bandwidthMbps / 1000, 3);
  });

  it("increases monthly transfer with average load", () => {
    const a = computeSizing({ dau: 1000 });
    const b = computeSizing({ dau: 10_000 });
    expect(b.bandwidth.monthlyBandwidthGb).toBeGreaterThan(a.bandwidth.monthlyBandwidthGb);
  });
});

describe("database", () => {
  it("never sizes the database below 2 vCPU / 2 GB", () => {
    const r = computeSizing({ dau: 1 });
    expect(r.database.dbCpuCores).toBeGreaterThanOrEqual(2);
    expect(r.database.dbRamGb).toBeGreaterThanOrEqual(2);
  });

  it("clamps the connection pool to at most 500", () => {
    const r = computeSizing({ dau: 1_000_000, peakConcurrentUsers: 500_000, avgApiResponseMs: 5000 });
    expect(r.database.dbConnections).toBeLessThanOrEqual(500);
  });

  it("keeps at least 20 connections", () => {
    expect(computeSizing({ dau: 1 }).database.dbConnections).toBeGreaterThanOrEqual(20);
  });

  it("adds replicas for read-heavy, high-traffic workloads", () => {
    const r = computeSizing({ readWriteRatio: 95, dau: 500_000, peakConcurrentUsers: 50_000 });
    expect(r.database.readReplicas).toBeGreaterThanOrEqual(1);
  });

  it("uses no replicas for a tiny read-light workload", () => {
    const r = computeSizing({ readWriteRatio: 30, dau: 10, peakConcurrentUsers: 1 });
    expect(r.database.readReplicas).toBe(0);
  });
});

describe("cost", () => {
  it("returns a positive monthly total", () => {
    expect(computeSizing().cost.totalMonthly).toBeGreaterThan(0);
  });

  it("annual cost is twelve times monthly", () => {
    const r = computeSizing();
    expect(r.cost.annual).toBeCloseTo(r.cost.totalMonthly * 12, 0);
  });

  it("keeps the planning range around the point estimate", () => {
    const r = computeSizing();
    expect(r.cost.lowMonthly).toBeLessThan(r.cost.totalMonthly);
    expect(r.cost.highMonthly).toBeGreaterThan(r.cost.totalMonthly);
  });

  it("cost equals the sum of its line items", () => {
    const c = computeSizing().cost;
    const sum =
      c.compute + c.database + c.storage + c.bandwidth + c.loadBalancer + c.monitoring + c.backup;
    expect(c.totalMonthly).toBeCloseTo(sum, 0);
  });

  it("is cheaper on Oracle than AWS for the same workload", () => {
    const aws = computeSizing({ cloudProvider: "aws" });
    const oracle = computeSizing({ cloudProvider: "oracle" });
    expect(oracle.cost.totalMonthly).toBeLessThan(aws.cost.totalMonthly);
  });

  it("is more expensive in a premium region", () => {
    const cheap = computeSizing({ region: "ap-south-1" });
    const premium = computeSizing({ region: "ap-northeast-1" });
    expect(premium.cost.totalMonthly).toBeGreaterThan(cheap.cost.totalMonthly);
  });

  it("exposes provider multipliers for every provider", () => {
    expect(Object.keys(PROVIDER_MULTIPLIER)).toEqual(
      expect.arrayContaining(["aws", "azure", "gcp", "oracle", "onprem", "hybrid"])
    );
  });

  it("costs more as traffic grows", () => {
    const small = computeSizing({ dau: 100 });
    const big = computeSizing({ dau: 100_000, peakConcurrentUsers: 20_000 });
    expect(big.cost.totalMonthly).toBeGreaterThan(small.cost.totalMonthly);
  });
});

describe("resilience & reporting", () => {
  it("reports multi-instance HA when availability is high", () => {
    const r = computeSizing({ availabilityTarget: 99.9 });
    expect(r.haConfig).toMatch(/High availability/i);
  });

  it("reports no redundancy for a single instance", () => {
    const r = computeSizing({ availabilityTarget: 95, dau: 1 });
    expect(r.haConfig).toMatch(/Single instance/i);
  });

  it("maps RPO to the backup frequency", () => {
    expect(computeSizing({ backupFrequency: "hourly" }).rpo).toBe("1 hour");
    expect(computeSizing({ backupFrequency: "daily" }).rpo).toBe("24 hours");
    expect(computeSizing({ backupFrequency: "weekly" }).rpo).toBe("7 days");
    expect(computeSizing({ backupFrequency: "monthly" }).rpo).toBe("30 days");
  });

  it("tightens RTO as the availability target rises", () => {
    expect(computeSizing({ availabilityTarget: 99.99 }).rto).toMatch(/15 minutes/);
    expect(computeSizing({ availabilityTarget: 95 }).rto).toMatch(/hours/);
  });

  it("includes an application tier node sized to the instance count", () => {
    const r = computeSizing({ dau: 100_000, peakConcurrentUsers: 10_000 });
    const app = r.architecture.find((n) => n.id === "app");
    expect(app?.label).toContain(String(r.compute.instanceCount));
  });

  it("uses a serverless node for serverless architectures", () => {
    const r = computeSizing({ architecture: "serverless" });
    expect(r.architecture.some((n) => n.id === "functions")).toBe(true);
  });

  it("documents every calculation step with a formula", () => {
    const r = computeSizing();
    expect(r.steps.length).toBeGreaterThanOrEqual(10);
    expect(r.steps.every((s) => s.formula.length > 0 && s.result.length > 0)).toBe(true);
  });

  it("covers traffic, compute, storage, bandwidth and database groups", () => {
    const groups = new Set(computeSizing().steps.map((s) => s.group));
    for (const expected of ["Traffic", "Compute", "Storage", "Bandwidth", "Database"]) {
      expect(groups.has(expected)).toBe(true);
    }
  });

  it("lists assumptions with risk levels", () => {
    const r = computeSizing();
    expect(r.assumptions.length).toBeGreaterThanOrEqual(5);
    expect(r.assumptions.every((a) => ["Low", "Medium", "High"].includes(a.risk))).toBe(true);
  });

  it("warns when DAU exceeds registered users", () => {
    const r = computeSizing({ registeredUsers: 100, dau: 500 });
    expect(r.warnings.some((w) => w.includes("registered users"))).toBe(true);
  });

  it("warns when peak concurrency exceeds DAU", () => {
    const r = computeSizing({ dau: 100, peakConcurrentUsers: 500 });
    expect(r.warnings.some((w) => w.includes("Peak concurrent users"))).toBe(true);
  });

  it("produces an ISO timestamp", () => {
    const r = computeSizing();
    expect(Number.isNaN(Date.parse(r.generatedAt))).toBe(false);
  });

  it("is deterministic for identical input", () => {
    const input = { dau: 1234, peakConcurrentUsers: 99 };
    const a = computeSizing(input);
    const b = computeSizing(input);
    expect({ ...a, generatedAt: "" }).toEqual({ ...b, generatedAt: "" });
  });

  it("never emits NaN in the numeric result", () => {
    const r = computeSizing();
    const numbers = [
      r.traffic.concurrentUsers, r.traffic.avgRps, r.traffic.peakRps, r.traffic.inFlightRequests,
      r.compute.totalCpuCores, r.compute.totalRamGb, r.compute.instanceCount,
      r.storage.totalStorageGb, r.storage.storage3YearGb,
      r.bandwidth.bandwidthMbps, r.bandwidth.monthlyBandwidthGb,
      r.database.dbCpuCores, r.database.dbRamGb, r.database.dbConnections,
      r.cost.totalMonthly, r.cost.annual,
    ];
    expect(numbers.every((n) => Number.isFinite(n))).toBe(true);
  });

  it("handles a single-user application without crashing", () => {
    const r = computeSizing({ dau: 1, registeredUsers: 1, mau: 1, peakConcurrentUsers: 1 });
    expect(r.compute.instanceCount).toBeGreaterThanOrEqual(1);
    expect(r.cost.totalMonthly).toBeGreaterThan(0);
  });

  it("survives extreme but allowed inputs", () => {
    const r = computeSizing({
      dau: 1_000_000_000,
      peakConcurrentUsers: 100_000_000,
      requestsPerUserPerMin: 10_000,
      peakTrafficMultiplier: 100,
      avgApiResponseMs: 120_000,
      cpuMsPerRequest: 60_000,
    });
    expect(Number.isFinite(r.cost.totalMonthly)).toBe(true);
    expect(r.compute.instanceCount).toBeGreaterThan(0);
  });

  it("uses AI-tuned CPU defaults that differ from plain web apps", () => {
    expect(DEFAULT_CPU_MS.ai).toBeGreaterThan(DEFAULT_CPU_MS.web);
  });

  it("keeps the AI CPU default higher than an API default", () => {
    expect(DEFAULT_CPU_MS.ai).toBeGreaterThan(DEFAULT_CPU_MS.api);
  });
});
