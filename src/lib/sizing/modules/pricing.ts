import type {
  CloudProvider,
  CostInput,
  CostLine,
  CostOutput,
  Currency,
  PricingDataset,
  ResourcePrice,
} from "../types";
import { n, round } from "../utils";

/**
 * Indicative list-price dataset.
 *
 * These are planning prices, not quotes. They are generated from a single
 * baseline with documented provider/region multipliers so the derivation is
 * auditable, and every value carries a source string and a `lastUpdated` date
 * that the UI must display. Before procurement, replace this dataset with a
 * provider price-list export.
 */
const BASELINE = {
  vcpu: { monthlyUsd: 30.66, unit: "per vCPU-month" },
  dbRam: { monthlyUsd: 12.5, unit: "per GB-month" },
  storage: { monthlyUsd: 0.023, unit: "per GB-month" },
  egress: { monthlyUsd: 0.09, unit: "per GB" },
  lb: { monthlyUsd: 18, unit: "per load balancer-month" },
  monitoring: { monthlyUsd: 8, unit: "per host-month" },
  backup: { monthlyUsd: 0.01, unit: "per GB-month" },
} as const;

const PROVIDER_MULTIPLIER: Record<CloudProvider, number> = {
  aws: 1,
  azure: 1.05,
  gcp: 0.95,
  oracle: 0.7,
  private: 0.85,
  onprem: 0.6,
};

const REGION_MULTIPLIER: Record<string, number> = {
  "us-east-1": 1,
  "us-west-2": 1,
  "eu-west-1": 1.08,
  "ap-south-1": 0.92,
  "ap-southeast-1": 1,
  "ap-northeast-1": 1.1,
};

export const PROVIDER_REGIONS: Record<CloudProvider, string[]> = {
  aws: ["us-east-1", "us-west-2", "eu-west-1", "ap-south-1", "ap-southeast-1", "ap-northeast-1"],
  azure: ["us-east-1", "eu-west-1", "ap-south-1"],
  gcp: ["us-east-1", "eu-west-1", "ap-south-1"],
  oracle: ["us-east-1", "eu-west-1", "ap-south-1"],
  private: ["us-east-1"],
  onprem: ["us-east-1"],
};

const SOURCE = "Indicative on-demand list price — verify with the provider pricing calculator";

function makeRegion(provider: CloudProvider, region: string): Record<string, ResourcePrice> {
  const mult = PROVIDER_MULTIPLIER[provider] * (REGION_MULTIPLIER[region] ?? 1);
  const out: Record<string, ResourcePrice> = {};
  for (const [key, base] of Object.entries(BASELINE)) {
    out[key] = {
      monthlyUsd: round(base.monthlyUsd * mult, 4),
      unit: base.unit,
      source: SOURCE,
    };
  }
  return out;
}

export const PRICING_DATASET: PricingDataset = {
  version: "2026.11",
  lastUpdated: "2026-11-01",
  fxLastUpdated: "2026-11-01",
  fx: { USD: 1, INR: 88.5, GBP: 0.79, EUR: 0.92, AED: 3.67 },
  providers: Object.fromEntries(
    (Object.keys(PROVIDER_REGIONS) as CloudProvider[]).map((provider) => [
      provider,
      Object.fromEntries(PROVIDER_REGIONS[provider].map((region) => [region, makeRegion(provider, region)])),
    ])
  ) as PricingDataset["providers"],
};

export function getPricingMetadata() {
  return {
    version: PRICING_DATASET.version,
    lastUpdated: PRICING_DATASET.lastUpdated,
    fxLastUpdated: PRICING_DATASET.fxLastUpdated,
    fx: PRICING_DATASET.fx,
    providers: Object.keys(PRICING_DATASET.providers),
  };
}

function priceFor(provider: CloudProvider, region: string, key: string): ResourcePrice {
  const regions = PRICING_DATASET.providers[provider] ?? PRICING_DATASET.providers.aws;
  const table = regions[region] ?? regions[Object.keys(regions)[0]];
  return table[key] ?? { monthlyUsd: 0, unit: "unknown", source: SOURCE };
}

