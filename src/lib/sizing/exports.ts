import type { AssessmentResult, TraceStep } from "./types";
import { buildArchitecture } from "./architecture";

const esc = (value: unknown): string =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const num = (value: number, dp = 2): string =>
  value.toLocaleString("en-US", { maximumFractionDigits: dp });

const money = (value: number, currency: string): string =>
  `${currency} ${num(value, 2)}`;

export function toJson(r: AssessmentResult): string {
  return JSON.stringify(r, null, 2);
}

/** One row per BOQ line, with a header. Excel and spreadsheet imports accept it. */
export function toBoqCsv(r: AssessmentResult): string {
  const header = ["Category", "Item", "Purpose", "Quantity", "Specification"];
  const rows = r.boq.map((row) => [
    row.category,
    row.item,
    row.purpose,
    String(row.quantity),
    row.specification,
  ]);
  return [header, ...rows]
    .map((cols) => cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}

/** A flat key/value CSV of every headline number, for quick review. */
export function toSummaryCsv(r: AssessmentResult): string {
  const rows: [string, string][] = [
    ["Project", r.project.projectName],
    ["Application", r.project.applicationName],
    ["Generated", r.generatedAt],
    ["Peak concurrent users", num(r.concurrency.peakConcurrentUsers, 0)],
    ["Average RPS", num(r.rps.avgRps, 3)],
    ["Peak RPS", num(r.rps.peakRps, 2)],
    ["Burst RPS", num(r.rps.burstRps, 2)],
    ["Required CPU cores", num(r.cpu.requiredCores, 0)],
    ["Application RAM (GB)", num(r.memory.appServerRamGb, 0)],
    ["Total RAM across tiers (GB)", num(r.memory.totalRamGb, 1)],
    ["Database vCPU", num(r.database.cpuCores, 0)],
    ["Database RAM (GB)", num(r.database.ramGb, 0)],
    ["Database IOPS", num(r.database.iops, 0)],
    ["Storage year 1 (GB)", num(r.storage.year1Gb, 0)],
    ["Storage year 3 (GB)", num(r.storage.year3Gb, 0)],
    ["Storage year 5 (GB)", num(r.storage.year5Gb, 0)],
    ["Peak bandwidth (Mbps)", num(r.bandwidth.totalMbps, 2)],
    ["Monthly transfer (GB)", num(r.bandwidth.monthlyTransferGb, 1)],
    ["HA mode", r.ha.mode],
    ["Total instances", num(r.ha.totalInstances, 0)],
    ["DR tier", r.dr.tier],
    ["DR instances", num(r.dr.drInstances, 0)],
    [`Monthly cost (${r.cost.currency})`, num(r.cost.monthlyLocal, 2)],
    [`Annual cost (${r.cost.currency})`, num(r.cost.annualLocal, 2)],
    [`Three-year cost (${r.cost.currency})`, num(r.cost.threeYearLocal, 2)],
    ["Pricing last updated", r.cost.pricingLastUpdated],
  ];
  return rows.map(([k, v]) => `"${k.replace(/"/g, '""')}","${v.replace(/"/g, '""')}"`).join("\r\n");
}

/** Multi-section HTML workbook that Excel opens natively. */
export function toExcelHtml(r: AssessmentResult): string {
  const section = (title: string, rows: [string, string][]) =>
    `<tr><th colspan="2" style="background:#1e293b;color:#fff;text-align:left">${esc(title)}</th></tr>` +
    rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("");

  const body = [
    section("Project", [
      ["Project", r.project.projectName],
      ["Application", r.project.applicationName],
      ["Organization", r.project.organization],
      ["Generated", new Date(r.generatedAt).toLocaleString("en-US")],
    ]),
    section("Traffic", [
      ["Peak concurrent users", num(r.concurrency.peakConcurrentUsers, 0)],
      ["Average RPS", num(r.rps.avgRps, 3)],
      ["Peak RPS", num(r.rps.peakRps, 2)],
      ["Burst RPS", num(r.rps.burstRps, 2)],
      ["Requests per day", num(r.rps.requestsPerDay, 0)],
      ["In-flight requests", num(r.memory.inFlightRequests, 2)],
    ]),
    section("Compute", [
      ["Required CPU cores", num(r.cpu.requiredCores, 0)],
      ["Application RAM (GB)", num(r.memory.appServerRamGb, 0)],
      ["Production instances", num(r.ha.productionInstances, 0)],
      ["Redundant instances", num(r.ha.redundantInstances, 0)],
      ["Total instances", num(r.ha.totalInstances, 0)],
    ]),
    section("Database", [
      ["Engine", r.project.technologyStack],
      ["vCPU", num(r.database.cpuCores, 0)],
      ["RAM (GB)", num(r.database.ramGb, 0)],
      ["Connections", num(r.database.connections, 0)],
      ["IOPS", num(r.database.iops, 0)],
      ["Replicas", num(r.database.replicas, 0)],
    ]),
    section("Storage", [
      ["Year 1 (GB)", num(r.storage.year1Gb, 0)],
      ["Year 3 (GB)", num(r.storage.year3Gb, 0)],
      ["Year 5 (GB)", num(r.storage.year5Gb, 0)],
      ["Backup (GB)", num(r.storage.backupGb, 0)],
    ]),
    section("Bandwidth", [
      ["Peak (Mbps)", num(r.bandwidth.totalMbps, 2)],
      ["Peak (Gbps)", num(r.bandwidth.totalGbps, 3)],
      ["Monthly transfer (GB)", num(r.bandwidth.monthlyTransferGb, 1)],
    ]),
    section("Cost", [
      ["Provider", r.project.hostingPreference],
      ["Currency", r.cost.currency],
      ["Monthly", num(r.cost.monthlyLocal, 2)],
      ["Annual", num(r.cost.annualLocal, 2)],
      ["Three-year", num(r.cost.threeYearLocal, 2)],
      ["Pricing last updated", r.cost.pricingLastUpdated],
    ]),
  ].join("");

  return `<!doctype html><html><head><meta charset="utf-8"></head><body><table border="1" cellspacing="0" cellpadding="4">${body}</table></body></html>`;
}

const kv = (k: string, v: string) =>
  `<tr><td>${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`;

const table = (rows: string) => `<table>${rows}</table>`;

/**
 * The full technical report. Self-contained HTML so it can be opened and
 * printed to PDF without any client-side dependency.
 */
export function toReportHtml(r: AssessmentResult): string {
  const architecture = buildArchitecture(r);
  const archHtml = architecture
    .map(
      (layer) =>
        `<h3>${esc(layer.title)}</h3>` +
        layer.nodes
          .map(
            (node) =>
              `<div class="node"><strong>${esc(node.label)}</strong><span>${esc(node.detail)}</span></div>`
          )
          .join("")
    )
    .join("");

  const assumptionRows = r.assumptions
    .map(
      (a) =>
        `<tr><td>${esc(a.label)}</td><td>${esc(a.value)}</td><td>${esc(a.risk)}</td><td>${esc(a.note)}</td></tr>`
    )
    .join("");

  const warningItems = r.warnings.length
    ? r.warnings.map((w) => `<li>${esc(w)}</li>`).join("")
    : "<li>No blocking risks were detected for the supplied inputs.</li>";

  const boqRows = r.boq
    .map(
      (row) =>
        `<tr><td>${esc(row.category)}</td><td>${esc(row.item)}</td><td>${esc(row.purpose)}</td><td>${row.quantity}</td><td>${esc(row.specification)}</td></tr>`
    )
    .join("");

  const envRows = r.environments.rows
    .map(
      (row) =>
        `<tr><td>${esc(row.kind)}</td><td>${row.instances}</td><td>${num(row.storageGb, 0)}</td></tr>`
    )
    .join("");

  const costRows = r.cost.lines
    .map((line) => kv(line.label, `${money(line.usd, "USD")} · ${line.unit}`))
    .join("");

  const traceGroups: [string, TraceStep[]][] = [
    ["Concurrency", r.concurrency.steps],
    ["Requests per second", r.rps.steps],
    ["CPU", r.cpu.steps],
    ["Memory", r.memory.steps],
    ["Storage", r.storage.steps],
    ["Bandwidth", r.bandwidth.steps],
    ["Database", r.database.steps],
    ["High availability", r.ha.steps],
    ["Disaster recovery", r.dr.steps],
    ["Cost", r.cost.steps],
  ];
  const traceSections = traceGroups
    .map(
      ([title, steps]) =>
        `<h3>${esc(title)}</h3>` +
        table(
          `<tr><th>Step</th><th>Formula</th><th>Result</th></tr>` +
            steps
              .map(
                (s) =>
                  `<tr><td>${esc(s.label)}</td><td class="mono">${esc(s.formula)}</td><td>${esc(s.result)}</td></tr>`
              )
              .join("")
        )
    )
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8">
<title>${esc(r.project.projectName)} — Infrastructure Sizing & Architecture Assessment</title>
<style>
  :root{color-scheme:light}
  body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;margin:32px;font-size:12px;line-height:1.45}
  h1{font-size:22px;margin:0 0 4px}
  h2{font-size:15px;margin:26px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}
  h3{font-size:12px;margin:14px 0 4px;color:#334155}
  table{border-collapse:collapse;width:100%;margin:6px 0 12px}
  td,th{padding:4px 8px;border-bottom:1px solid #eee;text-align:left;vertical-align:top}
  th{background:#f1f5f9}
  .muted{color:#666}
  .mono{font-family:ui-monospace,Consolas,monospace;font-size:11px}
  .node{display:inline-block;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;margin:4px 6px 4px 0}
  .node span{display:block;color:#64748b;font-size:11px}
  .warn{background:#fff7ed;border:1px solid #fed7aa;padding:10px;border-radius:6px}
  .kpi{display:inline-block;border:1px solid #e2e8f0;border-radius:6px;padding:8px 12px;margin:0 8px 8px 0;min-width:120px}
  .kpi b{display:block;font-size:16px}
  @media print{body{margin:0} h2{page-break-after:avoid} table{page-break-inside:auto}}
</style></head><body>
<h1>Web Application Infrastructure Sizing &amp; Architecture Assessment</h1>
<p class="muted">${esc(r.project.projectName)} · ${esc(r.project.applicationName)} · generated ${esc(new Date(r.generatedAt).toLocaleString("en-US"))}</p>

<h2>1. Executive Summary</h2>
<div class="kpi"><b>${num(r.concurrency.peakConcurrentUsers, 0)}</b>peak concurrent users</div>
<div class="kpi"><b>${num(r.rps.peakRps, 2)}</b>peak RPS</div>
<div class="kpi"><b>${num(r.cpu.requiredCores, 0)}</b>CPU cores</div>
<div class="kpi"><b>${num(r.ha.totalInstances, 0)}</b>app instances</div>
<div class="kpi"><b>${money(r.cost.monthlyLocal, r.cost.currency)}</b>per month</div>
<p>${esc(r.project.description || "No project description supplied.")}</p>

<h2>2. Project Overview</h2>
${table(
  kv("Project", r.project.projectName) +
    kv("Application", r.project.applicationName) +
    kv("Organization", r.project.organization) +
    kv("Industry", r.project.industry) +
    kv("Category", r.project.applicationCategory) +
    kv("Deployment", r.project.deploymentType) +
    kv("Hosting", r.project.hostingPreference) +
    kv("Region", r.project.region) +
    kv("Go-live", r.project.goLiveDate)
)}

<h2>3. Application Details</h2>
${table(kv("Technology stack", r.project.technologyStack) + kv("Environment", r.project.environment))}

<h2>4. Workload Assumptions</h2>
${table(
  kv("Registered users", num(r.input.concurrency.registeredUsers, 0)) +
    kv("Daily active users", num(r.input.concurrency.dau, 0)) +
    kv("Monthly active users", num(r.input.concurrency.mau, 0)) +
    kv(
      "Peak concurrency input",
      r.input.concurrency.peakConcurrentUsers > 0
        ? `${num(r.input.concurrency.peakConcurrentUsers, 0)} (measured)`
        : `${num(r.input.concurrency.peakConcurrentPercent, 1)}% of DAU`
    ) +
    kv("Sessions per user per day", num(r.input.concurrency.sessionsPerDay, 2)) +
    kv("Session duration", `${num(r.input.concurrency.avgSessionDurationMin, 1)} min`) +
    kv("Requests per user per minute", num(r.input.rps.requestsPerUserPerMin, 2)) +
    kv("Peak traffic multiplier", `${num(r.input.rps.peakTrafficMultiplier, 2)}×`) +
    kv("Burst multiplier", `${num(r.input.rps.burstMultiplier, 2)}×`) +
    kv("Read share", `${num(r.input.rps.readPercent, 0)}%`) +
    kv("CPU time per request", `${num(r.input.cpu.cpuMsPerRequest, 2)} ms`) +
    kv("CPU utilization target", `${num(r.input.cpu.cpuUtilTargetPercent, 0)}%`)
)}

<h2>5. Concurrent User Calculation</h2>
${table(
  kv("Peak concurrent users", num(r.concurrency.peakConcurrentUsers, 0)) +
    kv("Year 1 projection", num(r.concurrency.projections.year1, 0)) +
    kv("Year 3 projection", num(r.concurrency.projections.year3, 0)) +
    kv("Year 5 projection", num(r.concurrency.projections.year5, 0))
)}

<h2>6. Requests Per Second</h2>
${table(
  kv("Average RPS", num(r.rps.avgRps, 3)) +
    kv("Peak RPS", num(r.rps.peakRps, 2)) +
    kv("Burst RPS", num(r.rps.burstRps, 2)) +
    kv("Read RPS", num(r.rps.readRps, 2)) +
    kv("Write RPS", num(r.rps.writeRps, 2)) +
    kv("Background RPS", num(r.rps.backgroundRps, 3)) +
    kv("External calls RPS", num(r.rps.externalRps, 2))
)}

<h2>7. CPU Sizing</h2>
${table(
  kv("CPU seconds per request", num(r.cpu.cpuSecondsPerRequest, 4)) +
    kv("Raw cores", num(r.cpu.rawCores, 2)) +
    kv("After overhead", num(r.cpu.coresWithOverhead, 2)) +
    kv("Required cores", num(r.cpu.requiredCores, 0))
)}

<h2>8. RAM Sizing</h2>
${table(
  kv("In-flight requests", num(r.memory.inFlightRequests, 2)) +
    r.memory.tiers.map((t) => kv(`${t.tier} tier`, `${num(t.ramGb, 1)} GB`)).join("") +
    kv("Total RAM", `${num(r.memory.totalRamGb, 1)} GB`)
)}

<h2>9. Storage Sizing</h2>
${table(
  kv("Database", `${num(r.storage.dbGb, 0)} GB`) +
    kv("Files", `${num(r.storage.fileGb, 0)} GB`) +
    kv("Logs", `${num(r.storage.logGb, 0)} GB`) +
    kv("Backups", `${num(r.storage.backupGb, 0)} GB`) +
    kv("Year 1", `${num(r.storage.year1Gb, 0)} GB`) +
    kv("Year 3", `${num(r.storage.year3Gb, 0)} GB`) +
    kv("Year 5", `${num(r.storage.year5Gb, 0)} GB`)
)}

<h2>10. Bandwidth Sizing</h2>
${table(
  kv("Peak bandwidth", `${num(r.bandwidth.totalMbps, 2)} Mbps (${num(r.bandwidth.totalGbps, 3)} Gbps)`) +
    kv("Monthly transfer", `${num(r.bandwidth.monthlyTransferGb, 1)} GB`)
)}

<h2>11. Application Server Configuration</h2>
${table(
  kv("Production instances", num(r.ha.productionInstances, 0)) +
    kv("Redundant instances", num(r.ha.redundantInstances, 0)) +
    kv("Total instances", num(r.ha.totalInstances, 0)) +
    kv("Application RAM per server", `${num(r.memory.appServerRamGb, 0)} GB`)
)}

<h2>12. Database Architecture</h2>
${table(
  kv("vCPU", num(r.database.cpuCores, 0)) +
    kv("RAM", `${num(r.database.ramGb, 0)} GB`) +
    kv("Connections", num(r.database.connections, 0)) +
    kv("IOPS", num(r.database.iops, 0)) +
    kv("Throughput", `${num(r.database.throughputMbps, 2)} Mbps`) +
    kv("Replicas", num(r.database.replicas, 0))
)}

<h2>13. Network Architecture</h2>
${archHtml}

<h2>14. High Availability</h2>
${table(
  kv("Mode", r.ha.mode) +
    kv("Estimated availability", `${num(r.ha.estimatedAvailabilityPercent, 3)}%`) +
    kv("Meets target", r.ha.meetsTarget ? "Yes" : "No") +
    kv("Failover capacity", `${num(r.ha.failoverCapacityPercent, 0)}%`)
)}

<h2>15. Disaster Recovery</h2>
${table(
  kv("Tier", r.dr.tier) +
    kv("DR instances", num(r.dr.drInstances, 0)) +
    kv("DR storage", `${num(r.dr.drStorageGb, 0)} GB`) +
    kv("Effective RTO", `${num(r.dr.effectiveRtoHours, 2)} h`) +
    kv("Effective RPO", `${num(r.dr.effectiveRpoHours, 2)} h`) +
    kv("Meets objectives", r.dr.meetsObjectives ? "Yes" : "No")
)}

<h2>16. Environment-wise Infrastructure</h2>
${table(`<tr><th>Environment</th><th>Instances</th><th>Storage (GB)</th></tr>${envRows}`)}

<h2>17. Cloud Cost Estimation</h2>
${table(costRows + kv("Monthly", money(r.cost.monthlyLocal, r.cost.currency)) + kv("Annual", money(r.cost.annualLocal, r.cost.currency)) + kv("Three-year", money(r.cost.threeYearLocal, r.cost.currency)) + kv("Pricing last updated", r.cost.pricingLastUpdated))}

<h2>18. Detailed Infrastructure BOQ</h2>
${table(`<tr><th>Category</th><th>Item</th><th>Purpose</th><th>Qty</th><th>Specification</th></tr>${boqRows}`)}

<h2>19. Architecture Diagram</h2>
${archHtml}

<h2>20. Risk and Assumption Register</h2>
<div class="warn"><strong>Warnings</strong><ul>${warningItems}</ul></div>
${table(`<tr><th>Assumption</th><th>Value</th><th>Risk</th><th>Note</th></tr>${assumptionRows}`)}

<h2>21. Technical Recommendations</h2>
<ul>
${r.warnings.length ? r.warnings.map((w) => `<li>${esc(w)}</li>`).join("") : "<li>Inputs are internally consistent. Validate CPU time per request and database IOPS with a load test before procurement.</li>"}
<li>Replace every planning constant in the assumption register with a measured value as soon as one is available.</li>
<li>Re-run this assessment after each release that changes the request mix or payload size.</li>
</ul>

<h2>Appendix: Calculation Trace</h2>
${traceSections}

<p class="muted">Generated by ServerSizer Pro. Prices are indicative list prices as of ${esc(r.cost.pricingLastUpdated)} and exclude tax and committed-use discounts.</p>
</body></html>`;
}

/** Named export so the UI can reuse the exact same escaping in previews. */
export { esc as escapeHtml, num as formatNumber, money as formatMoney };
