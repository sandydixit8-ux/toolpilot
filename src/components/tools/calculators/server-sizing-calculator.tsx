'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  FileSpreadsheet,
  Info,
  Printer,
  RotateCcw,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { computeSizing } from '@/lib/server-sizing/engine';
import type {
  AppType,
  ArchitectureType,
  BackupFrequency,
  CloudProvider,
  SizingInput,
  SizingResult,
} from '@/lib/server-sizing/types';

const STEPS = ['Application', 'Traffic', 'Performance', 'Storage', 'Preferences', 'Results'] as const;

const APP_TYPES: AppType[] = [
  'web', 'ecommerce', 'saas', 'erp', 'government', 'api', 'mobile-backend', 'ai', 'cms', 'analytics', 'custom',
];

const ARCHITECTURES: ArchitectureType[] = ['monolith', '3-tier', 'microservices', 'serverless', 'containers', 'hybrid'];

const PROVIDERS: { value: CloudProvider; label: string }[] = [
  { value: 'aws', label: 'AWS' },
  { value: 'azure', label: 'Microsoft Azure' },
  { value: 'gcp', label: 'Google Cloud' },
  { value: 'oracle', label: 'Oracle Cloud' },
  { value: 'onprem', label: 'On-Premises' },
  { value: 'hybrid', label: 'Hybrid' },
];

const REGIONS = [
  { value: 'us-east-1', label: 'US East (N. Virginia)' },
  { value: 'us-west-2', label: 'US West (Oregon)' },
  { value: 'eu-west-1', label: 'EU (Ireland)' },
  { value: 'ap-south-1', label: 'Asia Pacific (Mumbai)' },
  { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
  { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
];

const BACKUP_OPTIONS: { value: BackupFrequency; label: string }[] = [
  { value: 'hourly', label: 'Hourly' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

const titleCase = (s: string) =>
  s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const fmt = (n: number, dp = 2) =>
  n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: dp });

const usd = (n: number) => `$${fmt(n, 0)}`;

const RISK_CLASS: Record<string, string> = {
  Low: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  Medium: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  High: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
};

function NumberField(props: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  suffix?: string;
}) {
  const { label, value, onChange, min = 0, max, step = 1, hint, suffix } = props;
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
      <div className="relative">
        <input
          type="number"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-gray-400">
            {suffix}
          </span>
        )}
      </div>
      {hint && <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">{hint}</span>}
    </label>
  );
}

function SelectField<T extends string>(props: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  const { label, value, onChange, options } = props;
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Metric({ label, value, unit, accent }: { label: string; value: string; unit?: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`mt-0.5 text-lg font-bold ${accent ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-gray-100'}`}>
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-gray-500 dark:text-gray-400">{unit}</span>}
      </p>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900/40">
      <h4 className="mb-3 flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
        {icon}
        {title}
      </h4>
      {children}
    </section>
  );
}

