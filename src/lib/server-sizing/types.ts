/**
 * Types for the Web Application Server Sizing Calculator.
 *
 * The engine is deliberately dependency-free so it can run identically in the
 * browser, in a Next.js route handler, and in unit tests.
 */

export type AppType =
  | "web"
  | "ecommerce"
  | "saas"
  | "erp"
  | "government"
  | "api"
  | "mobile-backend"
  | "ai"
  | "cms"
  | "analytics"
  | "custom";

export type ArchitectureType =
  | "monolith"
  | "3-tier"
  | "microservices"
  | "serverless"
  | "containers"
  | "hybrid";

export type CloudProvider = "aws" | "azure" | "gcp" | "oracle" | "onprem" | "hybrid";

export type BackupFrequency = "hourly" | "daily" | "weekly" | "monthly";

export type RiskLevel = "Low" | "Medium" | "High";

export interface SizingInput {
  // Application
  appName: string;
  appType: AppType;
  architecture: ArchitectureType;

  // User load
  registeredUsers: number;
  dau: number;
  mau: number;
  peakConcurrentUsers: number;
  peakConcurrentPercent: number;
  avgSessionDurationMin: number;
  requestsPerUserPerMin: number;
  peakTrafficMultiplier: number;
  annualGrowthPercent: number;

  // Performance
  avgApiResponseMs: number;
  cpuMsPerRequest: number;
  avgPageSizeKb: number;
  avgRequestPayloadKb: number;
  avgResponsePayloadKb: number;
  cpuUtilTarget: number;
  memUtilTarget: number;
  availabilityTarget: number;

  // Data & storage
  initialDbSizeGb: number;
  dailyDataGrowthGb: number;
  avgFileUploadSizeMb: number;
  fileUploadsPerDay: number;
  retentionDays: number;
  backupFrequency: BackupFrequency;
  logRetentionDays: number;

  // Preferences
  cloudProvider: CloudProvider;
  os: "linux" | "windows";
  region: string;
  environment: "production" | "staging" | "development" | "testing";
  readWriteRatio: number;
}

export interface Assumption {
  label: string;
  value: string;
  risk: RiskLevel;
  /** Why the assumption exists and what changes if it is wrong. */
  note: string;
}

export interface CalculationStep {
  group: string;
  label: string;
  formula: string;
  result: string;
}

export interface ArchitectureNode {
  id: string;
  label: string;
  detail: string;
  tier: "edge" | "compute" | "data" | "ops";
}

export interface TrafficResult {
  concurrentUsers: number;
  avgRps: number;
  peakRps: number;
  /** Peak RPS projected three years out using the annual growth rate. */
  projectedPeakRps: number;
  inFlightRequests: number;
  requestsPerDay: number;
}

export interface ComputeResult {
  cpuSecondsPerRequest: number;
  rawCpuCores: number;
  totalCpuCores: number;
  totalRamGb: number;
  instanceCount: number;
  vCpuPerInstance: number;
  ramPerInstanceGb: number;
  totalVCpu: number;
  totalProvisionedRamGb: number;
}

export interface StorageResult {
  dbStorageGb: number;
  fileStorageGb: number;
  logStorageGb: number;
  backupStorageGb: number;
  growthBufferGb: number;
  totalStorageGb: number;
  storage3YearGb: number;
}

export interface BandwidthResult {
  avgResponseKb: number;
  bandwidthMbps: number;
  bandwidthGbps: number;
  monthlyBandwidthGb: number;
  peakRequestsPerSecond: number;
}

export interface DatabaseResult {
  dbCpuCores: number;
  dbRamGb: number;
  dbConnections: number;
  readReplicas: number;
}

export interface CostBreakdown {
  compute: number;
  database: number;
  storage: number;
  bandwidth: number;
  loadBalancer: number;
  monitoring: number;
  backup: number;
  totalMonthly: number;
  annual: number;
  lowMonthly: number;
  highMonthly: number;
}

export interface SizingResult {
  input: SizingInput;
  traffic: TrafficResult;
  compute: ComputeResult;
  storage: StorageResult;
  bandwidth: BandwidthResult;
  database: DatabaseResult;
  cost: CostBreakdown;
  architecture: ArchitectureNode[];
  haConfig: string;
  rto: string;
  rpo: string;
  assumptions: Assumption[];
  steps: CalculationStep[];
  warnings: string[];
  generatedAt: string;
}

export class SizingValidationError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = "SizingValidationError";
    this.field = field;
  }
}
