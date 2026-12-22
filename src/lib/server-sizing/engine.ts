import {
  type AppType,
  type ArchitectureNode,
  type Assumption,
  type CalculationStep,
  type CloudProvider,
  type SizingInput,
  type SizingResult,
  SizingValidationError,
} from "./types";

/** Default CPU cost per request, in milliseconds, by application type. */
export const DEFAULT_CPU_MS: Record<AppType, number> = {
  web: 40,
  ecommerce: 60,
  saas: 55,
  erp: 80,
  government: 70,
  api: 25,
  "mobile-backend": 35,
  ai: 250,
  cms: 50,
  analytics: 120,
  custom: 50,
};

/** Standard cloud instance memory sizes (GB). */
export const STANDARD_RAM_GB = [2, 4, 8, 16, 32, 64, 128] as const;

/** On-demand price multiplier relative to AWS us-east-1. */
export const PROVIDER_MULTIPLIER: Record<CloudProvider, number> = {
  aws: 1.0,
  azure: 1.05,
  gcp: 0.95,
  oracle: 0.7,
  onprem: 0.6,
  hybrid: 0.9,
};

export const REGION_MULTIPLIER: Record<string, number> = {
  "us-east-1": 1.0,
  "us-west-2": 1.0,
  "eu-west-1": 1.08,
  "ap-south-1": 0.92,
  "ap-southeast-1": 1.0,
  "ap-northeast-1": 1.1,
};

/** Bytes of log output assumed per request. */
const LOG_BYTES_PER_REQUEST = 1500;
/** Fraction of storage saved by backup compression + dedupe. */
const BACKUP_COMPRESSION = 0.4;
/** Headroom applied on top of the raw CPU requirement. */
const CPU_HEADROOM = 0.3;
/** GB of RAM reserved for the OS / runtime per instance. */
const OS_OVERHEAD_GB = { linux: 0.5, windows: 1 } as const;

const BACKUPS_RETAINED: Record<string, number> = {
  hourly: 24,
  daily: 7,
  weekly: 4,
  monthly: 3,
};

export function defaultSizingInput(): SizingInput {
  return {
    appName: "My Web Application",
    appType: "web",
    architecture: "monolith",

    registeredUsers: 10_000,
    dau: 500,
    mau: 2_000,
    peakConcurrentUsers: 0,
    peakConcurrentPercent: 10,
    avgSessionDurationMin: 10,
    requestsPerUserPerMin: 2,
    peakTrafficMultiplier: 3,
    annualGrowthPercent: 50,

    avgApiResponseMs: 200,
    cpuMsPerRequest: DEFAULT_CPU_MS.web,
    avgPageSizeKb: 500,
    avgRequestPayloadKb: 2,
    avgResponsePayloadKb: 50,
    cpuUtilTarget: 70,
    memUtilTarget: 75,
    availabilityTarget: 99.9,

    initialDbSizeGb: 1,
    dailyDataGrowthGb: 0.05,
    avgFileUploadSizeMb: 2,
    fileUploadsPerDay: 100,
    retentionDays: 365,
    backupFrequency: "daily",
    logRetentionDays: 30,

    cloudProvider: "aws",
    os: "linux",
    region: "us-east-1",
    environment: "production",
    readWriteRatio: 80,
  };
}

const NUMERIC_FIELDS: (keyof SizingInput)[] = [
  "registeredUsers",
  "dau",
  "mau",
  "peakConcurrentUsers",
  "peakConcurrentPercent",
  "avgSessionDurationMin",
  "requestsPerUserPerMin",
  "peakTrafficMultiplier",
  "annualGrowthPercent",
  "avgApiResponseMs",
  "cpuMsPerRequest",
  "avgPageSizeKb",
  "avgRequestPayloadKb",
  "avgResponsePayloadKb",
  "cpuUtilTarget",
  "memUtilTarget",
  "availabilityTarget",
  "initialDbSizeGb",
  "dailyDataGrowthGb",
  "avgFileUploadSizeMb",
  "fileUploadsPerDay",
  "retentionDays",
  "logRetentionDays",
  "readWriteRatio",
];

