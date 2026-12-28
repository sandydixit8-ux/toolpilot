"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  defaultAssessmentInput,
  normalizeAssessmentInput,
  runAssessment,
  buildArchitecture,
  toJson,
  toBoqCsv,
  toSummaryCsv,
  toExcelHtml,
  toReportHtml,
  PROVIDER_REGIONS,
} from "@/lib/sizing";
import type {
  AssessmentInput,
  CloudProvider,
  Currency,
  DatabaseEngine,
  DrTier,
  EnvironmentAllocation,
  EnvironmentKind,
  HaMode,
} from "@/lib/sizing";
import type { ProjectSummary } from "@/lib/sizing/projects";
import { cn } from "@/lib/utils";
import { TextField, NumberField, SelectField, FieldGroup, AdvancedOnly } from "./fields";
import { ProjectsPanel } from "./projects-panel";
import {
  Kpi,
  KpiGrid,
  SectionCard,
  TraceTable,
  AssumptionTable,
  WarningsList,
  ArchitectureView,
  BoqTable,
  DataTable,
} from "./panels";

type ObjectSection =
  | "project"
  | "concurrency"
  | "rps"
  | "cpu"
  | "memory"
  | "storage"
  | "bandwidth"
  | "database"
  | "ha"
  | "dr"
  | "pricing";

type ViewKey =
  | "setup"
  | "projects"
  | "overview"
  | "traffic"
  | "compute"
  | "database"
  | "storage"
  | "network"
  | "resilience"
  | "cost"
  | "architecture"
  | "boq"
  | "report"
  | "scenarios";

const NAV: { key: ViewKey; label: string; group: "Setup" | "Results" }[] = [
  { key: "setup", label: "Setup", group: "Setup" },
  { key: "projects", label: "Projects", group: "Setup" },
  { key: "overview", label: "Overview", group: "Results" },
  { key: "traffic", label: "Users & traffic", group: "Results" },
  { key: "compute", label: "CPU & RAM", group: "Results" },
  { key: "database", label: "Database", group: "Results" },
  { key: "storage", label: "Storage", group: "Results" },
  { key: "network", label: "Bandwidth", group: "Results" },
  { key: "resilience", label: "HA & DR", group: "Results" },
  { key: "cost", label: "Cloud cost", group: "Results" },
  { key: "architecture", label: "Architecture", group: "Results" },
  { key: "boq", label: "BOQ", group: "Results" },
  { key: "report", label: "Report", group: "Results" },
  { key: "scenarios", label: "Scenarios", group: "Results" },
];

const CATEGORIES = [
  "Corporate Website",
  "E-commerce",
  "SaaS Platform",
  "ERP",
  "CRM",
  "Government Portal",
  "Healthcare Platform",
  "Education Portal",
  "Banking Application",
  "Mobile Application Backend",
  "API Platform",
  "AI/ML Platform",
  "Data Analytics Platform",
  "IoT Platform",
  "Content Management System",
  "Custom Application",
];

const PROVIDERS: { value: CloudProvider; label: string }[] = [
  { value: "aws", label: "Amazon Web Services" },
  { value: "azure", label: "Microsoft Azure" },
  { value: "gcp", label: "Google Cloud Platform" },
  { value: "oracle", label: "Oracle Cloud Infrastructure" },
  { value: "private", label: "Private Cloud" },
  { value: "onprem", label: "On-Premises" },
];

const CURRENCIES: Currency[] = ["USD", "INR", "GBP", "EUR", "AED"];

const ENGINES: { value: DatabaseEngine; label: string }[] = [
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "mssql", label: "Microsoft SQL Server" },
  { value: "oracle", label: "Oracle Database" },
  { value: "mongodb", label: "MongoDB" },
  { value: "redis", label: "Redis" },
  { value: "elasticsearch", label: "Elasticsearch" },
];

const HA_MODES: { value: HaMode; label: string }[] = [
  { value: "single", label: "Single server" },
  { value: "active-passive", label: "Active-Passive" },
  { value: "active-active", label: "Active-Active" },
  { value: "n-plus-1", label: "N+1" },
  { value: "multi-az", label: "Multi-AZ" },
  { value: "multi-region", label: "Multi-Region" },
];

const DR_TIERS: { value: DrTier; label: string }[] = [
  { value: "none", label: "None (backup restore only)" },
  { value: "cold", label: "Cold DR" },
  { value: "warm", label: "Warm DR" },
  { value: "hot", label: "Hot DR" },
  { value: "active-active", label: "Active-Active DR" },
];

const BACKUP_FREQUENCIES: { value: "hourly" | "daily" | "weekly" | "monthly"; label: string }[] = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const ENV_ORDER: EnvironmentKind[] = [
  "development",
  "testing",
  "qa",
  "uat",
  "staging",
  "production",
  "disaster-recovery",
];

const ENV_LABELS: Record<EnvironmentKind, string> = {
  development: "Development",
  testing: "Testing",
  qa: "QA",
  uat: "UAT",
  staging: "Staging",
  production: "Production",
  "disaster-recovery": "Disaster Recovery",
};

const SCENARIO_SIZES = [100, 500, 1_000, 5_000, 10_000, 50_000, 100_000];

const fmt = (value: number, dp = 0) =>
  value.toLocaleString("en-US", { maximumFractionDigits: dp });

const money = (value: number, currency: string) => `${currency} ${fmt(value, 2)}`;

