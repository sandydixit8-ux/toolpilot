import type { BoqRow } from "../types";
import { n } from "../utils";

export interface BoqContext {
  instanceCount: number;
  vCpuPerInstance: number;
  ramPerInstanceGb: number;
  os: string;
  dbEngine: string;
  dbCpuCores: number;
  dbRamGb: number;
  dbReplicas: number;
  cacheGb: number;
  storageGb: number;
  backupGb: number;
  totalMbps: number;
  haMode: string;
  drInstances: number;
  provider: string;
  region: string;
}

/**
 * Builds a procurement-ready Bill of Quantities from sized values. Every row
 * is derived from the assessment; nothing is a fixed catalogue item.
 */
export function buildBoq(ctx: BoqContext): BoqRow[] {
  const rows: BoqRow[] = [
    {
      category: "Compute",
      item: "Application Server",
      purpose: "Runs the web application / API",
      quantity: ctx.instanceCount,
      specification: `${ctx.vCpuPerInstance} vCPU, ${ctx.ramPerInstanceGb} GB RAM, ${ctx.os}, ${ctx.provider} ${ctx.region}`,
    },
    {
      category: "Database",
      item: `Database Server (${ctx.dbEngine})`,
      purpose: "Primary transactional database",
      quantity: 1,
      specification: `${ctx.dbCpuCores} vCPU, ${ctx.dbRamGb} GB RAM, managed ${ctx.dbEngine}`,
    },
  ];

  if (ctx.dbReplicas > 0) {
    rows.push({
      category: "Database",
      item: "Database Replica",
      purpose: "Read scaling and failover",
      quantity: ctx.dbReplicas,
      specification: `${ctx.dbCpuCores} vCPU, ${ctx.dbRamGb} GB RAM, streaming replication`,
    });
  }

  rows.push(
    {
      category: "Compute",
      item: "Cache Server",
      purpose: "Session store and hot-data cache",
      quantity: 1,
      specification: `${Math.max(1, Math.ceil(ctx.cacheGb))} GB RAM, Redis-compatible`,
    },
    {
      category: "Network",
      item: "Load Balancer",
      purpose: "Traffic distribution and TLS termination",
      quantity: ctx.haMode === "single" ? 1 : 2,
      specification: `Layer 7, health checks, ${n(ctx.totalMbps)} Mbps peak`,
    },
    {
      category: "Security",
      item: "Web Application Firewall",
      purpose: "OWASP rules, DDoS mitigation",
      quantity: 1,
      specification: "Managed WAF in front of the load balancer",
    },
    {
      category: "Storage",
      item: "Object Storage",
      purpose: "Uploads, media and static assets",
      quantity: 1,
      specification: `${n(ctx.storageGb)} GB provisioned, versioning enabled`,
    },
    {
      category: "Operations",
      item: "Backup Storage",
      purpose: "Encrypted backups and restore points",
      quantity: 1,
      specification: `${n(ctx.backupGb)} GB, ${ctx.haMode} retention policy`,
    },
    {
      category: "Operations",
      item: "Monitoring Stack",
      purpose: "Metrics, logs, alerting",
      quantity: 1,
      specification: "Host, application and database dashboards with alert routing",
    }
  );

  if (ctx.drInstances > 0) {
    rows.push({
      category: "Compute",
      item: "DR Compute",
      purpose: "Disaster-recovery capacity",
      quantity: ctx.drInstances,
      specification: `${ctx.vCpuPerInstance} vCPU, ${ctx.ramPerInstanceGb} GB RAM, secondary region`,
    });
  }

  return rows;
}
