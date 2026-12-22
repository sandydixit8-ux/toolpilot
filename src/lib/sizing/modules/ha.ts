import type { HaInput, HaMode, HaOutput } from "../types";
import { n } from "../utils";

interface HaProfile {
  redundant: number;
  availability: number;
  failoverPercent: number;
  note: string;
}

/**
 * Availability is modelled as a design property, not a promise. The numbers
 * are typical published SLAs for each pattern, and the calculator compares the
 * design against the target the user asked for.
 */
export const HA_PROFILES: Record<HaMode, HaProfile> = {
  single: { redundant: 0, availability: 99.5, failoverPercent: 0, note: "One instance. Any restart, patch or failure is downtime." },
  "active-passive": { redundant: 1, availability: 99.9, failoverPercent: 100, note: "Standby takes over after failover; capacity is not shared while healthy." },
  "active-active": { redundant: 1, availability: 99.95, failoverPercent: 50, note: "Both nodes serve traffic; one can absorb the other at reduced capacity." },
  "n-plus-1": { redundant: 1, availability: 99.9, failoverPercent: 100, note: "One spare above the required count; simple and predictable." },
  "multi-az": { redundant: 1, availability: 99.99, failoverPercent: 100, note: "Instances spread across availability zones with automatic failover." },
  "multi-region": { redundant: 2, availability: 99.995, failoverPercent: 100, note: "Regional failure tolerance; highest cost and operational complexity." },
};

export function calculateHa(input: HaInput): HaOutput {
  const steps: HaOutput["steps"] = [];
  const assumptions: HaOutput["assumptions"] = [];
  const warnings: string[] = [];

  const profile = HA_PROFILES[input.mode];
  const required = Math.max(1, Math.ceil(input.requiredInstances));
  const redundantInstances = input.mode === "active-active" ? required : profile.redundant;
  const totalInstances = required + redundantInstances;
  const failoverCapacityPercent = totalInstances > 0 ? (redundantInstances / totalInstances) * 100 : 0;
  const meetsTarget = profile.availability >= input.availabilityTargetPercent;

  steps.push({
    label: "Production instances",
    formula: `required from CPU/RAM sizing`,
    result: `${required}`,
  });
  steps.push({
    label: "Redundant instances",
    formula: `mode "${input.mode}"`,
    result: `${redundantInstances}`,
  });
  steps.push({
    label: "Total instances",
    formula: `${required} production + ${redundantInstances} redundant`,
    result: `${totalInstances}`,
  });
  steps.push({
    label: "Failover capacity",
    formula: `redundant ÷ total = ${redundantInstances} ÷ ${totalInstances}`,
    result: `${n(failoverCapacityPercent, 0)}%`,
  });
  steps.push({
    label: "Design availability",
    formula: `mode "${input.mode}" typical SLA`,
    result: `${n(profile.availability, 3)}% vs target ${n(input.availabilityTargetPercent, 3)}%`,
  });

  assumptions.push({
    label: "Availability of each pattern",
    value: `${n(profile.availability, 3)}%`,
    risk: "Medium",
    note: profile.note,
  });

  if (!meetsTarget) {
    warnings.push(
      `"${input.mode}" typically reaches ${n(profile.availability, 3)}% availability, below your ${n(input.availabilityTargetPercent, 3)}% target. Choose a stronger pattern.`
    );
  }
  if (input.mode === "active-active" && failoverCapacityPercent >= 50) {
    warnings.push("Active-active with no spare capacity means a single failure halves throughput. Verify the remaining node can carry peak.");
  }

  return {
    mode: input.mode,
    productionInstances: required,
    redundantInstances,
    totalInstances,
    estimatedAvailabilityPercent: profile.availability,
    failoverCapacityPercent: Math.round(failoverCapacityPercent),
    meetsTarget,
    steps,
    assumptions,
    warnings,
  };
}
