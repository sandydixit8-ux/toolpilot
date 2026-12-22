/**
 * ServerSizer Pro — shared contracts for the calculation engine.
 *
 * Design rule: every module is a pure function of explicit inputs. No module
 * reads global state, the clock, or the network, so each one is deterministic
 * and testable in isolation.
 */

export type Risk = "Low" | "Medium" | "High";

export interface TraceStep {
  label: string;
  /** The formula with the actual numbers substituted in. */
  formula: string;
  result: string;
  unit?: string;
}

export interface Assumption {
  label: string;
  value: string;
  risk: Risk;
  note: string;
}

export interface ModuleOutput {
  steps: TraceStep[];
  assumptions: Assumption[];
  warnings: string[];
}

export type CloudProvider = "aws" | "azure" | "gcp" | "oracle" | "private" | "onprem";

export type Currency = "USD" | "INR" | "GBP" | "EUR" | "AED";

export type HaMode =
  | "single"
  | "active-passive"
  | "active-active"
  | "n-plus-1"
  | "multi-az"
  | "multi-region";

export type DrTier = "none" | "cold" | "warm" | "hot" | "active-active";

export type DatabaseEngine =
  | "postgresql"
  | "mysql"
  | "mssql"
  | "oracle"
  | "mongodb"
  | "redis"
  | "elasticsearch";

export type EnvironmentKind =
  | "development"
  | "testing"
  | "qa"
  | "uat"
  | "staging"
  | "production"
  | "disaster-recovery";

// ---------------------------------------------------------------- concurrency

export interface ConcurrencyInput {
  registeredUsers: number;
  dau: number;
  mau: number;
  /** 0 means "derive from DAU × percentage". */
  peakConcurrentUsers: number;
  peakConcurrentPercent: number;
  avgSessionDurationMin: number;
  sessionsPerDay: number;
  annualGrowthPercent: number;
}

export interface ConcurrencyOutput extends ModuleOutput {
  activeSessions: number;
  avgConcurrentUsers: number;
  peakConcurrentUsers: number;
  projections: { year1: number; year3: number; year5: number };
}

// ------------------------------------------------------------------------ rps

export interface RpsInput {
  dau: number;
  avgSessionDurationMin: number;
  requestsPerUserPerMin: number;
  peakConcurrentUsers: number;
  peakTrafficMultiplier: number;
  /** Extra burst on top of peak, e.g. retries or a launch spike. */
  burstMultiplier: number;
  readPercent: number;
  backgroundJobsPerMin: number;
  externalCallsPerRequest: number;
}

export interface RpsOutput extends ModuleOutput {
  avgRps: number;
  peakRps: number;
  burstRps: number;
  readRps: number;
  writeRps: number;
  backgroundRps: number;
  externalRps: number;
  requestsPerDay: number;
}

// ------------------------------------------------------------------------ cpu

export interface CpuInput {
  peakRps: number;
  backgroundRps: number;
  cpuMsPerRequest: number;
  cpuUtilTargetPercent: number;
  /** OS + runtime + sidecar overhead, as a share of raw cores. */
  overheadPercent: number;
  /** Safety margin applied after overhead. */
  safetyMarginPercent: number;
}

export interface CpuOutput extends ModuleOutput {
  cpuSecondsPerRequest: number;
  rawCores: number;
  coresWithOverhead: number;
  requiredCores: number;
  utilizationHeadroomCores: number;
}

// --------------------------------------------------------------------- memory

export interface MemoryInput {
  peakRps: number;
  avgResponseMs: number;
  peakConcurrentUsers: number;
  memUtilTargetPercent: number;
  os: "linux" | "windows";
  /** Base heap reserved for the runtime before any request work. */
  baseAppMemoryGb: number;
  memoryPerInFlightRequestMb: number;
  /** Explicit cache size; 0 derives it from concurrency. */
  cacheGb: number;
  monitoringAgentMb: number;
}