/** Hard limits. Values outside these are rejected rather than silently clamped. */
const HARD_LIMITS: Partial<Record<keyof SizingInput, [number, number]>> = {
  dau: [1, 1_000_000_000],
  requestsPerUserPerMin: [0.01, 10_000],
  peakTrafficMultiplier: [1, 100],
  avgApiResponseMs: [1, 120_000],
  cpuMsPerRequest: [0.1, 60_000],
  cpuUtilTarget: [10, 95],
  memUtilTarget: [10, 95],
  availabilityTarget: [90, 99.999],
  retentionDays: [1, 3650],
  logRetentionDays: [1, 3650],
  readWriteRatio: [0, 100],
};

function round(n: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

function nextRamSize(current: number): number {
  return STANDARD_RAM_GB.find((s) => s > current) ?? current;
}

/**
 * Coerce and fill in defaults. Returns warnings for values that were clamped.
 */
export function normalizeInput(partial: Partial<SizingInput> = {}): {
  input: SizingInput;
  warnings: string[];
} {
  const base = defaultSizingInput();
  const input: SizingInput = { ...base, ...partial };
  const warnings: string[] = [];

  for (const field of NUMERIC_FIELDS) {
    const raw = input[field] as unknown;
    const num = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(num)) {
      warnings.push(`"${field}" was not a number; the default value was used.`);
      (input[field] as number) = base[field] as number;
      continue;
    }
    const limit = HARD_LIMITS[field];
    if (limit) {
      if (num < limit[0]) {
        warnings.push(`"${field}" (${num}) is below the supported minimum; using ${limit[0]}.`);
        (input[field] as number) = limit[0];
      } else if (num > limit[1]) {
        warnings.push(`"${field}" (${num}) is above the supported maximum; using ${limit[1]}.`);
        (input[field] as number) = limit[1];
      } else {
        (input[field] as number) = num;
      }
    } else {
      (input[field] as number) = Math.max(0, num);
    }
  }

  if (input.peakConcurrentPercent < 0.01) input.peakConcurrentPercent = 0.01;
  if (input.peakConcurrentPercent > 100) input.peakConcurrentPercent = 100;
  if (input.peakConcurrentUsers < 0) input.peakConcurrentUsers = 0;

  return { input, warnings };
}

/** Strict validation used by the API. Returns a list of human-readable errors. */
export function validateInput(input: SizingInput): string[] {
  const errors: string[] = [];
  if (!input.appName || !input.appName.trim()) errors.push("Application name is required.");
  if (input.dau < 1) errors.push("Daily active users must be at least 1.");
  if (input.requestsPerUserPerMin <= 0) errors.push("Requests per user per minute must be greater than 0.");
  if (input.peakTrafficMultiplier < 1) errors.push("Peak traffic multiplier must be at least 1.");
  if (input.cpuUtilTarget < 10 || input.cpuUtilTarget > 95) errors.push("CPU utilization target must be between 10% and 95%.");
  if (input.memUtilTarget < 10 || input.memUtilTarget > 95) errors.push("Memory utilization target must be between 10% and 95%.");
  if (input.availabilityTarget < 90 || input.availabilityTarget > 99.999) errors.push("Availability target must be between 90% and 99.999%.");
  if (input.retentionDays < 1) errors.push("Data retention must be at least 1 day.");
  if (input.readWriteRatio < 0 || input.readWriteRatio > 100) errors.push("Read ratio must be between 0 and 100.");
  return errors;
}

