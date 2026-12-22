import type { DrInput, DrOutput, DrTier } from "../types";
import { n, round } from "../utils";

interface DrProfile {
  instanceFactor: number;
  storageFactor: number;
  rtoHours: number;
  rpoHours: number;
  warm: boolean;
  note: string;
}

export const DR_PROFILES: Record<DrTier, DrProfile> = {
  none: { instanceFactor: 0, storageFactor: 0, rtoHours: Infinity, rpoHours: Infinity, warm: false, note: "No DR site. Recovery depends entirely on backups." },
  cold: { instanceFactor: 0, storageFactor: 1, rtoHours: 24, rpoHours: 24, warm: false, note: "Backups and infrastructure-as-code; rebuild on demand." },
  warm: { instanceFactor: 0.25, storageFactor: 1, rtoHours: 4, rpoHours: 1, warm: true, note: "A small always-on copy that is scaled up during failover." },
  hot: { instanceFactor: 0.6, storageFactor: 1, rtoHours: 1, rpoHours: 0.25, warm: true, note: "Full-size standby with continuous replication." },
  "active-active": { instanceFactor: 1, storageFactor: 1, rtoHours: 0.05, rpoHours: 0.05, warm: true, note: "Both regions serve traffic; failover is near-instant." },
};

export function calculateDr(input: DrInput): DrOutput {
  const steps: DrOutput["steps"] = [];
  const assumptions: DrOutput["assumptions"] = [];
  const warnings: string[] = [];

  const profile = DR_PROFILES[input.tier];
  const productionInstances = Math.max(0, input.productionInstances);
  const productionStorageGb = Math.max(0, input.productionStorageGb);

  const drInstances = Math.ceil(productionInstances * profile.instanceFactor);
  const drStorageGb = round(productionStorageGb * profile.storageFactor);
  const meetsObjectives = profile.rtoHours <= input.rtoHours && profile.rpoHours <= input.rpoHours;

  steps.push({
    label: "DR instances",
    formula: `production ${productionInstances} × ${n(profile.instanceFactor * 100, 0)}%`,
    result: `${drInstances}`,
  });
  steps.push({
    label: "DR storage",
    formula: `production ${n(productionStorageGb)} GB × ${n(profile.storageFactor * 100, 0)}%`,
    result: `${n(drStorageGb)} GB`,
  });
  steps.push({
    label: "Achievable RTO / RPO",
    formula: `tier "${input.tier}"`,
    result:
      profile.rtoHours === Infinity
        ? "no target (backup restore only)"
        : `${n(profile.rtoHours, 2)} h / ${n(profile.rpoHours, 2)} h`,
  });
  steps.push({
    label: "Against your objectives",
    formula: `requested RTO ${n(input.rtoHours, 1)} h, RPO ${n(input.rpoHours, 1)} h`,
    result: meetsObjectives ? "meets objectives" : "does not meet objectives",
  });

  assumptions.push({
    label: "DR tier",
    value: input.tier,
    risk: input.tier === "none" ? "High" : "Medium",
    note: profile.note,
  });
  assumptions.push({
    label: "Replication bandwidth",
    value: `${n(input.replicationMbps)} Mbps`,
    risk: "Medium",
    note: "Continuous replication must keep up with write volume, not peak read traffic.",
  });

  if (!meetsObjectives) {
    warnings.push(
      `The "${input.tier}" DR tier cannot meet your ${n(input.rtoHours, 1)} h RTO / ${n(input.rpoHours, 1)} h RPO. Choose a hotter tier or relax the objective.`
    );
  }
  if (input.tier === "none") {
    warnings.push("No DR tier selected. A single region failure would leave no recovery path beyond restoring backups.");
  }

  return {
    tier: input.tier,
    drInstances,
    drStorageGb,
    warmStandby: profile.warm,
    effectiveRtoHours: profile.rtoHours,
    effectiveRpoHours: profile.rpoHours,
    meetsObjectives,
    steps,
    assumptions,
    warnings,
  };
}