export interface TierMemory {
  tier: "web" | "application" | "cache" | "search" | "monitoring";
  ramGb: number;
  note: string;
}

export interface MemoryOutput extends ModuleOutput {
  inFlightRequests: number;
  tiers: TierMemory[];
  totalRamGb: number;
  appServerRamGb: number;
}

// -------------------------------------------------------------------- storage

export interface StorageInput {
  initialDbGb: number;
  dailyDataGrowthGb: number;
  avgFileUploadMb: number;
  uploadsPerDay: number;
  retentionDays: number;
  logRetentionDays: number;
  backupFrequency: "hourly" | "daily" | "weekly" | "monthly";
  /** 0–0.95. Backups shrink by this fraction after compression + dedupe. */
  compressionRatio: number;
  /** Copies kept in the primary region. */
  replicationFactor: number;
  /** Share of data moved to cheaper archive storage after retention. */
  archivePercent: number;
  avgRps: number;
}

export interface StorageOutput extends ModuleOutput {
  dbGb: number;
  fileGb: number;
  logGb: number;
  backupGb: number;
  archiveGb: number;
  primaryGb: number;
  year1Gb: number;
  year3Gb: number;
  year5Gb: number;
}

// ------------------------------------------------------------------ bandwidth

export interface BandwidthInput {
  peakRps: number;
  avgRps: number;
  avgRequestKb: number;
  avgResponseKb: number;
  avgUploadMb: number;
  uploadsPerDay: number;
  replicationMbps: number;
  backupGb: number;
  backupWindowHours: number;
  /** Protocol + TLS + retry overhead, as a share. */
  overheadPercent: number;
}

export interface BandwidthOutput extends ModuleOutput {
  requestMbps: number;
  responseMbps: number;
  uploadMbps: number;
  replicationMbps: number;
  backupMbps: number;
  totalMbps: number;
  totalGbps: number;
  monthlyTransferGb: number;
}

// ------------------------------------------------------------------- database

export interface DatabaseInput {
  engine: DatabaseEngine;
  peakRps: number;
  readPercent: number;
  writeRps: number;
  avgResponseMs: number;
  totalDbGb: number;
  /** Working set as a share of total data that should stay in RAM. */
  hotDataPercent: number;
  readIopsPerRequest: number;
  writeIopsPerRequest: number;
  haMode: HaMode;
}

export interface DatabaseOutput extends ModuleOutput {
  cpuCores: number;
  ramGb: number;
  connections: number;
  iops: number;
  throughputMbps: number;
  replicas: number;
  storageGb: number;
}

// ------------------------------------------------------------------------- ha

export interface HaInput {
  mode: HaMode;
  requiredInstances: number;
  availabilityTargetPercent: number;
}

export interface HaOutput extends ModuleOutput {
  mode: HaMode;
  productionInstances: number;
  redundantInstances: number;
  totalInstances: number;
  estimatedAvailabilityPercent: number;
  failoverCapacityPercent: number;
  meetsTarget: boolean;
}

// ------------------------------------------------------------------------- dr

export interface DrInput {
  tier: DrTier;
  productionInstances: number;
  productionStorageGb: number;
  rtoHours: number;
  rpoHours: number;
  replicationMbps: number;
}

export interface DrOutput extends ModuleOutput {
  tier: DrTier;
  drInstances: number;
  drStorageGb: number;
  warmStandby: boolean;
  effectiveRtoHours: number;
  effectiveRpoHours: number;
  meetsObjectives: boolean;
}

// ---------------------------------------------------------------- environments

export interface EnvironmentAllocation {
  kind: EnvironmentKind;
  /** Share of production compute, 0–2. Not a fixed default per environment. */
  computeShare: number;
  /** Share of production storage, 0–2. */
  storageShare: number;
  enabled: boolean;
}

export interface EnvironmentInput {
  productionInstances: number;
  productionStorageGb: number;
  allocations: EnvironmentAllocation[];
}

