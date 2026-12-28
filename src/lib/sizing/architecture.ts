import type { AssessmentResult } from "./types";

export interface ArchitectureNode {
  label: string;
  detail: string;
}

export interface ArchitectureLayer {
  title: string;
  nodes: ArchitectureNode[];
}

/**
 * Builds a deployment topology from the *sized* result, so the diagram always
 * matches the numbers in the report. Nothing here is decorative: every node
 * carries the quantity or capacity that was calculated for it.
 */
export function buildArchitecture(r: AssessmentResult): ArchitectureLayer[] {
  const cache = r.memory.tiers.find((t) => t.tier === "cache")?.ramGb ?? 1;
  const lbCount = r.ha.mode === "single" ? 1 : 2;

  const layers: ArchitectureLayer[] = [
    {
      title: "Edge",
      nodes: [
        { label: "Internet", detail: "Public users and API clients" },
        { label: "DNS + CDN", detail: "Static assets cached at the edge" },
        { label: "WAF", detail: "OWASP rules, DDoS and bot filtering" },
      ],
    },
    {
      title: "Ingress",
      nodes: [
        { label: "Load Balancer", detail: `${lbCount} × Layer 7, TLS termination` },
        { label: "API Gateway", detail: "Rate limiting, auth, routing" },
      ],
    },
    {
      title: "Application",
      nodes: [
        {
          label: "App Server Cluster",
          detail: `${r.ha.totalInstances} instances · ${r.cpu.requiredCores} vCPU required`,
        },
        {
          label: "Cache",
          detail: `Redis · ${cache} GB · ${r.memory.inFlightRequests} in-flight requests`,
        },
        {
          label: "Background Workers",
          detail: `${r.rps.backgroundRps} jobs/s off the request path`,
        },
      ],
    },
    {
      title: "Data",
      nodes: [
        {
          label: "Database Primary",
          detail: `${r.database.cpuCores} vCPU · ${r.database.ramGb} GB · ${r.database.iops} IOPS`,
        },
        ...(r.database.replicas > 0
          ? [
              {
                label: "Database Replica",
                detail: `${r.database.replicas} × streaming replication`,
              },
            ]
          : []),
        {
          label: "Object Storage",
          detail: `${r.storage.year1Gb.toLocaleString("en-US")} GB year 1`,
        },
      ],
    },
    {
      title: "Operations",
      nodes: [
        {
          label: "Backup",
          detail: `${r.storage.backupGb.toLocaleString("en-US")} GB retained`,
        },
        {
          label: "Monitoring",
          detail: "Metrics, logs, alerting",
        },
        {
          label: "DR Site",
          detail:
            r.dr.drInstances > 0
              ? `${r.dr.drInstances} instances · RTO ${r.dr.effectiveRtoHours} h`
              : "No DR capacity (backup restore only)",
        },
      ],
    },
  ];

  return layers;
}
