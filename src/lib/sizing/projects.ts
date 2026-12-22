import { normalizeAssessmentInput } from "./normalize";
import { runAssessment } from "./assessment";
import type { AssessmentInput } from "./types";

/** Free-tier guardrail. Enforced server-side; configurable in one place. */
export const MAX_PROJECTS_PER_USER = 50;

export class ProjectLimitError extends Error {
  constructor(public readonly limit: number) {
    super(`You have reached the limit of ${limit} saved projects. Archive one before creating another.`);
    this.name = "ProjectLimitError";
  }
}

export class ProjectNotFoundError extends Error {
  constructor() {
    super("Project not found.");
    this.name = "ProjectNotFoundError";
  }
}

export interface SizingProjectRecord {
  id: string;
  userId: string;
  name: string;
  application: string;
  organization: string | null;
  industry: string | null;
  category: string | null;
  inputJson: string;
  peakConcurrentUsers: number;
  peakRps: number;
  cpuCores: number;
  instances: number;
  monthlyCost: number;
  currency: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectSummary {
  id: string;
  name: string;
  application: string;
  organization: string | null;
  peakConcurrentUsers: number;
  peakRps: number;
  cpuCores: number;
  instances: number;
  monthlyCost: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDetail extends ProjectSummary {
  input: AssessmentInput;
}

/**
 * The subset of the Prisma client this module needs. Narrowing it keeps the
 * service testable with an in-memory fake and prevents accidental queries
 * outside the user's tenant.
 */
export interface SizingProjectDelegate {
  count(args: { where: Record<string, unknown> }): Promise<number>;
  findMany(args: Record<string, unknown>): Promise<SizingProjectRecord[]>;
  findFirst(args: Record<string, unknown>): Promise<SizingProjectRecord | null>;
  create(args: { data: Record<string, unknown> }): Promise<SizingProjectRecord>;
  update(args: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
  }): Promise<SizingProjectRecord>;
}

export interface ProjectDb {
  sizingProject: SizingProjectDelegate;
}

export interface CreateProjectInput {
  name?: string;
  input: unknown;
}

export interface UpdateProjectInput {
  name?: string;
  input?: unknown;
}

const iso = (value: Date | string): string =>
  value instanceof Date ? value.toISOString() : new Date(value).toISOString();

const toSummary = (row: SizingProjectRecord): ProjectSummary => ({
  id: row.id,
  name: row.name,
  application: row.application,
  organization: row.organization,
  peakConcurrentUsers: row.peakConcurrentUsers,
  peakRps: row.peakRps,
  cpuCores: row.cpuCores,
  instances: row.instances,
  monthlyCost: row.monthlyCost,
  currency: row.currency,
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

function parseInput(row: SizingProjectRecord): AssessmentInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.inputJson);
  } catch {
    throw new Error(`Stored input for project ${row.id} is not valid JSON.`);
  }
  return normalizeAssessmentInput(parsed);
}

const toDetail = (row: SizingProjectRecord): ProjectDetail => ({
  ...toSummary(row),
  input: parseInput(row),
});

/** Derives the persisted columns from a normalized input. */
function snapshot(input: AssessmentInput) {
  const result = runAssessment(input);
  return {
    application: input.project.applicationName || "Untitled application",
    organization: input.project.organization || null,
    industry: input.project.industry || null,
    category: input.project.applicationCategory || null,
    inputJson: JSON.stringify(input),
    peakConcurrentUsers: result.concurrency.peakConcurrentUsers,
    peakRps: result.rps.peakRps,
    cpuCores: result.cpu.requiredCores,
    instances: result.ha.totalInstances,
    monthlyCost: result.cost.monthlyLocal,
    currency: result.cost.currency,
  };
}

function cleanName(name: string | undefined, fallback: string): string {
  const trimmed = (name ?? "").trim();
  if (trimmed.length > 0) return trimmed.slice(0, 120);
  return fallback.slice(0, 120) || "Untitled project";
}

async function requireOwned(db: ProjectDb, userId: string, id: string): Promise<SizingProjectRecord> {
  const row = await db.sizingProject.findFirst({
    where: { id, userId, status: "ACTIVE" },
  });
  if (!row) throw new ProjectNotFoundError();
  return row;
}

export async function listProjects(db: ProjectDb, userId: string): Promise<ProjectSummary[]> {
  const rows = await db.sizingProject.findMany({
    where: { userId, status: "ACTIVE" },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
  return rows.map(toSummary);
}

export async function getProject(db: ProjectDb, userId: string, id: string): Promise<ProjectDetail> {
  return toDetail(await requireOwned(db, userId, id));
}

export async function createProject(
  db: ProjectDb,
  userId: string,
  { name, input }: CreateProjectInput
): Promise<ProjectDetail> {
  const active = await db.sizingProject.count({ where: { userId, status: "ACTIVE" } });
  if (active >= MAX_PROJECTS_PER_USER) throw new ProjectLimitError(MAX_PROJECTS_PER_USER);

  const normalized = normalizeAssessmentInput(input);
  const snap = snapshot(normalized);
  const row = await db.sizingProject.create({
    data: {
      userId,
      name: cleanName(name, normalized.project.projectName),
      ...snap,
      status: "ACTIVE",
    },
  });
  return toDetail(row);
}

export async function updateProject(
  db: ProjectDb,
  userId: string,
  id: string,
  patch: UpdateProjectInput
): Promise<ProjectDetail> {
  await requireOwned(db, userId, id);

  const data: Record<string, unknown> = {};
  if (typeof patch.name === "string") data.name = cleanName(patch.name, "Untitled project");
  if (patch.input !== undefined) {
    const normalized = normalizeAssessmentInput(patch.input);
    Object.assign(data, snapshot(normalized));
  }

  const row = await db.sizingProject.update({ where: { id }, data });
  return toDetail(row);
}

export async function archiveProject(
  db: ProjectDb,
  userId: string,
  id: string
): Promise<{ id: string; archived: true }> {
  await requireOwned(db, userId, id);
  await db.sizingProject.update({ where: { id }, data: { status: "ARCHIVED" } });
  return { id, archived: true };
}

export async function duplicateProject(
  db: ProjectDb,
  userId: string,
  id: string
): Promise<ProjectDetail> {
  const source = await getProject(db, userId, id);
  return createProject(db, userId, {
    name: `${source.name} (copy)`,
    input: source.input,
  });
}

export function createProjectStore(db: ProjectDb) {
  return {
    list: (userId: string) => listProjects(db, userId),
    get: (userId: string, id: string) => getProject(db, userId, id),
    create: (userId: string, payload: CreateProjectInput) => createProject(db, userId, payload),
    update: (userId: string, id: string, patch: UpdateProjectInput) =>
      updateProject(db, userId, id, patch),
    archive: (userId: string, id: string) => archiveProject(db, userId, id),
    duplicate: (userId: string, id: string) => duplicateProject(db, userId, id),
  };
}