function buildArchitecture(input: SizingInput, r: {
  instanceCount: number;
  readReplicas: number;
  totalVCpu: number;
  ramPerInstanceGb: number;
}): ArchitectureNode[] {
  const nodes: ArchitectureNode[] = [
    { id: "users", label: "Internet Users", detail: "Public traffic", tier: "edge" },
    { id: "dns", label: "DNS + CDN", detail: "Static asset caching, TLS termination", tier: "edge" },
    { id: "waf", label: "WAF / Firewall", detail: "DDoS + OWASP rule set", tier: "edge" },
    { id: "lb", label: "Load Balancer", detail: "Health checks, TLS, sticky-free routing", tier: "edge" },
  ];

  if (input.architecture === "serverless") {
    nodes.push({
      id: "functions",
      label: "Serverless Functions",
      detail: "Auto-scaling, pay-per-invocation",
      tier: "compute",
    });
  } else {
    nodes.push({
      id: "app",
      label: `Application Tier × ${r.instanceCount}`,
      detail: `${r.totalVCpu} vCPU total · ${r.ramPerInstanceGb} GB RAM each`,
      tier: "compute",
    });
  }

  nodes.push({ id: "cache", label: "Cache Layer", detail: "Redis / Memcached for sessions and hot reads", tier: "data" });
  nodes.push({
    id: "db",
    label: r.readReplicas > 0 ? `Database Primary + ${r.readReplicas} Replica(s)` : "Database (single instance)",
    detail: "Managed relational database, automated backups",
    tier: "data",
  });
  nodes.push({ id: "storage", label: "Object Storage", detail: "Uploads, media, backup target", tier: "data" });
  nodes.push({ id: "monitoring", label: "Monitoring & Logging", detail: "Metrics, traces, alerting", tier: "ops" });
  nodes.push({ id: "backup", label: "Backup & DR", detail: `${input.backupFrequency} backups`, tier: "ops" });

  return nodes;
}

/**
 * Core sizing engine. Pure function: same input always produces the same output.
 */
