import type { CpuInput, CpuOutput } from "../types";
import { clamp, n, round } from "../utils";

/**
 * Sizes CPU from peak request rate, CPU time per request, and explicit
 * overhead + safety margins. Response time is deliberately not used here:
 * waiting on the database is not CPU work.
 */
export function calculateCpu(input: CpuInput): CpuOutput {
  const steps: CpuOutput["steps"] = [];
  const assumptions: CpuOutput["assumptions"] = [];
  const warnings: string[] = [];

  const util = clamp(input.cpuUtilTargetPercent, 10, 95) / 100;
  const overhead = Math.max(0, input.overheadPercent) / 100;
  const safety = Math.max(0, input.safetyMarginPercent) / 100;
  const cpuSecondsPerRequest = Math.max(0.0001, input.cpuMsPerRequest) / 1000;

  const effectiveRps = Math.max(0, input.peakRps) + Math.max(0, input.backgroundRps);
  const rawCores = (effectiveRps * cpuSecondsPerRequest) / util;
  const coresWithOverhead = rawCores * (1 + overhead);
  const coresWithSafety = coresWithOverhead * (1 + safety);
  const requiredCores = Math.max(1, Math.ceil(coresWithSafety));

  steps.push({
    label: "CPU seconds per request",
    formula: `${n(input.cpuMsPerRequest, 2)} ms ÷ 1,000`,
    result: `${n(cpuSecondsPerRequest, 4)} s`,
  });
  steps.push({
    label: "Raw CPU cores",
    formula: `(peak + background RPS) × CPU s ÷ target = (${n(input.peakRps)} + ${n(input.backgroundRps, 3)}) × ${n(cpuSecondsPerRequest, 4)} ÷ ${n(util, 2)}`,
    result: `${n(rawCores)} cores`,
  });
  steps.push({
    label: "After overhead",
    formula: `raw × (1 + ${n(input.overheadPercent, 1)}%)`,
    result: `${n(coresWithOverhead)} cores`,
  });
  steps.push({
    label: "After safety margin",
    formula: `overhead cores × (1 + ${n(input.safetyMarginPercent, 1)}%)`,
    result: `${n(coresWithSafety)} cores`,
  });
  steps.push({
    label: "Required CPU cores",
    formula: `ceil(${n(coresWithSafety)})`,
    result: `${requiredCores} cores`,
  });

  assumptions.push({
    label: "CPU time per request",
    value: `${n(input.cpuMsPerRequest, 2)} ms`,
    risk: input.cpuMsPerRequest > 150 ? "High" : "Medium",
    note: "Measure this with a profiler under realistic load. It is the single largest driver of CPU cost.",
  });
  assumptions.push({
    label: "Runtime + OS overhead",
    value: `${n(input.overheadPercent, 1)}%`,
    risk: "Low",
    note: "Covers the OS, sidecars, log shippers and runtime housekeeping that do not appear in request timings.",
  });

  if (input.cpuUtilTargetPercent > 85) {
    warnings.push("A CPU utilization target above 85% leaves little room for garbage collection and deploys; 65–75% is safer.");
  }
  if (input.cpuMsPerRequest > 500) {
    warnings.push("CPU time above 500 ms per request suggests a blocking workload; move it to a queue or a worker tier.");
  }

  return {
    cpuSecondsPerRequest: round(cpuSecondsPerRequest, 4),
    rawCores: round(rawCores, 2),
    coresWithOverhead: round(coresWithOverhead, 2),
    requiredCores,
    utilizationHeadroomCores: round(requiredCores - rawCores, 2),
    steps,
    assumptions,
    warnings,
  };
}
