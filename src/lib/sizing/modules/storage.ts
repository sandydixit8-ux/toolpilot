import type { StorageInput, StorageOutput } from "../types";
import { clamp, n, round } from "../utils";

const BACKUPS_RETAINED: Record<StorageInput["backupFrequency"], number> = {
  hourly: 24,
  daily: 7,
  weekly: 4,
  monthly: 3,
};

const LOG_BYTES_PER_REQUEST = 1500;
const DAYS_PER_YEAR = 365;

/**
 * Projects storage for 1, 3 and 5 years across primary data, files, logs,
 * backups and archive. File storage reaches steady state at the retention
 * limit, so it does not grow linearly with time.
 */
export function calculateStorage(input: StorageInput): StorageOutput {
  const steps: StorageOutput["steps"] = [];
  const assumptions: StorageOutput["assumptions"] = [];
  const warnings: string[] = [];

  const compression = clamp(input.compressionRatio, 0, 0.95);
  const replication = Math.max(1, input.replicationFactor);
  const archiveShare = clamp(input.archivePercent, 0, 100) / 100;
  const retained = BACKUPS_RETAINED[input.backupFrequency] ?? 7;

  const dbGb = Math.max(0, input.initialDbGb) + Math.max(0, input.dailyDataGrowthGb) * DAYS_PER_YEAR;
  const fileGb =
    (Math.max(0, input.avgFileUploadMb) * Math.max(0, input.uploadsPerDay) * Math.max(1, input.retentionDays)) / 1024;
  const logGbPerDay = (Math.max(0, input.avgRps) * 86_400 * LOG_BYTES_PER_REQUEST) / 1e9;
  const logGb = logGbPerDay * Math.max(1, input.logRetentionDays);

  const data = dbGb + fileGb;
  const backupGb = data * (1 - compression) * retained;
  const archiveGb = data * archiveShare;
  const primaryGb = data * replication;

  const project = (years: number) => {
    const db = Math.max(0, input.initialDbGb) + Math.max(0, input.dailyDataGrowthGb) * DAYS_PER_YEAR * years;
    const d = db + fileGb;
    return d * replication + logGb + d * (1 - compression) * retained + d * archiveShare;
  };

  const year1Gb = primaryGb + logGb + backupGb + archiveGb;
  const year3Gb = project(3);
  const year5Gb = project(5);

  steps.push({
    label: "Database (year 1)",
    formula: `initial + growth × 365 = ${n(input.initialDbGb)} + ${n(input.dailyDataGrowthGb, 3)} × 365`,
    result: `${n(dbGb)} GB`,
  });
  steps.push({
    label: "File uploads at retention",
    formula: `size × uploads × retention ÷ 1,024 = ${n(input.avgFileUploadMb, 2)} × ${n(input.uploadsPerDay, 0)} × ${n(input.retentionDays, 0)} ÷ 1,024`,
    result: `${n(fileGb)} GB`,
  });
  steps.push({
    label: "Logs",
    formula: `${n(logGbPerDay, 3)} GB/day × ${n(input.logRetentionDays, 0)} days`,
    result: `${n(logGb)} GB`,
  });
  steps.push({
    label: "Backups",
    formula: `(db + files) × ${retained} retained × ${n(1 - compression, 2)} size`,
    result: `${n(backupGb)} GB`,
  });
  steps.push({
    label: "Primary replication + archive",
    formula: `(db + files) × ${n(replication, 1)} replicas + ${n(archiveShare * 100, 0)}% archive`,
    result: `${n(primaryGb)} + ${n(archiveGb)} GB`,
  });
  steps.push({
    label: "Capacity at 1 / 3 / 5 years",
    formula: `primary + logs + backups + archive`,
    result: `${n(year1Gb)} / ${n(year3Gb)} / ${n(year5Gb)} GB`,
  });

  assumptions.push({
    label: "Backup compression",
    value: `${n(compression * 100, 0)}% reduction`,
    risk: "Medium",
    note: "Uncompressed database dumps can be 2–3× the live data size. Measure one backup before committing.",
  });
  assumptions.push({
    label: "Log volume",
    value: `${LOG_BYTES_PER_REQUEST} bytes/request`,
    risk: "Medium",
    note: "Structured logs with tracing and request bodies can exceed this significantly.",
  });

  if (year1Gb > 1_000) {
    warnings.push("Year-one storage exceeds 1 TB: plan object storage lifecycle rules and database partitioning early.");
  }
  if (input.retentionDays > 1_825) {
    warnings.push("Retention beyond five years is usually an archive requirement, not a primary-storage one.");
  }

  return {
    dbGb: round(dbGb),
    fileGb: round(fileGb),
    logGb: round(logGb),
    backupGb: round(backupGb),
    archiveGb: round(archiveGb),
    primaryGb: round(primaryGb),
    year1Gb: round(year1Gb),
    year3Gb: round(year3Gb),
    year5Gb: round(year5Gb),
    steps,
    assumptions,
    warnings,
  };
}
