"use client";

import type { Assumption, BoqRow, Risk, TraceStep } from "@/lib/sizing";
import type { ArchitectureLayer } from "@/lib/sizing";
import { cn } from "@/lib/utils";

export function RiskBadge({ risk }: { risk: Risk }) {
  const tone =
    risk === "High"
      ? "bg-destructive/15 text-destructive border-destructive/30"
      : risk === "Medium"
        ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
  return (
    <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium", tone)}>
      {risk}
    </span>
  );
}

export function Kpi({
  label,
  value,
  unit,
  hint,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-muted-foreground">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-[11px] leading-snug text-muted-foreground/80">{hint}</p>}
    </div>
  );
}

export function KpiGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
}

export function SectionCard({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5">
        <div>
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {description && <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function TraceTable({ steps }: { steps: TraceStep[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
            <th className="py-2 pr-4 font-medium">Step</th>
            <th className="py-2 pr-4 font-medium">Formula</th>
            <th className="py-2 font-medium">Result</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => (
            <tr key={`${s.label}-${i}`} className="border-b border-border/60 last:border-0">
              <td className="py-2 pr-4 align-top text-foreground">{s.label}</td>
              <td className="py-2 pr-4 align-top font-mono text-[12px] text-muted-foreground">{s.formula}</td>
              <td className="py-2 align-top font-medium tabular-nums text-foreground">{s.result}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AssumptionTable({ assumptions }: { assumptions: Assumption[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
            <th className="py-2 pr-4 font-medium">Assumption</th>
            <th className="py-2 pr-4 font-medium">Value</th>
            <th className="py-2 pr-4 font-medium">Risk</th>
            <th className="py-2 font-medium">Why it matters</th>
          </tr>
        </thead>
        <tbody>
          {assumptions.map((a, i) => (
            <tr key={`${a.label}-${i}`} className="border-b border-border/60 last:border-0">
              <td className="py-2 pr-4 align-top text-foreground">{a.label}</td>
              <td className="py-2 pr-4 align-top tabular-nums text-muted-foreground">{a.value}</td>
              <td className="py-2 pr-4 align-top">
                <RiskBadge risk={a.risk} />
              </td>
              <td className="py-2 align-top text-xs leading-relaxed text-muted-foreground">{a.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function WarningsList({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) {
    return (
      <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
        No inconsistencies detected in the supplied inputs.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {warnings.map((w, i) => (
        <li
          key={i}
          className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-300"
        >
          {w}
        </li>
      ))}
    </ul>
  );
}

export function ArchitectureView({ layers }: { layers: ArchitectureLayer[] }) {
  return (
    <div className="space-y-3">
      {layers.map((layer, i) => (
        <div key={layer.title}>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {i + 1}. {layer.title}
          </p>
          <div className="flex flex-wrap gap-2">
            {layer.nodes.map((node) => (
              <div
                key={node.label}
                className="min-w-[180px] flex-1 rounded-lg border border-border bg-background px-3 py-2"
              >
                <p className="text-sm font-medium text-foreground">{node.label}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{node.detail}</p>
              </div>
            ))}
          </div>
          {i < layers.length - 1 && <div className="mx-auto mt-3 h-3 w-px bg-border" aria-hidden />}
        </div>
      ))}
    </div>
  );
}

export function BoqTable({ rows }: { rows: BoqRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
            <th className="py-2 pr-4 font-medium">Category</th>
            <th className="py-2 pr-4 font-medium">Item</th>
            <th className="py-2 pr-4 font-medium">Purpose</th>
            <th className="py-2 pr-4 font-medium">Qty</th>
            <th className="py-2 font-medium">Specification</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={`${row.item}-${i}`} className="border-b border-border/60 last:border-0">
              <td className="py-2 pr-4 align-top text-muted-foreground">{row.category}</td>
              <td className="py-2 pr-4 align-top font-medium text-foreground">{row.item}</td>
              <td className="py-2 pr-4 align-top text-xs text-muted-foreground">{row.purpose}</td>
              <td className="py-2 pr-4 align-top tabular-nums text-foreground">{row.quantity}</td>
              <td className="py-2 align-top text-xs text-muted-foreground">{row.specification}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DataTable({
  head,
  rows,
}: {
  head: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
            {head.map((h) => (
              <th key={h} className="py-2 pr-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border/60 last:border-0">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={cn("py-2 pr-4 align-top", j === 0 ? "font-medium text-foreground" : "tabular-nums text-muted-foreground")}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