export function ServerSizingCalculatorTool() {
  const [step, setStep] = useState(0);
  const [input, setInput] = useState<Partial<SizingInput>>({
    appName: 'My Web Application',
    appType: 'web',
    architecture: 'monolith',
    registeredUsers: 10_000,
    dau: 500,
    mau: 2_000,
    peakConcurrentUsers: 0,
    peakConcurrentPercent: 10,
    avgSessionDurationMin: 10,
    requestsPerUserPerMin: 2,
    peakTrafficMultiplier: 3,
    annualGrowthPercent: 50,
    avgApiResponseMs: 200,
    cpuMsPerRequest: 40,
    avgPageSizeKb: 500,
    avgRequestPayloadKb: 2,
    avgResponsePayloadKb: 50,
    cpuUtilTarget: 70,
    memUtilTarget: 75,
    availabilityTarget: 99.9,
    initialDbSizeGb: 1,
    dailyDataGrowthGb: 0.05,
    avgFileUploadSizeMb: 2,
    fileUploadsPerDay: 100,
    retentionDays: 365,
    backupFrequency: 'daily',
    logRetentionDays: 30,
    cloudProvider: 'aws',
    os: 'linux',
    region: 'us-east-1',
    environment: 'production',
    readWriteRatio: 80,
  });
  const [result, setResult] = useState<SizingResult | null>(null);

  const set = <K extends keyof SizingInput>(key: K, value: SizingInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  const calculate = () => {
    setResult(computeSizing(input));
    setStep(5);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() =>
        document.getElementById('sizing-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      );
    }
  };

  const reset = () => {
    setResult(null);
    setStep(0);
  };

  const download = (filename: string, mime: string, content: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    if (!result) return;
    download('server-sizing.json', 'application/json', JSON.stringify(result, null, 2));
  };

  const exportExcel = () => {
    if (!result) return;
    const rows: [string, string][] = [
      ['Application', result.input.appName],
      ['Generated', result.generatedAt],
      ['', ''],
      ['TRAFFIC', ''],
      ['Concurrent users', String(result.traffic.concurrentUsers)],
      ['Average RPS', String(result.traffic.avgRps)],
      ['Peak RPS', String(result.traffic.peakRps)],
      ['In-flight requests', String(result.traffic.inFlightRequests)],
      ['Requests per day', String(result.traffic.requestsPerDay)],
      ['', ''],
      ['COMPUTE', ''],
      ['Total CPU cores', String(result.compute.totalCpuCores)],
      ['Total RAM (GB)', String(result.compute.totalRamGb)],
      ['Instances', String(result.compute.instanceCount)],
      ['vCPU per instance', String(result.compute.vCpuPerInstance)],
      ['RAM per instance (GB)', String(result.compute.ramPerInstanceGb)],
      ['', ''],
      ['STORAGE', ''],
      ['Database (GB)', String(result.storage.dbStorageGb)],
      ['Files (GB)', String(result.storage.fileStorageGb)],
      ['Logs (GB)', String(result.storage.logStorageGb)],
      ['Backups (GB)', String(result.storage.backupStorageGb)],
      ['Total (GB)', String(result.storage.totalStorageGb)],
      ['Year 3 (GB)', String(result.storage.storage3YearGb)],
      ['', ''],
      ['BANDWIDTH', ''],
      ['Peak (Mbps)', String(result.bandwidth.bandwidthMbps)],
      ['Monthly (GB)', String(result.bandwidth.monthlyBandwidthGb)],
      ['', ''],
      ['DATABASE', ''],
      ['DB vCPU', String(result.database.dbCpuCores)],
      ['DB RAM (GB)', String(result.database.dbRamGb)],
      ['DB connections', String(result.database.dbConnections)],
      ['Read replicas', String(result.database.readReplicas)],
      ['', ''],
      ['COST (USD/month)', ''],
      ['Compute', String(result.cost.compute)],
      ['Database', String(result.cost.database)],
      ['Storage', String(result.cost.storage)],
      ['Bandwidth', String(result.cost.bandwidth)],
      ['Load balancer', String(result.cost.loadBalancer)],
      ['Monitoring', String(result.cost.monitoring)],
      ['Backup', String(result.cost.backup)],
      ['Total', String(result.cost.totalMonthly)],
      ['Annual', String(result.cost.annual)],
    ];
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const table = rows
      .map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`)
      .join('');
    const html = `<html><head><meta charset="utf-8"></head><body><table>${table}</table></body></html>`;
    download('server-sizing.xls', 'application/vnd.ms-excel', html);
  };

  const printReport = () => {
    if (!result || typeof window === 'undefined') return;
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const kv = (k: string, v: string) => `<tr><td>${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(result.input.appName)} — Server Sizing Report</title>
<style>
  body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111;margin:32px;font-size:12px}
  h1{font-size:20px;margin:0 0 4px} h2{font-size:14px;margin:24px 0 8px;border-bottom:1px solid #ddd;padding-bottom:4px}
  table{border-collapse:collapse;width:100%} td{padding:4px 8px;border-bottom:1px solid #eee}
  .muted{color:#666} .badge{display:inline-block;padding:1px 6px;border-radius:4px;font-size:10px;background:#eee}
  .warn{background:#fff7ed;border:1px solid #fed7aa;padding:8px;border-radius:6px}
  @media print{body{margin:0} h2{page-break-after:avoid}}
</style></head><body>
<h1>${esc(result.input.appName)} — Infrastructure Sizing Report</h1>
<p class="muted">Generated ${esc(new Date(result.generatedAt).toLocaleString())} · ${esc(result.input.cloudProvider.toUpperCase())} · ${esc(result.input.region)}</p>
<h2>Traffic</h2><table>
${kv('Peak concurrent users', fmt(result.traffic.concurrentUsers))}
${kv('Average RPS', fmt(result.traffic.avgRps, 3))}
${kv('Peak RPS', fmt(result.traffic.peakRps))}
${kv('In-flight requests', fmt(result.traffic.inFlightRequests))}
${kv('Requests per day', fmt(result.traffic.requestsPerDay, 0))}
</table>
<h2>Compute</h2><table>
${kv('Total CPU cores', String(result.compute.totalCpuCores))}
${kv('Total RAM', `${result.compute.totalRamGb} GB`)}
${kv('Instances', `${result.compute.instanceCount} × ${result.compute.vCpuPerInstance} vCPU / ${result.compute.ramPerInstanceGb} GB`)}
${kv('Availability design', result.haConfig)}
${kv('RTO / RPO', `${result.rto} / ${result.rpo}`)}
</table>
<h2>Storage</h2><table>
${kv('Database (year 1)', `${fmt(result.storage.dbStorageGb)} GB`)}
${kv('Files', `${fmt(result.storage.fileStorageGb)} GB`)}
${kv('Logs', `${fmt(result.storage.logStorageGb)} GB`)}
${kv('Backups', `${fmt(result.storage.backupStorageGb)} GB`)}
${kv('Total', `${fmt(result.storage.totalStorageGb)} GB`)}
${kv('At year 3', `${fmt(result.storage.storage3YearGb)} GB`)}
</table>
<h2>Network</h2><table>
${kv('Peak bandwidth', `${fmt(result.bandwidth.bandwidthMbps)} Mbps`)}
${kv('Monthly transfer', `${fmt(result.bandwidth.monthlyBandwidthGb, 1)} GB`)}
</table>
<h2>Database</h2><table>
${kv('vCPU / RAM', `${result.database.dbCpuCores} / ${result.database.dbRamGb} GB`)}
${kv('Connections', String(result.database.dbConnections))}
${kv('Read replicas', String(result.database.readReplicas))}
</table>
<h2>Estimated cost (USD)</h2><table>
${kv('Compute', usd(result.cost.compute))}
${kv('Database', usd(result.cost.database))}
${kv('Storage', usd(result.cost.storage))}
${kv('Bandwidth', usd(result.cost.bandwidth))}
${kv('Load balancer', usd(result.cost.loadBalancer))}
${kv('Monitoring', usd(result.cost.monitoring))}
${kv('Backup', usd(result.cost.backup))}
${kv('Monthly total', `${usd(result.cost.totalMonthly)} (range ${usd(result.cost.lowMonthly)}–${usd(result.cost.highMonthly)})`)}
${kv('Annual', usd(result.cost.annual))}
</table>
<h2>Assumptions</h2><table>
${result.assumptions.map((a) => kv(`${a.label} — ${a.value}`, a.risk)).join('')}
</table>
<p class="muted" style="margin-top:24px">Theoretical estimate. Validate with load testing before purchase. Prices are on-demand list prices and exclude discounts and taxes.</p>
</body></html>`;

    const w = window.open('', '_blank', 'width=900,height=700');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  const architectureByTier = useMemo(() => {
    if (!result) return null;
    return {
      edge: result.architecture.filter((n) => n.tier === 'edge'),
      compute: result.architecture.filter((n) => n.tier === 'compute'),
      data: result.architecture.filter((n) => n.tier === 'data'),
      ops: result.architecture.filter((n) => n.tier === 'ops'),
    };
  }, [result]);

  const groupedSteps = useMemo(() => {
    if (!result) return [];
    const groups: { group: string; items: typeof result.steps }[] = [];
    for (const s of result.steps) {
      const last = groups[groups.length - 1];
      if (last && last.group === s.group) last.items.push(s);
      else groups.push({ group: s.group, items: [s] });
    }
    return groups;
  }, [result]);

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <nav aria-label="Calculator steps" className="flex items-center gap-1.5 overflow-x-auto pb-2">
        {STEPS.map((s, i) => {
          const reachable = i <= step || Boolean(result);
          return (
            <button
              key={s}
              type="button"
              disabled={!reachable}
              onClick={() => reachable && setStep(i)}
              aria-current={i === step ? 'step' : undefined}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                i === step
                  ? 'bg-blue-600 text-white'
                  : i < step || result
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
              }`}
            >
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20 text-[10px]">
                {i < step || (result && i < 5) ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              {s}
            </button>
          );
        })}
      </nav>

      {/* Step 1: Application */}
      {step === 0 && (
        <Section title="Application information" icon={<Server className="h-4 w-4 text-blue-500" />}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Application name</span>
              <input
                type="text"
                value={input.appName ?? ''}
                onChange={(e) => set('appName', e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <SelectField
              label="Application type"
              value={(input.appType ?? 'web') as AppType}
              onChange={(v) => {
                set('appType', v);
                const map: Record<AppType, number> = {
                  web: 40, ecommerce: 60, saas: 55, erp: 80, government: 70, api: 25,
                  'mobile-backend': 35, ai: 250, cms: 50, analytics: 120, custom: 50,
                };
                set('cpuMsPerRequest', map[v]);
              }}
              options={APP_TYPES.map((t) => ({ value: t, label: titleCase(t) }))}
            />
            <SelectField
              label="Architecture"
              value={(input.architecture ?? 'monolith') as ArchitectureType}
              onChange={(v) => set('architecture', v)}
              options={ARCHITECTURES.map((a) => ({ value: a, label: titleCase(a) }))}
            />
            <SelectField
              label="Environment"
              value={(input.environment ?? 'production') as SizingInput['environment']}
              onChange={(v) => set('environment', v)}
              options={[
                { value: 'production', label: 'Production' },
                { value: 'staging', label: 'Staging' },
                { value: 'development', label: 'Development' },
                { value: 'testing', label: 'Testing' },
              ]}
            />
          </div>
        </Section>
      )}

      {/* Step 2: Traffic */}
      {step === 1 && (
        <Section title="User load" icon={<ArrowRight className="h-4 w-4 text-blue-500" />}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberField label="Registered users" value={input.registeredUsers ?? 0} onChange={(v) => set('registeredUsers', v)} min={0} />
            <NumberField label="Daily active users (DAU)" value={input.dau ?? 0} onChange={(v) => set('dau', v)} min={1} hint="Users active on a typical day" />
            <NumberField label="Monthly active users (MAU)" value={input.mau ?? 0} onChange={(v) => set('mau', v)} min={0} />
            <NumberField
              label="Peak concurrent users"
              value={input.peakConcurrentUsers ?? 0}
              onChange={(v) => set('peakConcurrentUsers', v)}
              min={0}
              hint="Leave 0 to estimate from DAU"
            />
            <NumberField
              label="Peak concurrency (% of DAU)"
              value={input.peakConcurrentPercent ?? 10}
              onChange={(v) => set('peakConcurrentPercent', v)}
              min={1}
              max={100}
              suffix="%"
              hint="Only used when peak concurrent users is 0"
            />
            <NumberField label="Avg session duration" value={input.avgSessionDurationMin ?? 10} onChange={(v) => set('avgSessionDurationMin', v)} min={1} suffix="min" />
            <NumberField label="Requests per user per minute" value={input.requestsPerUserPerMin ?? 2} onChange={(v) => set('requestsPerUserPerMin', v)} min={0.1} step={0.1} />
            <NumberField label="Peak traffic multiplier" value={input.peakTrafficMultiplier ?? 3} onChange={(v) => set('peakTrafficMultiplier', v)} min={1} max={100} step={0.5} suffix="×" hint="Burst above the busiest normal minute" />
            <NumberField label="Annual growth" value={input.annualGrowthPercent ?? 0} onChange={(v) => set('annualGrowthPercent', v)} min={0} max={500} suffix="%" hint="Projects peak load three years out and warns if it outgrows headroom" />
          </div>
        </Section>
      )}

      {/* Step 3: Performance */}
      {step === 2 && (
        <Section title="Performance & payload" icon={<Info className="h-4 w-4 text-blue-500" />}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberField label="Average API response time" value={input.avgApiResponseMs ?? 200} onChange={(v) => set('avgApiResponseMs', v)} min={1} suffix="ms" hint="Used for Little's Law and connection sizing" />
            <NumberField label="CPU time per request" value={input.cpuMsPerRequest ?? 40} onChange={(v) => set('cpuMsPerRequest', v)} min={0.1} suffix="ms" hint="Server CPU time, not total response time" />
            <NumberField label="Average page size" value={input.avgPageSizeKb ?? 500} onChange={(v) => set('avgPageSizeKb', v)} min={1} suffix="KB" />
            <NumberField label="Average request payload" value={input.avgRequestPayloadKb ?? 2} onChange={(v) => set('avgRequestPayloadKb', v)} min={0} step={0.1} suffix="KB" />
            <NumberField label="Average response payload" value={input.avgResponsePayloadKb ?? 50} onChange={(v) => set('avgResponsePayloadKb', v)} min={0} step={0.1} suffix="KB" />
            <NumberField label="CPU utilization target" value={input.cpuUtilTarget ?? 70} onChange={(v) => set('cpuUtilTarget', v)} min={10} max={95} suffix="%" />
            <NumberField label="Memory utilization target" value={input.memUtilTarget ?? 75} onChange={(v) => set('memUtilTarget', v)} min={10} max={95} suffix="%" />
            <NumberField label="Availability target" value={input.availabilityTarget ?? 99.9} onChange={(v) => set('availabilityTarget', v)} min={90} max={99.999} step={0.01} suffix="%" hint="99.9%+ forces at least two instances" />
            <NumberField label="Read ratio" value={input.readWriteRatio ?? 80} onChange={(v) => set('readWriteRatio', v)} min={0} max={100} suffix="%" hint="Share of queries that are reads" />
          </div>
        </Section>
      )}

      {/* Step 4: Storage */}
      {step === 3 && (
        <Section title="Data & storage" icon={<FileSpreadsheet className="h-4 w-4 text-blue-500" />}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumberField label="Initial database size" value={input.initialDbSizeGb ?? 0} onChange={(v) => set('initialDbSizeGb', v)} min={0} step={0.1} suffix="GB" />
            <NumberField label="Daily data growth" value={input.dailyDataGrowthGb ?? 0} onChange={(v) => set('dailyDataGrowthGb', v)} min={0} step={0.01} suffix="GB/day" />
            <NumberField label="Average file upload size" value={input.avgFileUploadSizeMb ?? 0} onChange={(v) => set('avgFileUploadSizeMb', v)} min={0} step={0.1} suffix="MB" />
            <NumberField label="File uploads per day" value={input.fileUploadsPerDay ?? 0} onChange={(v) => set('fileUploadsPerDay', v)} min={0} />
            <NumberField label="Data retention" value={input.retentionDays ?? 365} onChange={(v) => set('retentionDays', v)} min={1} max={3650} suffix="days" />
            <SelectField label="Backup frequency" value={(input.backupFrequency ?? 'daily') as BackupFrequency} onChange={(v) => set('backupFrequency', v)} options={BACKUP_OPTIONS} />
            <NumberField label="Log retention" value={input.logRetentionDays ?? 30} onChange={(v) => set('logRetentionDays', v)} min={1} max={3650} suffix="days" />
          </div>
        </Section>
      )}

      {/* Step 5: Preferences */}
      {step === 4 && (
        <div className="space-y-4">
          <Section title="Infrastructure preferences" icon={<ShieldCheck className="h-4 w-4 text-blue-500" />}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField label="Cloud provider" value={(input.cloudProvider ?? 'aws') as CloudProvider} onChange={(v) => set('cloudProvider', v)} options={PROVIDERS} />
              <SelectField
                label="Operating system"
                value={(input.os ?? 'linux') as 'linux' | 'windows'}
                onChange={(v) => set('os', v)}
                options={[
                  { value: 'linux', label: 'Linux' },
                  { value: 'windows', label: 'Windows Server' },
                ]}
              />
              <SelectField label="Region" value={input.region ?? 'us-east-1'} onChange={(v) => set('region', v)} options={REGIONS} />
            </div>
          </Section>

          <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">These are planning estimates, not guarantees</p>
              <p className="mt-1">
                Sizing is derived from the assumptions shown with each result. Validate with a load test at your expected
                peak before you buy capacity, and keep at least one instance of headroom above the target.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Step 6: Results */}
      {step === 5 && result && (
        <div id="sizing-results" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{result.input.appName}</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {titleCase(result.input.appType)} · {titleCase(result.input.architecture)} ·{' '}
                {titleCase(result.input.environment)} · {result.input.cloudProvider.toUpperCase()}{' '}
                {result.input.region}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={printReport} className="inline-flex items-center gap-1.5 rounded-lg bg-gray-800 px-3 py-2 text-xs font-medium text-white hover:opacity-90 dark:bg-gray-200 dark:text-gray-900">
                <Printer className="h-3.5 w-3.5" /> PDF
              </button>
              <button onClick={exportExcel} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </button>
              <button onClick={exportJson} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
                <FileJson className="h-3.5 w-3.5" /> JSON
              </button>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              {result.warnings.map((w, i) => (
                <p key={i} className="flex gap-2">
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {w}
                </p>
              ))}
            </div>
          )}

          {/* Headline KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric label="Peak concurrent users" value={fmt(result.traffic.concurrentUsers, 0)} />
            <Metric label="Peak RPS" value={fmt(result.traffic.peakRps)} />
            <Metric label="Application instances" value={`${result.compute.instanceCount} × ${result.compute.vCpuPerInstance} vCPU`} accent />
            <Metric label="Estimated monthly cost" value={usd(result.cost.totalMonthly)} accent />
          </div>

          <Section title="Compute">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric label="Total CPU cores" value={String(result.compute.totalCpuCores)} />
              <Metric label="Total RAM" value={`${result.compute.totalRamGb}`} unit="GB" />
              <Metric label="RAM per instance" value={`${result.compute.ramPerInstanceGb}`} unit="GB" />
              <Metric label="Provisioned RAM" value={`${result.compute.totalProvisionedRamGb}`} unit="GB" />
              <Metric label="Availability design" value={result.haConfig} />
              <Metric label="RTO" value={result.rto} />
              <Metric label="RPO" value={result.rpo} />
              <Metric label="In-flight requests" value={fmt(result.traffic.inFlightRequests)} />
              <Metric label="Peak RPS in 3 years" value={fmt(result.traffic.projectedPeakRps)} accent />
            </div>
          </Section>

          <Section title="Storage">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Metric label="Database (year 1)" value={fmt(result.storage.dbStorageGb)} unit="GB" />
              <Metric label="File storage" value={fmt(result.storage.fileStorageGb)} unit="GB" />
              <Metric label="Logs" value={fmt(result.storage.logStorageGb)} unit="GB" />
              <Metric label="Backups" value={fmt(result.storage.backupStorageGb)} unit="GB" />
              <Metric label="Total now" value={fmt(result.storage.totalStorageGb)} unit="GB" />
              <Metric label="At year 3" value={fmt(result.storage.storage3YearGb)} unit="GB" accent />
            </div>
          </Section>

          <Section title="Network & database">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Metric label="Peak bandwidth" value={fmt(result.bandwidth.bandwidthMbps)} unit="Mbps" />
              <Metric label="Monthly transfer" value={fmt(result.bandwidth.monthlyBandwidthGb, 1)} unit="GB" />
              <Metric label="DB vCPU / RAM" value={`${result.database.dbCpuCores} / ${result.database.dbRamGb} GB`} />
              <Metric label="DB connections" value={String(result.database.dbConnections)} />
              <Metric label="Read replicas" value={String(result.database.readReplicas)} />
              <Metric label="Requests per day" value={fmt(result.traffic.requestsPerDay, 0)} />
            </div>
          </Section>

          <Section title="Estimated cost (USD)">
            <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
              <table className="w-full text-sm">
                <tbody>
                  {[
                    ['Compute', result.cost.compute],
                    ['Database', result.cost.database],
                    ['Storage', result.cost.storage],
                    ['Bandwidth', result.cost.bandwidth],
                    ['Load balancer', result.cost.loadBalancer],
                    ['Monitoring', result.cost.monitoring],
                    ['Backup', result.cost.backup],
                  ].map(([label, value]) => (
                    <tr key={label as string} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                      <td className="px-3 py-2 text-gray-600 dark:text-gray-400">{label}</td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-gray-100">{usd(value as number)}</td>
                    </tr>
                  ))}
                  <tr className="bg-gray-50 dark:bg-gray-800/60">
                    <td className="px-3 py-2 font-semibold text-gray-900 dark:text-gray-100">Monthly total</td>
                    <td className="px-3 py-2 text-right font-bold text-blue-600 dark:text-blue-400">{usd(result.cost.totalMonthly)}</td>
                  </tr>
                  <tr className="bg-gray-50 dark:bg-gray-800/60">
                    <td className="px-3 py-2 font-semibold text-gray-900 dark:text-gray-100">Annual</td>
                    <td className="px-3 py-2 text-right font-bold text-blue-600 dark:text-blue-400">{usd(result.cost.annual)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Planning range: {usd(result.cost.lowMonthly)}–{usd(result.cost.highMonthly)} per month depending on
              committed-use discounts and actual utilization. List prices, excluding tax.
            </p>
          </Section>

          <Section title="Reference architecture">
            {architectureByTier && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    ['Edge', architectureByTier.edge],
                    ['Compute', architectureByTier.compute],
                    ['Data', architectureByTier.data],
                    ['Operations', architectureByTier.ops],
                  ] as const
                ).map(([tier, nodes]) => (
                  <div key={tier} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{tier}</p>
                    <div className="space-y-2">
                      {nodes.map((n) => (
                        <div key={n.id} className="rounded-md border border-blue-200 bg-blue-50 p-2 dark:border-blue-900 dark:bg-blue-950/40">
                          <p className="text-xs font-semibold text-gray-900 dark:text-gray-100">{n.label}</p>
                          <p className="text-[11px] leading-tight text-gray-600 dark:text-gray-400">{n.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <ArrowRight className="h-3 w-3" /> Traffic flows Edge → Compute → Data, with Operations monitoring every tier.
            </p>
          </Section>

          <Section title="How each number was calculated">
            <div className="space-y-4">
              {groupedSteps.map((g) => (
                <div key={g.group}>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{g.group}</p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-xs">
                      <tbody>
                        {g.items.map((s) => (
                          <tr key={s.label} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                            <td className="py-1.5 pr-3 font-medium text-gray-900 dark:text-gray-100">{s.label}</td>
                            <td className="py-1.5 pr-3 font-mono text-[11px] text-gray-500 dark:text-gray-400">{s.formula}</td>
                            <td className="py-1.5 text-right font-semibold text-gray-900 dark:text-gray-100">{s.result}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Assumptions & uncertainty">
            <div className="space-y-2">
              {result.assumptions.map((a) => (
                <div key={a.label} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {a.label}: <span className="font-normal text-gray-600 dark:text-gray-400">{a.value}</span>
                    </p>
                    <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${RISK_CLASS[a.risk]}`}>
                      {a.risk} risk
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{a.note}</p>
                </div>
              ))}
            </div>
          </Section>

          <div className="flex flex-wrap gap-2">
            <button onClick={printReport} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              <Download className="h-4 w-4" /> Download report (PDF)
            </button>
            <button onClick={reset} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
              <RotateCcw className="h-4 w-4" /> Start over
            </button>
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between border-t border-gray-200 pt-4 dark:border-gray-800">
        <button
          type="button"
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </button>

        {step < 4 ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        ) : step === 4 ? (
          <button
            type="button"
            onClick={calculate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <Server className="h-4 w-4" /> Calculate sizing
          </button>
        ) : (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Start over
          </button>
        )}
      </div>
    </div>
  );
}