export function ServerSizerWorkspace() {
  const [input, setInput] = useState<AssessmentInput>(() => defaultAssessmentInput());
  const [view, setView] = useState<ViewKey>("setup");
  const [mode, setMode] = useState<"beginner" | "advanced" | "pmo">("advanced");

  const result = useMemo(() => runAssessment(input), [input]);
  const architecture = useMemo(() => buildArchitecture(result), [result]);
  const showAdvanced = mode !== "beginner";

  const { status: sessionStatus } = useSession();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsMessage, setProjectsMessage] = useState<string | null>(null);
  const [saveName, setSaveName] = useState("");
  const [projectBusy, setProjectBusy] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const projectsStatus: "loading" | "authenticated" | "unauthenticated" =
    sessionStatus === "loading" ? "loading" : sessionStatus === "authenticated" ? "authenticated" : "unauthenticated";

  const readError = async (response: Response): Promise<string> => {
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      return body?.error?.message ?? `Request failed (${response.status}).`;
    } catch {
      return `Request failed (${response.status}).`;
    }
  };

  const refreshProjects = useCallback(async () => {
    if (sessionStatus !== "authenticated") return;
    setProjectsLoading(true);
    setProjectsMessage(null);
    try {
      const response = await fetch("/api/tools/server-sizer/projects", { cache: "no-store" });
      if (!response.ok) {
        setProjectsMessage(await readError(response));
        return;
      }
      const body = (await response.json()) as { data?: ProjectSummary[] };
      setProjects(body.data ?? []);
    } catch {
      setProjectsMessage("Could not reach the projects service. Check your connection and retry.");
    } finally {
      setProjectsLoading(false);
    }
  }, [sessionStatus]);

  useEffect(() => {
    if (sessionStatus === "authenticated") void refreshProjects();
  }, [sessionStatus, refreshProjects]);

  const saveProject = async () => {
    if (sessionStatus !== "authenticated") {
      setProjectsMessage("Sign in to save this assessment.");
      return;
    }
    setProjectBusy(true);
    setProjectsMessage(null);
    try {
      const response = await fetch("/api/tools/server-sizer/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: saveName.trim() || undefined, input }),
      });
      if (!response.ok) {
        setProjectsMessage(await readError(response));
        return;
      }
      const body = (await response.json()) as { data?: { id: string; name: string } };
      setActiveProjectId(body.data?.id ?? null);
      setSaveName("");
      setProjectsMessage(`Saved “${body.data?.name ?? "project"}”.`);
      await refreshProjects();
    } catch {
      setProjectsMessage("The save request failed. Your assessment is unchanged.");
    } finally {
      setProjectBusy(false);
    }
  };

  const openProject = async (id: string) => {
    setProjectBusy(true);
    setProjectsMessage(null);
    try {
      const response = await fetch(`/api/tools/server-sizer/projects/${id}`, { cache: "no-store" });
      if (!response.ok) {
        setProjectsMessage(await readError(response));
        return;
      }
      const body = (await response.json()) as { data?: { name: string; input: unknown } };
      if (!body.data) {
        setProjectsMessage("That project could not be loaded.");
        return;
      }
      setInput(normalizeAssessmentInput(body.data.input));
      setActiveProjectId(id);
      setSaveName(body.data.name);
      setProjectsMessage(`Opened “${body.data.name}”.`);
      setView("setup");
    } catch {
      setProjectsMessage("The project could not be loaded. Check your connection and retry.");
    } finally {
      setProjectBusy(false);
    }
  };

  const deleteProject = async (id: string) => {
    if (typeof window !== "undefined" && !window.confirm("Archive this project? It will be removed from your list.")) {
      return;
    }
    setProjectBusy(true);
    setProjectsMessage(null);
    try {
      const response = await fetch(`/api/tools/server-sizer/projects/${id}`, { method: "DELETE" });
      if (!response.ok) {
        setProjectsMessage(await readError(response));
        return;
      }
      if (activeProjectId === id) setActiveProjectId(null);
      setProjectsMessage("Project archived.");
      await refreshProjects();
    } catch {
      setProjectsMessage("The delete request failed.");
    } finally {
      setProjectBusy(false);
    }
  };

  const duplicateProject = async (id: string) => {
    setProjectBusy(true);
    setProjectsMessage(null);
    try {
      const response = await fetch(`/api/tools/server-sizer/projects/${id}/duplicate`, { method: "POST" });
      if (!response.ok) {
        setProjectsMessage(await readError(response));
        return;
      }
      setProjectsMessage("Project duplicated.");
      await refreshProjects();
    } catch {
      setProjectsMessage("The duplicate request failed.");
    } finally {
      setProjectBusy(false);
    }
  };

  const update = <K extends ObjectSection>(key: K, patch: Partial<AssessmentInput[K]>) => {
    setInput((prev) => ({
      ...prev,
      [key]: { ...(prev[key] as Record<string, unknown>), ...(patch as Record<string, unknown>) },
    }));
  };

  const setEnv = (kind: EnvironmentKind, patch: Partial<EnvironmentAllocation>) => {
    setInput((prev) => {
      const exists = prev.environments.some((e) => e.kind === kind);
      const environments = exists
        ? prev.environments.map((e) => (e.kind === kind ? { ...e, ...patch } : e))
        : [...prev.environments, { kind, computeShare: 0, storageShare: 0, enabled: true, ...patch }];
      return { ...prev, environments };
    });
  };

  const envOf = (kind: EnvironmentKind): EnvironmentAllocation =>
    input.environments.find((e) => e.kind === kind) ?? {
      kind,
      computeShare: 0,
      storageShare: 0,
      enabled: false,
    };

  const scenarios = useMemo(
    () =>
      SCENARIO_SIZES.map((users) => {
        const r = runAssessment({
          ...input,
          concurrency: {
            ...input.concurrency,
            registeredUsers: Math.max(input.concurrency.registeredUsers, users * 10),
            dau: users,
            mau: users * 3,
            peakConcurrentUsers: 0,
          },
        });
        return { users, r };
      }),
    [input]
  );

  const download = (filename: string, mime: string, content: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
  };

  const safeName = (input.project.projectName || "server-sizing")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  const printReport = () => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(toReportHtml(result));
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 1_500);
    }, 300);
  };

  const regionOptions = (PROVIDER_REGIONS[input.pricing.provider] ?? ["us-east-1"]).map((r) => ({
    value: r,
    label: r,
  }));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">ServerSizer Pro</p>
            <h1 className="text-lg font-semibold">Universal infrastructure sizing</h1>
            <p className="text-xs text-muted-foreground">
              Calculate · Architect · Optimize · Scale — every number shows its formula.
            </p>
            <Link
              href="/server-sizer/guide"
              className="mt-1 inline-block text-xs font-medium text-primary hover:underline"
            >
              Read the sizing guide →
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["beginner", "advanced", "pmo"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  if (m === "pmo") setView("boq");
                  if (m === "beginner") setView("setup");
                }}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition",
                  mode === m
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                )}
              >
                {m === "pmo" ? "PMO / Tender" : m === "beginner" ? "Beginner" : "Architect"}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setInput(defaultAssessmentInput());
                setView("setup");
              }}
              className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:flex">
        <nav className="mb-4 flex gap-1 overflow-x-auto pb-1 lg:mb-0 lg:w-52 lg:flex-col lg:overflow-visible">
          {(["Setup", "Results"] as const).map((group) => (
            <div key={group} className="flex gap-1 lg:flex-col">
              <p className="hidden px-3 pt-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 lg:block">
                {group}
              </p>
              {NAV.filter((n) => n.group === group).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setView(item.key)}
                  aria-current={view === item.key ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium transition",
                    view === item.key
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <main className="min-w-0 flex-1 space-y-5">
          {view === "setup" && (
            <SetupView
              input={input}
              update={update}
              setInput={setInput}
              setEnv={setEnv}
              envOf={envOf}
              showAdvanced={showAdvanced}
              regionOptions={regionOptions}
            />
          )}

          {view === "projects" && (
            <ProjectsPanel
              status={projectsStatus}
              projects={projects}
              loading={projectsLoading}
              message={projectsMessage}
              saveName={saveName}
              busy={projectBusy}
              onSaveName={setSaveName}
              onSave={saveProject}
              onRefresh={refreshProjects}
              onOpen={openProject}
              onDelete={deleteProject}
              onDuplicate={duplicateProject}
            />
          )}

          {view === "overview" && (
            <>
              <KpiGrid>
                <Kpi label="Peak concurrent users" value={fmt(result.concurrency.peakConcurrentUsers)} hint={`${fmt(input.concurrency.dau)} DAU`} />
                <Kpi label="Peak RPS" value={fmt(result.rps.peakRps, 2)} unit="req/s" hint={`${fmt(result.rps.burstRps, 2)} burst`} />
                <Kpi label="Required CPU" value={fmt(result.cpu.requiredCores)} unit="cores" hint={`at ${fmt(input.cpu.cpuUtilTargetPercent)}% target`} />
                <Kpi label="App instances" value={fmt(result.ha.totalInstances)} hint={`${result.ha.mode} · ${result.ha.productionInstances} production`} />
                <Kpi label="Database" value={`${fmt(result.database.cpuCores)} vCPU`} hint={`${fmt(result.database.ramGb)} GB RAM`} />
                <Kpi label="Storage (year 1)" value={fmt(result.storage.year1Gb)} unit="GB" hint={`${fmt(result.storage.year5Gb)} GB at year 5`} />
                <Kpi label="Peak bandwidth" value={fmt(result.bandwidth.totalMbps, 1)} unit="Mbps" hint={`${fmt(result.bandwidth.monthlyTransferGb, 0)} GB / month`} />
                <Kpi label="Estimated cost" value={money(result.cost.monthlyLocal, result.cost.currency)} hint="per month, list price" />
              </KpiGrid>

              <SectionCard title="Risks and validation" description="Warnings are generated by the engine, not hidden in the UI.">
                <WarningsList warnings={result.warnings} />
              </SectionCard>

              <SectionCard title="How the headline numbers were derived">
                <div className="space-y-6">
                  <TraceTable steps={result.concurrency.steps} />
                  <TraceTable steps={result.cpu.steps} />
                </div>
              </SectionCard>
            </>
          )}

          {view === "traffic" && (
            <>
              <KpiGrid>
                <Kpi label="Average RPS" value={fmt(result.rps.avgRps, 3)} unit="req/s" />
                <Kpi label="Peak RPS" value={fmt(result.rps.peakRps, 2)} unit="req/s" />
                <Kpi label="Burst RPS" value={fmt(result.rps.burstRps, 2)} unit="req/s" />
                <Kpi label="Requests / day" value={fmt(result.rps.requestsPerDay)} />
              </KpiGrid>
              <SectionCard title="Concurrency" description="Registered users are never treated as simultaneous users.">
                <TraceTable steps={result.concurrency.steps} />
              </SectionCard>
              <SectionCard title="Request rate" description="Peak drives capacity; average drives transfer volume.">
                <TraceTable steps={result.rps.steps} />
              </SectionCard>
              <SectionCard title="Traffic assumptions">
                <AssumptionTable assumptions={[...result.concurrency.assumptions, ...result.rps.assumptions]} />
              </SectionCard>
            </>
          )}

          {view === "compute" && (
            <>
              <KpiGrid>
                <Kpi label="Required CPU" value={fmt(result.cpu.requiredCores)} unit="cores" />
                <Kpi label="Application RAM" value={fmt(result.memory.appServerRamGb)} unit="GB" hint="per server, rounded up" />
                <Kpi label="In-flight requests" value={fmt(result.memory.inFlightRequests, 1)} hint="Little's Law" />
                <Kpi label="Total RAM (all tiers)" value={fmt(result.memory.totalRamGb, 1)} unit="GB" />
              </KpiGrid>
              <SectionCard title="CPU sizing">
                <TraceTable steps={result.cpu.steps} />
              </SectionCard>
              <SectionCard title="RAM by tier">
                <DataTable
                  head={["Tier", "RAM (GB)", "Notes"]}
                  rows={result.memory.tiers.map((t) => [t.tier, fmt(t.ramGb, 1), t.note])}
                />
              </SectionCard>
              <SectionCard title="Memory sizing">
                <TraceTable steps={result.memory.steps} />
              </SectionCard>
              <SectionCard title="Compute assumptions">
                <AssumptionTable assumptions={[...result.cpu.assumptions, ...result.memory.assumptions]} />
              </SectionCard>
            </>
          )}

          {view === "database" && (
            <>
              <KpiGrid>
                <Kpi label="Database vCPU" value={fmt(result.database.cpuCores)} />
                <Kpi label="Database RAM" value={fmt(result.database.ramGb)} unit="GB" />
                <Kpi label="Connections" value={fmt(result.database.connections)} />
                <Kpi label="IOPS" value={fmt(result.database.iops)} />
              </KpiGrid>
              <SectionCard title="Database sizing" description="Databases are sized with engine-specific constants, not the application formula.">
                <TraceTable steps={result.database.steps} />
              </SectionCard>
              <SectionCard title="Database assumptions">
                <AssumptionTable assumptions={result.database.assumptions} />
              </SectionCard>
            </>
          )}

          {view === "storage" && (
            <>
              <KpiGrid>
                <Kpi label="Year 1" value={fmt(result.storage.year1Gb)} unit="GB" />
                <Kpi label="Year 3" value={fmt(result.storage.year3Gb)} unit="GB" />
                <Kpi label="Year 5" value={fmt(result.storage.year5Gb)} unit="GB" />
                <Kpi label="Backups" value={fmt(result.storage.backupGb)} unit="GB" />
              </KpiGrid>
              <SectionCard title="Storage breakdown">
                <DataTable
                  head={["Component", "Capacity (GB)"]}
                  rows={[
                    ["Database", fmt(result.storage.dbGb)],
                    ["File uploads", fmt(result.storage.fileGb)],
                    ["Logs", fmt(result.storage.logGb)],
                    ["Backups", fmt(result.storage.backupGb)],
                    ["Archive", fmt(result.storage.archiveGb)],
                    ["Primary (with replication)", fmt(result.storage.primaryGb)],
                  ]}
                />
              </SectionCard>
              <SectionCard title="Storage projection">
                <TraceTable steps={result.storage.steps} />
              </SectionCard>
              <SectionCard title="Storage assumptions">
                <AssumptionTable assumptions={result.storage.assumptions} />
              </SectionCard>
            </>
          )}

          {view === "network" && (
            <>
              <KpiGrid>
                <Kpi label="Peak bandwidth" value={fmt(result.bandwidth.totalMbps, 2)} unit="Mbps" />
                <Kpi label="Peak bandwidth" value={fmt(result.bandwidth.totalGbps, 3)} unit="Gbps" />
                <Kpi label="Monthly transfer" value={fmt(result.bandwidth.monthlyTransferGb, 1)} unit="GB" />
                <Kpi label="Load balancers" value={result.ha.mode === "single" ? "1" : "2"} hint="Layer 7, TLS termination" />
              </KpiGrid>
              <SectionCard title="Bandwidth sizing" description="Peak RPS sizes the link; average RPS sizes monthly egress.">
                <TraceTable steps={result.bandwidth.steps} />
              </SectionCard>
              <SectionCard title="Bandwidth assumptions">
                <AssumptionTable assumptions={result.bandwidth.assumptions} />
              </SectionCard>
            </>
          )}

          {view === "resilience" && (
            <>
              <KpiGrid>
                <Kpi label="HA mode" value={result.ha.mode} hint={`${fmt(result.ha.estimatedAvailabilityPercent, 3)}% design availability`} />
                <Kpi label="Total instances" value={fmt(result.ha.totalInstances)} hint={`${result.ha.redundantInstances} redundant`} />
                <Kpi label="DR tier" value={result.dr.tier} hint={`${fmt(result.dr.drInstances)} DR instances`} />
                <Kpi label="Meets objectives" value={result.dr.meetsObjectives ? "Yes" : "No"} hint={`RTO ${fmt(result.dr.effectiveRtoHours, 2)} h · RPO ${fmt(result.dr.effectiveRpoHours, 2)} h`} />
              </KpiGrid>
              <SectionCard title="High availability">
                <TraceTable steps={result.ha.steps} />
              </SectionCard>
              <SectionCard title="Disaster recovery">
                <TraceTable steps={result.dr.steps} />
              </SectionCard>
              <SectionCard title="Environment-wise infrastructure">
                <DataTable
                  head={["Environment", "Instances", "Storage (GB)"]}
                  rows={result.environments.rows.map((row) => [
                    ENV_LABELS[row.kind],
                    fmt(row.instances),
                    fmt(row.storageGb),
                  ])}
                />
              </SectionCard>
            </>
          )}

          {view === "cost" && (
            <>
              <KpiGrid>
                <Kpi label="Monthly" value={money(result.cost.monthlyLocal, result.cost.currency)} hint={`${money(result.cost.monthlyUsd, "USD")} list`} />
                <Kpi label="Annual" value={money(result.cost.annualLocal, result.cost.currency)} />
                <Kpi label="Three-year" value={money(result.cost.threeYearLocal, result.cost.currency)} />
                <Kpi label="Pricing vintage" value={result.cost.pricingLastUpdated} hint={`FX ${result.cost.fxLastUpdated}`} />
              </KpiGrid>
              <SectionCard title="Cost lines" description="Every line carries its unit and source. Prices are indicative list prices.">
                <DataTable
                  head={["Line", "USD / month", "Unit"]}
                  rows={result.cost.lines.map((l) => [l.label, fmt(l.usd, 2), l.unit])}
                />
              </SectionCard>
              <SectionCard title="Cost derivation">
                <TraceTable steps={result.cost.steps} />
              </SectionCard>
              <SectionCard title="Pricing assumptions">
                <AssumptionTable assumptions={result.cost.assumptions} />
              </SectionCard>
            </>
          )}

          {view === "architecture" && (
            <SectionCard
              title="Reference architecture"
              description="Generated from the sized result, so the topology matches the numbers."
            >
              <ArchitectureView layers={architecture} />
            </SectionCard>
          )}

          {view === "boq" && (
            <SectionCard
              title="Infrastructure bill of quantities"
              description="Procurement-ready rows derived from the assessment."
              actions={
                <div className="flex flex-wrap gap-2">
                  <ExportButton onClick={() => download(`${safeName}-boq.csv`, "text/csv", toBoqCsv(result))}>
                    BOQ CSV
                  </ExportButton>
                  <ExportButton onClick={() => download(`${safeName}-summary.csv`, "text/csv", toSummaryCsv(result))}>
                    Summary CSV
                  </ExportButton>
                  <ExportButton onClick={() => download(`${safeName}.xls`, "application/vnd.ms-excel", toExcelHtml(result))}>
                    Excel
                  </ExportButton>
                </div>
              }
            >
              <BoqTable rows={result.boq} />
            </SectionCard>
          )}

          {view === "report" && (
            <>
              <SectionCard
                title="Technical report"
                description="A 21-section assessment with the full calculation trace and assumption register."
                actions={
                  <div className="flex flex-wrap gap-2">
                    <ExportButton onClick={printReport} primary>
                      Print / Save PDF
                    </ExportButton>
                    <ExportButton onClick={() => download(`${safeName}.xls`, "application/vnd.ms-excel", toExcelHtml(result))}>
                      Excel
                    </ExportButton>
                    <ExportButton onClick={() => download(`${safeName}.json`, "application/json", toJson(result))}>
                      JSON
                    </ExportButton>
                  </div>
                }
              >
                <div className="space-y-6">
                  <WarningsList warnings={result.warnings} />
                  <div>
                    <h3 className="mb-2 text-sm font-semibold">Risk and assumption register</h3>
                    <AssumptionTable assumptions={result.assumptions} />
                  </div>
                </div>
              </SectionCard>

              <SectionCard title="Calculation trace" description="Every module, formula and result.">
                <div className="space-y-6">
                  {[
                    ["Concurrency", result.concurrency.steps],
                    ["Requests per second", result.rps.steps],
                    ["CPU", result.cpu.steps],
                    ["Memory", result.memory.steps],
                    ["Storage", result.storage.steps],
                    ["Bandwidth", result.bandwidth.steps],
                    ["Database", result.database.steps],
                    ["High availability", result.ha.steps],
                    ["Disaster recovery", result.dr.steps],
                    ["Environments", result.environments.steps],
                    ["Cost", result.cost.steps],
                  ].map(([title, steps]) => (
                    <div key={title as string}>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {title as string}
                      </h3>
                      <TraceTable steps={steps as typeof result.cpu.steps} />
                    </div>
                  ))}
                </div>
              </SectionCard>
            </>
          )}

          {view === "scenarios" && (
            <SectionCard
              title="Scenario comparison"
              description="The same application at different audience sizes. Values are recomputed, not extrapolated."
            >
              <div className="space-y-6">
                <DataTable
                  head={["DAU", "Peak users", "Peak RPS", "CPU cores", "Instances", "DB RAM", "Monthly cost"]}
                  rows={scenarios.map(({ users, r }) => [
                    fmt(users),
                    fmt(r.concurrency.peakConcurrentUsers),
                    fmt(r.rps.peakRps, 2),
                    fmt(r.cpu.requiredCores),
                    fmt(r.ha.totalInstances),
                    `${fmt(r.database.ramGb)} GB`,
                    money(r.cost.monthlyLocal, r.cost.currency),
                  ])}
                />
                <div className="space-y-3">
                  {scenarios.map(({ users, r }) => {
                    const max = Math.max(...scenarios.map((s) => s.r.cost.monthlyUsd), 1);
                    return (
                      <div key={users} className="flex items-center gap-3">
                        <span className="w-20 shrink-0 text-xs tabular-nums text-muted-foreground">{fmt(users)}</span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-accent">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${Math.max(2, (r.cost.monthlyUsd / max) * 100)}%` }}
                            title={`${money(r.cost.monthlyLocal, r.cost.currency)} per month`}
                          />
                        </div>
                        <span className="w-28 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                          {money(r.cost.monthlyLocal, r.cost.currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </SectionCard>
          )}
        </main>
      </div>
    </div>
  );
}

function ExportButton({
  onClick,
  children,
  primary,
}: {
  onClick: () => void;
  children: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-1.5 text-xs font-medium transition",
        primary
          ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
          : "border-border bg-background text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}

function SetupView({
  input,
  update,
  setInput,
  setEnv,
  envOf,
  showAdvanced,
  regionOptions,
}: {
  input: AssessmentInput;
  update: <K extends ObjectSection>(key: K, patch: Partial<AssessmentInput[K]>) => void;
  setInput: React.Dispatch<React.SetStateAction<AssessmentInput>>;
  setEnv: (kind: EnvironmentKind, patch: Partial<EnvironmentAllocation>) => void;
  envOf: (kind: EnvironmentKind) => EnvironmentAllocation;
  showAdvanced: boolean;
  regionOptions: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-5">
      <FieldGroup title="Project profile" description="Identifies the assessment. Nothing here changes the math." columns={3}>
        <TextField label="Project name" value={input.project.projectName} onChange={(v) => update("project", { projectName: v })} />
        <TextField label="Application name" value={input.project.applicationName} onChange={(v) => update("project", { applicationName: v })} />
        <TextField label="Organization" value={input.project.organization} onChange={(v) => update("project", { organization: v })} />
        <SelectField
          label="Application category"
          value={input.project.applicationCategory}
          onChange={(v) => update("project", { applicationCategory: v })}
          options={CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
        <TextField label="Technology stack" value={input.project.technologyStack} onChange={(v) => update("project", { technologyStack: v })} />
        <TextField label="Go-live date" value={input.project.goLiveDate} onChange={(v) => update("project", { goLiveDate: v })} placeholder="2027-01-15" />
      </FieldGroup>

      <FieldGroup title="Audience and concurrency" description="Registered users are not concurrent users. Peak is derived from DAU unless you enter a measured value.">
        <NumberField label="Registered users" value={input.concurrency.registeredUsers} onChange={(v) => update("concurrency", { registeredUsers: v })} min={0} />
        <NumberField label="Daily active users" value={input.concurrency.dau} onChange={(v) => update("concurrency", { dau: v })} min={0} />
        <NumberField label="Monthly active users" value={input.concurrency.mau} onChange={(v) => update("concurrency", { mau: v })} min={0} />
        <NumberField label="Peak concurrency" value={input.concurrency.peakConcurrentPercent} onChange={(v) => update("concurrency", { peakConcurrentPercent: v })} unit="% of DAU" min={0.01} max={100} step={0.1} />
        <NumberField label="Measured peak users" value={input.concurrency.peakConcurrentUsers} onChange={(v) => update("concurrency", { peakConcurrentUsers: v })} hint="0 = derive from percentage" min={0} />
        <NumberField label="Session duration" value={input.concurrency.avgSessionDurationMin} onChange={(v) => update("concurrency", { avgSessionDurationMin: v })} unit="min" min={0} step={0.5} />
        <NumberField label="Sessions per user" value={input.concurrency.sessionsPerDay} onChange={(v) => update("concurrency", { sessionsPerDay: v })} unit="per day" min={0} step={0.1} />
        <NumberField label="Annual growth" value={input.concurrency.annualGrowthPercent} onChange={(v) => update("concurrency", { annualGrowthPercent: v })} unit="%" min={0} step={5} />
      </FieldGroup>

      <FieldGroup title="Request workload" description="Requests per user per minute is the single largest traffic driver.">
        <NumberField label="Requests per user" value={input.rps.requestsPerUserPerMin} onChange={(v) => update("rps", { requestsPerUserPerMin: v })} unit="per min" min={0} step={0.1} />
        <NumberField label="Peak traffic multiplier" value={input.rps.peakTrafficMultiplier} onChange={(v) => update("rps", { peakTrafficMultiplier: v })} unit="×" min={1} step={0.1} />
        <NumberField label="Burst multiplier" value={input.rps.burstMultiplier} onChange={(v) => update("rps", { burstMultiplier: v })} unit="× peak" min={1} step={0.1} />
        <NumberField label="Read share" value={input.rps.readPercent} onChange={(v) => update("rps", { readPercent: v })} unit="%" min={0} max={100} />
        <NumberField label="Background jobs" value={input.rps.backgroundJobsPerMin} onChange={(v) => update("rps", { backgroundJobsPerMin: v })} unit="per min" min={0} />
        <NumberField label="External calls" value={input.rps.externalCallsPerRequest} onChange={(v) => update("rps", { externalCallsPerRequest: v })} unit="per request" min={0} step={0.1} />
      </FieldGroup>

      <FieldGroup title="CPU and memory" description="CPU time per request must come from a profiler or benchmark, not from RPS alone.">
        <NumberField label="CPU time per request" value={input.cpu.cpuMsPerRequest} onChange={(v) => update("cpu", { cpuMsPerRequest: v })} unit="ms" min={0.01} step={1} />
        <NumberField label="CPU utilization target" value={input.cpu.cpuUtilTargetPercent} onChange={(v) => update("cpu", { cpuUtilTargetPercent: v })} unit="%" min={10} max={95} />
        <AdvancedOnly show={showAdvanced}>
          <NumberField label="Runtime + OS overhead" value={input.cpu.overheadPercent} onChange={(v) => update("cpu", { overheadPercent: v })} unit="%" min={0} />
          <NumberField label="Safety margin" value={input.cpu.safetyMarginPercent} onChange={(v) => update("cpu", { safetyMarginPercent: v })} unit="%" min={0} />
        </AdvancedOnly>
        <NumberField label="Average response time" value={input.memory.avgResponseMs} onChange={(v) => update("memory", { avgResponseMs: v })} unit="ms" min={1} />
        <NumberField label="Memory utilization target" value={input.memory.memUtilTargetPercent} onChange={(v) => update("memory", { memUtilTargetPercent: v })} unit="%" min={10} max={95} />
        <SelectField label="Operating system" value={input.memory.os} onChange={(v) => update("memory", { os: v })} options={[{ value: "linux", label: "Linux" }, { value: "windows", label: "Windows Server" }]} />
        <NumberField label="Base application heap" value={input.memory.baseAppMemoryGb} onChange={(v) => update("memory", { baseAppMemoryGb: v })} unit="GB" min={0} step={0.5} />
        <NumberField label="Memory per in-flight request" value={input.memory.memoryPerInFlightRequestMb} onChange={(v) => update("memory", { memoryPerInFlightRequestMb: v })} unit="MB" min={0} step={0.5} />
        <AdvancedOnly show={showAdvanced}>
          <NumberField label="Cache size" value={input.memory.cacheGb} onChange={(v) => update("memory", { cacheGb: v })} unit="GB" hint="0 = derive from concurrency" min={0} />
          <NumberField label="Monitoring agent" value={input.memory.monitoringAgentMb} onChange={(v) => update("memory", { monitoringAgentMb: v })} unit="MB" min={0} />
        </AdvancedOnly>
        <NumberField label="vCPU per instance" value={input.vCpuPerInstance} onChange={(v) => setInput((p) => ({ ...p, vCpuPerInstance: v }))} min={1} />
        <NumberField label="RAM per instance" value={input.ramPerInstanceGb} onChange={(v) => setInput((p) => ({ ...p, ramPerInstanceGb: v }))} unit="GB" min={1} />
      </FieldGroup>

      <FieldGroup title="Storage" description="File storage reaches steady state at the retention limit; database storage grows with time.">
        <NumberField label="Initial database size" value={input.storage.initialDbGb} onChange={(v) => update("storage", { initialDbGb: v })} unit="GB" min={0} />
        <NumberField label="Daily data growth" value={input.storage.dailyDataGrowthGb} onChange={(v) => update("storage", { dailyDataGrowthGb: v })} unit="GB/day" min={0} step={0.01} />
        <NumberField label="Average upload size" value={input.storage.avgFileUploadMb} onChange={(v) => update("storage", { avgFileUploadMb: v })} unit="MB" min={0} step={0.5} />
        <NumberField label="Uploads per day" value={input.storage.uploadsPerDay} onChange={(v) => update("storage", { uploadsPerDay: v })} min={0} />
        <NumberField label="File retention" value={input.storage.retentionDays} onChange={(v) => update("storage", { retentionDays: v })} unit="days" min={1} />
        <NumberField label="Log retention" value={input.storage.logRetentionDays} onChange={(v) => update("storage", { logRetentionDays: v })} unit="days" min={1} />
        <SelectField label="Backup frequency" value={input.storage.backupFrequency} onChange={(v) => update("storage", { backupFrequency: v })} options={BACKUP_FREQUENCIES} />
        <AdvancedOnly show={showAdvanced}>
          <NumberField label="Compression" value={input.storage.compressionRatio} onChange={(v) => update("storage", { compressionRatio: v })} unit="0–0.95" min={0} max={0.95} step={0.05} />
          <NumberField label="Replication factor" value={input.storage.replicationFactor} onChange={(v) => update("storage", { replicationFactor: v })} min={1} />
          <NumberField label="Archive share" value={input.storage.archivePercent} onChange={(v) => update("storage", { archivePercent: v })} unit="%" min={0} max={100} />
        </AdvancedOnly>
      </FieldGroup>

      <FieldGroup title="Bandwidth" description="Peak RPS sizes the link; average RPS sizes monthly egress.">
        <NumberField label="Average request size" value={input.bandwidth.avgRequestKb} onChange={(v) => update("bandwidth", { avgRequestKb: v })} unit="KB" min={0} step={0.5} />
        <NumberField label="Average response size" value={input.bandwidth.avgResponseKb} onChange={(v) => update("bandwidth", { avgResponseKb: v })} unit="KB" min={0} step={0.5} />
        <NumberField label="Average upload size" value={input.bandwidth.avgUploadMb} onChange={(v) => update("bandwidth", { avgUploadMb: v })} unit="MB" min={0} step={0.5} />
        <NumberField label="Uploads per day" value={input.bandwidth.uploadsPerDay} onChange={(v) => update("bandwidth", { uploadsPerDay: v })} min={0} />
        <NumberField label="Replication bandwidth" value={input.bandwidth.replicationMbps} onChange={(v) => update("bandwidth", { replicationMbps: v })} unit="Mbps" min={0} />
        <NumberField label="Backup window" value={input.bandwidth.backupWindowHours} onChange={(v) => update("bandwidth", { backupWindowHours: v })} unit="hours" min={0.1} step={0.5} />
        <AdvancedOnly show={showAdvanced}>
          <NumberField label="Protocol overhead" value={input.bandwidth.overheadPercent} onChange={(v) => update("bandwidth", { overheadPercent: v })} unit="%" min={0} />
        </AdvancedOnly>
      </FieldGroup>

      <FieldGroup title="Database" description="Engine-specific planning constants. Replace them with measured benchmarks.">
        <SelectField label="Engine" value={input.database.engine} onChange={(v) => update("database", { engine: v })} options={ENGINES} />
        <NumberField label="Read share" value={input.database.readPercent} onChange={(v) => update("database", { readPercent: v })} unit="%" min={0} max={100} />
        <NumberField label="Query response time" value={input.database.avgResponseMs} onChange={(v) => update("database", { avgResponseMs: v })} unit="ms" min={1} />
        <NumberField label="Hot working set" value={input.database.hotDataPercent} onChange={(v) => update("database", { hotDataPercent: v })} unit="% of data" min={1} max={100} />
        <AdvancedOnly show={showAdvanced}>
          <NumberField label="Read IOPS per request" value={input.database.readIopsPerRequest} onChange={(v) => update("database", { readIopsPerRequest: v })} min={0.1} step={0.1} />
          <NumberField label="Write IOPS per request" value={input.database.writeIopsPerRequest} onChange={(v) => update("database", { writeIopsPerRequest: v })} min={0.1} step={0.1} />
        </AdvancedOnly>
      </FieldGroup>

      <FieldGroup title="High availability and disaster recovery" description="HA mode governs database replication and instance redundancy.">
        <SelectField label="HA mode" value={input.ha.mode} onChange={(v) => update("ha", { mode: v })} options={HA_MODES} />
        <NumberField label="Availability target" value={input.ha.availabilityTargetPercent} onChange={(v) => update("ha", { availabilityTargetPercent: v })} unit="%" min={90} max={100} step={0.001} />
        <SelectField label="DR tier" value={input.dr.tier} onChange={(v) => update("dr", { tier: v })} options={DR_TIERS} />
        <NumberField label="RTO" value={input.dr.rtoHours} onChange={(v) => update("dr", { rtoHours: v })} unit="hours" min={0} step={0.5} />
        <NumberField label="RPO" value={input.dr.rpoHours} onChange={(v) => update("dr", { rpoHours: v })} unit="hours" min={0} step={0.25} />
        <NumberField label="Replication bandwidth" value={input.dr.replicationMbps} onChange={(v) => update("dr", { replicationMbps: v })} unit="Mbps" min={0} />
      </FieldGroup>

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-foreground">Environment allocation</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Each environment is sized independently from an explicit share of production. There is no hidden fixed percentage.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Environment</th>
                <th className="py-2 pr-4 font-medium">Enabled</th>
                <th className="py-2 pr-4 font-medium">Compute share</th>
                <th className="py-2 font-medium">Storage share</th>
              </tr>
            </thead>
            <tbody>
              {ENV_ORDER.map((kind) => {
                const env = envOf(kind);
                return (
                  <tr key={kind} className="border-b border-border/60 last:border-0">
                    <td className="py-2 pr-4 text-foreground">{ENV_LABELS[kind]}</td>
                    <td className="py-2 pr-4">
                      <input
                        type="checkbox"
                        checked={env.enabled}
                        onChange={(e) => setEnv(kind, { enabled: e.target.checked })}
                        className="h-4 w-4 accent-[var(--color-primary)]"
                        aria-label={`Enable ${ENV_LABELS[kind]}`}
                      />
                    </td>
                    <td className="py-2 pr-4">
                      <input
                        type="number"
                        value={env.computeShare}
                        min={0}
                        max={2}
                        step={0.05}
                        disabled={!env.enabled}
                        onChange={(e) => setEnv(kind, { computeShare: Number(e.target.value) || 0 })}
                        className="w-24 rounded-md border border-border bg-background px-2 py-1 text-sm tabular-nums disabled:opacity-40"
                      />
                    </td>
                    <td className="py-2">
                      <input
                        type="number"
                        value={env.storageShare}
                        min={0}
                        max={2}
                        step={0.05}
                        disabled={!env.enabled}
                        onChange={(e) => setEnv(kind, { storageShare: Number(e.target.value) || 0 })}
                        className="w-24 rounded-md border border-border bg-background px-2 py-1 text-sm tabular-nums disabled:opacity-40"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <FieldGroup title="Cloud pricing" description="Prices are indicative list prices with a dated vintage; replace them with a provider quote before procurement.">
        <SelectField
          label="Provider"
          value={input.pricing.provider}
          onChange={(v) => {
            const regions = PROVIDER_REGIONS[v] ?? ["us-east-1"];
            update("pricing", { provider: v, region: regions[0] });
          }}
          options={PROVIDERS}
        />
        <SelectField label="Region" value={input.pricing.region} onChange={(v) => update("pricing", { region: v })} options={regionOptions} />
        <SelectField label="Currency" value={input.pricing.currency} onChange={(v) => update("pricing", { currency: v })} options={CURRENCIES.map((c) => ({ value: c, label: c }))} />
        <NumberField label="Load balancers" value={input.pricing.loadBalancers} onChange={(v) => update("pricing", { loadBalancers: v })} min={0} />
        <NumberField label="Monitoring hosts" value={input.pricing.monitoringHosts} onChange={(v) => update("pricing", { monitoringHosts: v })} min={0} />
      </FieldGroup>
    </div>
  );
}