export function computeSizing(partial: Partial<SizingInput> = {}): SizingResult {
  const { input, warnings } = normalizeInput(partial);
  const steps: CalculationStep[] = [];
  const assumptions: Assumption[] = [];

  // ---------------------------------------------------------------- traffic
  const concurrentUsers =
    input.peakConcurrentUsers > 0
      ? Math.round(input.peakConcurrentUsers)
      : Math.max(1, Math.round((input.dau * input.peakConcurrentPercent) / 100));

  const requestsPerUserPerSec = input.requestsPerUserPerMin / 60;
  const dailyRequests = input.dau * input.requestsPerUserPerMin * input.avgSessionDurationMin;
  const avgRps = dailyRequests / 86_400;
  const peakRps = concurrentUsers * requestsPerUserPerSec * input.peakTrafficMultiplier;
  const inFlightRequests = peakRps * (input.avgApiResponseMs / 1000);
  const growthFactor = (1 + input.annualGrowthPercent / 100) ** 3;
  const projectedPeakRps = peakRps * growthFactor;

  steps.push({
    group: "Traffic",
    label: "Peak concurrent users",
    formula: input.peakConcurrentUsers > 0
      ? "user-provided"
      : `DAU × peak % = ${input.dau} × ${input.peakConcurrentPercent}%`,
    result: `${concurrentUsers.toLocaleString()} users`,
  });
  steps.push({
    group: "Traffic",
    label: "Daily requests",
    formula: `DAU × req/min × session = ${input.dau} × ${input.requestsPerUserPerMin} × ${input.avgSessionDurationMin}`,
    result: `${Math.round(dailyRequests).toLocaleString()} req/day`,
  });
  steps.push({
    group: "Traffic",
    label: "Average RPS",
    formula: `daily requests ÷ 86,400`,
    result: `${round(avgRps, 3)} rps`,
  });
  steps.push({
    group: "Traffic",
    label: "Peak RPS",
    formula: `concurrent × (req/min ÷ 60) × burst = ${concurrentUsers} × ${round(requestsPerUserPerSec, 3)} × ${input.peakTrafficMultiplier}`,
    result: `${round(peakRps, 2)} rps`,
  });
  steps.push({
    group: "Traffic",
    label: "In-flight requests (Little's Law)",
    formula: `peak RPS × response time = ${round(peakRps, 2)} × ${input.avgApiResponseMs} ms`,
    result: `${round(inFlightRequests, 2)} requests`,
  });
  steps.push({
    group: "Traffic",
    label: "Peak RPS in 3 years",
    formula: `peak RPS × (1 + ${input.annualGrowthPercent}%)³`,
    result: `${round(projectedPeakRps, 2)} rps`,
  });

  // ------------------------------------------------------------------ compute
  const cpuSecondsPerRequest = input.cpuMsPerRequest / 1000;
  const cpuUtil = input.cpuUtilTarget / 100;
  const rawCpuCores = (peakRps * cpuSecondsPerRequest) / cpuUtil;
  const totalCpuCores = Math.max(1, Math.ceil(rawCpuCores * (1 + CPU_HEADROOM)));

  const requestMemoryGb = inFlightRequests * 0.005;
  const cacheGb = Math.min(16, Math.max(0.5, concurrentUsers * 0.001));
  const osOverheadGb = OS_OVERHEAD_GB[input.os];
  const rawRamGb = 0.5 + requestMemoryGb + cacheGb + osOverheadGb;
  const totalRamGb = Math.max(2, Math.ceil(rawRamGb / (input.memUtilTarget / 100)));

  const vCpuPerInstance = totalCpuCores <= 16 ? 2 : totalCpuCores <= 64 ? 4 : 8;
  let instanceCount = Math.max(1, Math.ceil(totalCpuCores / vCpuPerInstance));
  if (input.availabilityTarget >= 99.99) instanceCount = Math.max(3, instanceCount);
  else if (input.availabilityTarget >= 99.9) instanceCount = Math.max(2, instanceCount);

  let ramPerInstanceGb: number = STANDARD_RAM_GB.find((s) => s >= totalRamGb / instanceCount) ?? 128;
  while (ramPerInstanceGb * instanceCount < totalRamGb) {
    const next = nextRamSize(ramPerInstanceGb);
    if (next === ramPerInstanceGb) break;
    ramPerInstanceGb = next;
  }
  const totalVCpu = instanceCount * vCpuPerInstance;
  const totalProvisionedRamGb = instanceCount * ramPerInstanceGb;

  steps.push({
    group: "Compute",
    label: "Raw CPU cores",
    formula: `(peak RPS × CPU s/req) ÷ target = (${round(peakRps, 2)} × ${round(cpuSecondsPerRequest, 4)}) ÷ ${cpuUtil}`,
    result: `${round(rawCpuCores, 2)} cores`,
  });
  steps.push({
    group: "Compute",
    label: "CPU cores with 30% headroom",
    formula: `ceil(${round(rawCpuCores, 2)} × 1.3)`,
    result: `${totalCpuCores} cores`,
  });
  steps.push({
    group: "Compute",
    label: "Raw RAM",
    formula: `0.5 base + ${round(requestMemoryGb, 2)} (in-flight × 5 MB) + ${round(cacheGb, 2)} cache + ${osOverheadGb} OS`,
    result: `${round(rawRamGb, 2)} GB`,
  });
  steps.push({
    group: "Compute",
    label: "RAM at target utilization",
    formula: `ceil(${round(rawRamGb, 2)} ÷ ${input.memUtilTarget}%)`,
    result: `${totalRamGb} GB`,
  });
  steps.push({
    group: "Compute",
    label: "Instance count",
    formula: `max(ceil(${totalCpuCores} ÷ ${vCpuPerInstance}), HA minimum)`,
    result: `${instanceCount} × ${vCpuPerInstance} vCPU / ${ramPerInstanceGb} GB`,
  });

  // ------------------------------------------------------------------ storage
  const dbStorageGb = input.initialDbSizeGb + input.dailyDataGrowthGb * 365;
  const fileStorageGb = (input.avgFileUploadSizeMb * input.fileUploadsPerDay * input.retentionDays) / 1024;
  const logGbPerDay = (avgRps * 86_400 * LOG_BYTES_PER_REQUEST) / 1e9;
  const logStorageGb = logGbPerDay * input.logRetentionDays;
  const backupsRetained = BACKUPS_RETAINED[input.backupFrequency] ?? 7;
  const backupStorageGb = (dbStorageGb + fileStorageGb) * backupsRetained * BACKUP_COMPRESSION;
  const growthBufferGb = (dbStorageGb + fileStorageGb) * 0.3;
  const totalStorageGb = dbStorageGb + fileStorageGb + logStorageGb + backupStorageGb + growthBufferGb;

  const db3y = input.initialDbSizeGb + input.dailyDataGrowthGb * 365 * 3;
  const backup3y = (db3y + fileStorageGb) * backupsRetained * BACKUP_COMPRESSION;
  const buffer3y = (db3y + fileStorageGb) * 0.3;
  const storage3YearGb = db3y + fileStorageGb + logStorageGb + backup3y + buffer3y;

  steps.push({
    group: "Storage",
    label: "Database (1 year)",
    formula: `initial + growth × 365 = ${input.initialDbSizeGb} + ${input.dailyDataGrowthGb} × 365`,
    result: `${round(dbStorageGb)} GB`,
  });
  steps.push({
    group: "Storage",
    label: "File uploads",
    formula: `size × count × retention ÷ 1024 = ${input.avgFileUploadSizeMb} × ${input.fileUploadsPerDay} × ${input.retentionDays} ÷ 1024`,
    result: `${round(fileStorageGb)} GB`,
  });
  steps.push({
    group: "Storage",
    label: "Logs",
    formula: `${round(logGbPerDay, 3)} GB/day × ${input.logRetentionDays} days`,
    result: `${round(logStorageGb)} GB`,
  });
  steps.push({
    group: "Storage",
    label: "Backups",
    formula: `(db + files) × ${backupsRetained} retained × ${BACKUP_COMPRESSION} compression`,
    result: `${round(backupStorageGb)} GB`,
  });
  steps.push({
    group: "Storage",
    label: "Total storage (with 30% growth buffer)",
    formula: `db + files + logs + backups + 30% buffer`,
    result: `${round(totalStorageGb)} GB`,
  });

  // ---------------------------------------------------------------- bandwidth
  const avgResponseKb = input.avgResponsePayloadKb > 0 ? input.avgResponsePayloadKb : input.avgPageSizeKb;
  const bytesPerRequest = (avgResponseKb + input.avgRequestPayloadKb) * 1024;
  const bandwidthMbps = (peakRps * bytesPerRequest * 8) / 1e6;
  const monthlyBandwidthGb = (avgRps * 86_400 * 30 * bytesPerRequest) / 1024 ** 3;

  steps.push({
    group: "Bandwidth",
    label: "Peak bandwidth",
    formula: `peak RPS × payload × 8 = ${round(peakRps, 2)} × ${round(bytesPerRequest / 1024, 1)} KB × 8`,
    result: `${round(bandwidthMbps, 2)} Mbps`,
  });
  steps.push({
    group: "Bandwidth",
    label: "Monthly transfer",
    formula: `avg RPS × 86,400 × 30 × payload`,
    result: `${round(monthlyBandwidthGb, 1)} GB`,
  });

  // ----------------------------------------------------------------- database
  const dbCpuCores = Math.min(64, Math.max(2, Math.ceil(totalCpuCores * 0.3)));
  const dbRamGb = Math.min(256, Math.max(2, Math.ceil(totalRamGb * 0.4)));
  const dbConnections = Math.min(500, Math.max(20, Math.ceil(inFlightRequests * 2) + 10));
  const readReplicas =
    input.readWriteRatio >= 80 && peakRps > 50 ? 2 : input.readWriteRatio >= 70 || peakRps > 20 ? 1 : 0;

  steps.push({
    group: "Database",
    label: "Database CPU / RAM",
    formula: `app CPU × 0.3, app RAM × 0.4 (min 2 / 2)`,
    result: `${dbCpuCores} vCPU / ${dbRamGb} GB`,
  });
  steps.push({
    group: "Database",
    label: "Connection pool",
    formula: `in-flight × 2 + 10, clamped 20–500`,
    result: `${dbConnections} connections`,
  });
  steps.push({
    group: "Database",
    label: "Read replicas",
    formula: `read ratio ${input.readWriteRatio}% · peak ${round(peakRps, 2)} rps`,
    result: `${readReplicas}`,
  });

  // --------------------------------------------------------------------- cost
  const providerMult = PROVIDER_MULTIPLIER[input.cloudProvider] ?? 1;
  const regionMult = REGION_MULTIPLIER[input.region] ?? 1;
  const priceMult = providerMult * regionMult;

  const computeCost = totalVCpu * 0.042 * 730 * priceMult;
  const databaseCost = Math.max(15, dbRamGb * 12.5 * priceMult) * (1 + readReplicas * 0.8);
  const storageCost = totalStorageGb * 0.023 * priceMult;
  const bandwidthCost = monthlyBandwidthGb * 0.09 * priceMult;
  const loadBalancerCost = 18 * priceMult;
  const monitoringCost = 10 + instanceCount * 0.5;
  const backupCost = storageCost * 0.2;
  const totalMonthly =
    computeCost + databaseCost + storageCost + bandwidthCost + loadBalancerCost + monitoringCost + backupCost;

  // ---------------------------------------------------------------------- HA
  const haConfig =
    instanceCount >= 3
      ? "Multi-AZ high availability (3+ instances)"
      : instanceCount >= 2
        ? "High availability (2+ instances)"
        : "Single instance (no redundancy)";
  const rto = input.availabilityTarget >= 99.99 ? "≤ 15 minutes" : input.availabilityTarget >= 99.9 ? "15–30 minutes" : "1–4 hours";
  const rpo = { hourly: "1 hour", daily: "24 hours", weekly: "7 days", monthly: "30 days" }[input.backupFrequency];

  // -------------------------------------------------------------- assumptions
  assumptions.push({
    label: "CPU time per request",
    value: `${input.cpuMsPerRequest} ms`,
    risk: input.appType === "ai" || input.appType === "analytics" ? "High" : "Medium",
    note: "Measured server-side CPU time, not total response time. Profile a real request before finalizing.",
  });
  assumptions.push({
    label: "Memory per in-flight request",
    value: "5 MB",
    risk: "Medium",
    note: "Typical for JSON APIs. Streaming, image processing, or large reports can use far more.",
  });
  assumptions.push({
    label: "Peak traffic multiplier",
    value: `${input.peakTrafficMultiplier}×`,
    risk: input.peakTrafficMultiplier > 5 ? "High" : "Medium",
    note: "Burst above the busiest normal minute. Marketing launches and retries inflate this.",
  });
  assumptions.push({
    label: "CPU headroom",
    value: "30%",
    risk: "Low",
    note: "Absorbs GC pauses, deploys, and traffic jitter without hitting saturation.",
  });
  assumptions.push({
    label: "Backup compression",
    value: "60% reduction",
    risk: "Low",
    note: "Assumes compressed, deduplicated backups. Uncompressed dumps can be 2–3× larger.",
  });
  assumptions.push({
    label: "Log volume",
    value: `${LOG_BYTES_PER_REQUEST} bytes/request`,
    risk: "Medium",
    note: "Structured JSON logs with request tracing can exceed this significantly.",
  });
  assumptions.push({
    label: "Cloud pricing",
    value: `${input.cloudProvider.toUpperCase()} on-demand, ${input.region}`,
    risk: "Medium",
    note: "List prices, before committed-use or savings-plan discounts. Verify against the provider calculator.",
  });

  // ---------------------------------------------------------------- warnings
  if (input.dau > input.registeredUsers) {
    warnings.push("Daily active users exceed registered users — check that both values are correct.");
  }
  if (input.peakConcurrentUsers > input.dau) {
    warnings.push("Peak concurrent users exceed daily active users — check that both values are correct.");
  }
  if (inFlightRequests > 1000) {
    warnings.push("More than 1,000 in-flight requests: use async processing and a tuned connection pool.");
  }
  if (monthlyBandwidthGb > 5000) {
    warnings.push("Monthly transfer above 5 TB: serve static assets from a CDN to cut egress cost.");
  }
  if (dbStorageGb > 500) {
    warnings.push("Database above 500 GB in year one: plan partitioning, archiving, or a read replica.");
  }
  if (input.availabilityTarget >= 99.99 && instanceCount < 3) {
    warnings.push("99.99% availability normally needs at least three instances across availability zones.");
  }
  if (projectedPeakRps > peakRps * (1 + CPU_HEADROOM)) {
    warnings.push(
      `At ${input.annualGrowthPercent}% annual growth, year-3 peak traffic (~${round(projectedPeakRps, 1)} rps) outgrows the 30% CPU headroom. Plan autoscaling or a resize.`
    );
  }

  return {
    input,
    traffic: {
      concurrentUsers,
      avgRps: round(avgRps, 3),
      peakRps: round(peakRps, 2),
      projectedPeakRps: round(projectedPeakRps, 2),
      inFlightRequests: round(inFlightRequests, 2),
      requestsPerDay: Math.round(dailyRequests),
    },
    compute: {
      cpuSecondsPerRequest,
      rawCpuCores: round(rawCpuCores, 2),
      totalCpuCores,
      totalRamGb,
      instanceCount,
      vCpuPerInstance,
      ramPerInstanceGb,
      totalVCpu,
      totalProvisionedRamGb,
    },
    storage: {
      dbStorageGb: round(dbStorageGb),
      fileStorageGb: round(fileStorageGb),
      logStorageGb: round(logStorageGb),
      backupStorageGb: round(backupStorageGb),
      growthBufferGb: round(growthBufferGb),
      totalStorageGb: round(totalStorageGb),
      storage3YearGb: round(storage3YearGb),
    },
    bandwidth: {
      avgResponseKb: round(avgResponseKb),
      bandwidthMbps: round(bandwidthMbps),
      bandwidthGbps: round(bandwidthMbps / 1000, 4),
      monthlyBandwidthGb: round(monthlyBandwidthGb, 1),
      peakRequestsPerSecond: round(peakRps, 2),
    },
    database: {
      dbCpuCores,
      dbRamGb,
      dbConnections,
      readReplicas,
    },
    cost: {
      compute: round(computeCost),
      database: round(databaseCost),
      storage: round(storageCost),
      bandwidth: round(bandwidthCost),
      loadBalancer: round(loadBalancerCost),
      monitoring: round(monitoringCost),
      backup: round(backupCost),
      totalMonthly: round(totalMonthly),
      annual: round(totalMonthly * 12),
      lowMonthly: round(totalMonthly * 0.75),
      highMonthly: round(totalMonthly * 1.3),
    },
    architecture: buildArchitecture(input, {
      instanceCount,
      readReplicas,
      totalVCpu,
      ramPerInstanceGb,
    }),
    haConfig,
    rto,
    rpo,
    assumptions,
    steps,
    warnings,
    generatedAt: new Date().toISOString(),
  };
}

export { SizingValidationError };
