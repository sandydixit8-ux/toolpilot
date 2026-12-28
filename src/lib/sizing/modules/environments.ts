import type { EnvironmentAllocation, EnvironmentInput, EnvironmentOutput, EnvironmentRow } from "../types";
import { n, round } from "../utils";

const LABEL: Record<EnvironmentAllocation["kind"], string> = {
  development: "Development",
  testing: "Testing",
  qa: "QA",
  uat: "UAT",
  staging: "Staging",
  production: "Production",
  "disaster-recovery": "Disaster Recovery",
};

/**
 * Sizes each environment independently from an explicit allocation share.
 * There is deliberately no fixed "staging is 50% of production" rule: teams
 * differ, and a hidden percentage is an assumption pretending to be a fact.
 */
export function calculateEnvironments(input: EnvironmentInput): EnvironmentOutput {
  const steps: EnvironmentOutput["steps"] = [];
  const assumptions: EnvironmentOutput["assumptions"] = [];
  const warnings: string[] = [];

  const productionInstances = Math.max(0, input.productionInstances);
  const productionStorageGb = Math.max(0, input.productionStorageGb);

  const rows: EnvironmentRow[] = input.allocations
    .filter((a) => a.enabled)
    .map((a) => ({
      kind: a.kind,
      instances: Math.ceil(productionInstances * Math.max(0, a.computeShare)),
      storageGb: round(productionStorageGb * Math.max(0, a.storageShare)),
    }));

  const totalInstances = rows.reduce((sum, r) => sum + r.instances, 0);
  const totalStorageGb = round(rows.reduce((sum, r) => sum + r.storageGb, 0));

  steps.push({
    label: "Production baseline",
    formula: `${productionInstances} instances, ${n(productionStorageGb)} GB`,
    result: "reference for every share",
  });
  for (const row of rows) {
    const alloc = input.allocations.find((a) => a.kind === row.kind);
    steps.push({
      label: `${LABEL[row.kind]} environment`,
      formula: `production × compute ${n((alloc?.computeShare ?? 0) * 100, 0)}% / storage ${n((alloc?.storageShare ?? 0) * 100, 0)}%`,
      result: `${row.instances} instances, ${n(row.storageGb)} GB`,
    });
  }
  steps.push({
    label: "Total across environments",
    formula: rows.map((r) => LABEL[r.kind]).join(" + "),
    result: `${totalInstances} instances, ${n(totalStorageGb)} GB`,
  });

  assumptions.push({
    label: "Environment shares",
    value: "set per environment",
    risk: "Low",
    note: "Shares are explicit so a reviewer can challenge them. Non-production environments often need production-like data volumes, not production-like compute.",
  });

  const production = input.allocations.find((a) => a.kind === "production");
  if (production && !production.enabled) {
    warnings.push("Production is disabled in the environment list. The totals will understate the real footprint.");
  }
  for (const a of input.allocations) {
    if (a.enabled && a.kind !== "production" && a.computeShare > 1) {
      warnings.push(`${LABEL[a.kind]} is allocated more compute than production. Confirm that is intentional.`);
    }
  }
  if (!rows.some((r) => r.kind === "production")) {
    warnings.push("No production environment is included, so the assessment has no reference workload.");
  }

  return {
    rows,
    totalInstances,
    totalStorageGb,
    steps,
    assumptions,
    warnings,
  };
}
