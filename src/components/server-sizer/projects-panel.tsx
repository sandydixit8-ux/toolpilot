"use client";

import Link from "next/link";
import type { ProjectSummary } from "@/lib/sizing/projects";
import { SectionCard } from "./panels";
import { cn } from "@/lib/utils";

const fmt = (value: number, dp = 0) =>
  value.toLocaleString("en-US", { maximumFractionDigits: dp });

const money = (value: number, currency: string) => `${currency} ${fmt(value, 2)}`;

const when = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

export function ProjectsPanel({
  status,
  projects,
  loading,
  message,
  saveName,
  busy,
  onSaveName,
  onSave,
  onRefresh,
  onOpen,
  onDelete,
  onDuplicate,
}: {
  status: "loading" | "authenticated" | "unauthenticated";
  projects: ProjectSummary[];
  loading: boolean;
  message: string | null;
  saveName: string;
  busy: boolean;
  onSaveName: (value: string) => void;
  onSave: () => void;
  onRefresh: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
}) {
  if (status === "loading") {
    return (
      <SectionCard title="Saved projects" description="Checking your session…">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </SectionCard>
    );
  }

  if (status === "unauthenticated") {
    return (
      <SectionCard
        title="Saved projects"
        description="Sign in to save assessments, reopen them later, and keep each project's inputs and results together."
      >
        <div className="rounded-lg border border-border bg-background p-5">
          <p className="text-sm text-muted-foreground">
            Your calculations work without an account. An account is only needed to store projects.
          </p>
          <Link
            href="/auth/login?callbackUrl=/server-sizer"
            className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
          >
            Sign in to save projects
          </Link>
        </div>
      </SectionCard>
    );
  }

  return (
    <div className="space-y-5">
      <SectionCard
        title="Save current assessment"
        description="Stores the exact inputs you are working with. Results are recomputed from them whenever the project is opened."
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[240px] flex-1">
            <span className="text-xs font-medium text-muted-foreground">Project name</span>
            <input
              type="text"
              value={saveName}
              onChange={(e) => onSaveName(e.target.value)}
              placeholder="e.g. Payments API — Q1 launch"
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <button
            type="button"
            onClick={onSave}
            disabled={busy}
            className={cn(
              "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90",
              busy && "cursor-not-allowed opacity-60"
            )}
          >
            {busy ? "Saving…" : "Save assessment"}
          </button>
        </div>
        {message && <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{message}</p>}
      </SectionCard>

      <SectionCard
        title="Saved projects"
        description="Only your own projects are listed. Deleting archives a project; it is not shown again."
        actions={
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
          >
            Refresh
          </button>
        }
      >
        {loading && <p className="text-sm text-muted-foreground">Loading projects…</p>}

        {!loading && projects.length === 0 && (
          <p className="rounded-lg border border-border bg-background px-4 py-6 text-center text-sm text-muted-foreground">
            No saved projects yet. Use “Save assessment” above to create one.
          </p>
        )}

        {!loading && projects.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Project</th>
                  <th className="py-2 pr-4 font-medium">Peak users</th>
                  <th className="py-2 pr-4 font-medium">Instances</th>
                  <th className="py-2 pr-4 font-medium">Monthly</th>
                  <th className="py-2 pr-4 font-medium">Updated</th>
                  <th className="py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id} className="border-b border-border/60 last:border-0">
                    <td className="py-3 pr-4 align-top">
                      <p className="font-medium text-foreground">{project.name}</p>
                      <p className="text-[11px] text-muted-foreground">{project.application}</p>
                    </td>
                    <td className="py-3 pr-4 align-top tabular-nums text-muted-foreground">
                      {fmt(project.peakConcurrentUsers)}
                    </td>
                    <td className="py-3 pr-4 align-top tabular-nums text-muted-foreground">
                      {fmt(project.instances)}
                    </td>
                    <td className="py-3 pr-4 align-top tabular-nums text-muted-foreground">
                      {money(project.monthlyCost, project.currency)}
                    </td>
                    <td className="py-3 pr-4 align-top text-xs text-muted-foreground">
                      {when(project.updatedAt)}
                    </td>
                    <td className="py-3 align-top">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onOpen(project.id)}
                          className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition hover:border-primary hover:text-primary"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(project.id)}
                          className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                        >
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(project.id)}
                          className="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground transition hover:border-destructive hover:text-destructive"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