export function calculateCost(input: CostInput): CostOutput {
  const steps: CostOutput["steps"] = [];
  const assumptions: CostOutput["assumptions"] = [];
  const warnings: string[] = [];

  const line = (label: string, key: string, quantity: number): CostLine => {
    const price = priceFor(input.provider, input.region, key);
    return {
      label,
      usd: round(quantity * price.monthlyUsd, 2),
      unit: price.unit,
      source: price.source,
    };
  };

  const lines: CostLine[] = [
    line("Compute", "vcpu", input.totalVCpu),
    line("Database memory", "dbRam", input.dbRamGb),
    line("Storage", "storage", input.storageGb),
    line("Egress", "egress", input.monthlyTransferGb),
    line("Load balancing", "lb", input.loadBalancers),
    line("Monitoring", "monitoring", input.monitoringHosts),
    line("Backup", "backup", input.backupGb),
    // DR instances are priced at two vCPU each as a planning approximation.
    line("DR compute", "vcpu", input.drInstances * 2),
  ];

  const monthlyUsd = round(lines.reduce((sum, l) => sum + l.usd, 0), 2);
  const fxRate = PRICING_DATASET.fx[input.currency] ?? 1;

  steps.push({
    label: "Monthly cost (USD)",
    formula: lines.map((l) => `${l.label} ${n(l.usd, 0)}`).join(" + "),
    result: `$${n(monthlyUsd, 2)}`,
  });
  steps.push({
    label: "Annual cost",
    formula: `monthly × 12`,
    result: `$${n(monthlyUsd * 12, 2)}`,
  });
  steps.push({
    label: "Three-year cost",
    formula: `monthly × 36`,
    result: `$${n(monthlyUsd * 36, 2)}`,
  });
  steps.push({
    label: `Cost in ${input.currency}`,
    formula: `USD × ${n(fxRate, 4)}`,
    result: `${n(monthlyUsd * fxRate, 2)} ${input.currency}/month`,
  });

  assumptions.push({
    label: "Pricing source",
    value: `${input.provider.toUpperCase()} ${input.region}, dataset ${PRICING_DATASET.version}`,
    risk: "Medium",
    note: `List prices as of ${PRICING_DATASET.lastUpdated}, before committed-use discounts and tax. ${SOURCE}.`,
  });
  if (input.currency !== "USD") {
    assumptions.push({
      label: "Currency conversion",
      value: `1 USD = ${n(fxRate, 4)} ${input.currency}`,
      risk: "Medium",
      note: `Indicative FX rate as of ${PRICING_DATASET.fxLastUpdated}. Cloud providers bill in their own currency; use their rate for a quote.`,
    });
  }

  const ageDays = Math.floor((Date.now() - Date.parse(PRICING_DATASET.lastUpdated)) / 86_400_000);
  if (Number.isFinite(ageDays) && ageDays > 180) {
    warnings.push(`The pricing dataset is ${ageDays} days old. Refresh it before using these numbers in a budget.`);
  }
  if (input.monthlyTransferGb > 5_000) {
    warnings.push("Egress above 5 TB/month is usually negotiable; ask for committed-transfer pricing.");
  }

  return {
    lines,
    monthlyUsd,
    annualUsd: round(monthlyUsd * 12, 2),
    threeYearUsd: round(monthlyUsd * 36, 2),
    monthlyLocal: round(monthlyUsd * fxRate, 2),
    annualLocal: round(monthlyUsd * 12 * fxRate, 2),
    threeYearLocal: round(monthlyUsd * 36 * fxRate, 2),
    currency: input.currency,
    fxRate,
    pricingLastUpdated: PRICING_DATASET.lastUpdated,
    fxLastUpdated: PRICING_DATASET.fxLastUpdated,
    steps,
    assumptions,
    warnings,
  };
}