export interface EnvironmentRow {
  kind: EnvironmentKind;
  instances: number;
  storageGb: number;
}

export interface EnvironmentOutput extends ModuleOutput {
  rows: EnvironmentRow[];
  totalInstances: number;
  totalStorageGb: number;
}

// --------------------------------------------------------------------- pricing

export interface ResourcePrice {
  /** Monthly list price in USD for one unit of the resource. */
  monthlyUsd: number;
  unit: string;
  source: string;
}

export interface PricingDataset {
  version: string;
  /** ISO date. Displayed to the user so stale prices are obvious. */
  lastUpdated: string;
  providers: Record<CloudProvider, Record<string, Record<string, ResourcePrice>>>;
  /** Indicative FX rates, USD base. Dated like the prices. */
  fx: Record<Currency, number>;
  fxLastUpdated: string;
}

export interface CostInput {
  provider: CloudProvider;
  region: string;
  currency: Currency;
  totalVCpu: number;
  dbRamGb: number;
  storageGb: number;
  monthlyTransferGb: number;
  loadBalancers: number;
  monitoringHosts: number;
  backupGb: number;
  drInstances: number;
}

export interface CostLine {
  label: string;
  usd: number;
  unit: string;
  source: string;
}

export interface CostOutput extends ModuleOutput {
  lines: CostLine[];
  monthlyUsd: number;
  annualUsd: number;
  threeYearUsd: number;
  monthlyLocal: number;
  annualLocal: number;
  threeYearLocal: number;
  currency: Currency;
  fxRate: number;
  pricingLastUpdated: string;
  fxLastUpdated: string;
}

// ------------------------------------------------------------------------- boq

export interface BoqRow {
  category: "Compute" | "Database" | "Storage" | "Network" | "Security" | "Operations";
  item: string;
  purpose: string;
  quantity: number;
  specification: string;
}

// ------------------------------------------------------------------ assessment

export interface AssessmentInput {
  project: {
    projectName: string;
    applicationName: string;
    organization: string;
    industry: string;
    applicationCategory: string;
    description: string;
    technologyStack: string;
    deploymentType: string;
    hostingPreference: string;
    environment: string;
    goLiveDate: string;
    region: string;
  };
  concurrency: ConcurrencyInput;
  rps: Omit<RpsInput, "dau" | "avgSessionDurationMin" | "peakConcurrentUsers">;
  cpu: Omit<CpuInput, "peakRps" | "backgroundRps">;
  memory: Omit<MemoryInput, "peakRps" | "peakConcurrentUsers">;
  storage: Omit<StorageInput, "avgRps">;
  bandwidth: Omit<BandwidthInput, "peakRps" | "avgRps" | "backupGb">;
  database: Omit<DatabaseInput, "peakRps" | "writeRps" | "totalDbGb" | "haMode">;
  ha: Omit<HaInput, "requiredInstances">;
  dr: Omit<DrInput, "productionInstances" | "productionStorageGb">;
  environments: EnvironmentAllocation[];
  pricing: Omit<CostInput, "totalVCpu" | "dbRamGb" | "storageGb" | "monthlyTransferGb" | "backupGb" | "drInstances">;
  vCpuPerInstance: number;
  ramPerInstanceGb: number;
}

export interface AssessmentResult {
  /** The exact, normalized inputs used for this run. */
  input: AssessmentInput;
  project: AssessmentInput["project"];
  concurrency: ConcurrencyOutput;
  rps: RpsOutput;
  cpu: CpuOutput;
  memory: MemoryOutput;
  storage: StorageOutput;
  bandwidth: BandwidthOutput;
  database: DatabaseOutput;
  ha: HaOutput;
  dr: DrOutput;
  environments: EnvironmentOutput;
  cost: CostOutput;
  boq: BoqRow[];
  warnings: string[];
  assumptions: Assumption[];
  generatedAt: string;
}
