import { describe, it, expect } from "vitest";
import {
  createProjectStore,
  ProjectLimitError,
  ProjectNotFoundError,
  MAX_PROJECTS_PER_USER,
} from "@/lib/sizing/projects";
import type { ProjectDb, SizingProjectRecord } from "@/lib/sizing/projects";
import { defaultAssessmentInput } from "@/lib/sizing";

type Row = SizingProjectRecord;

function makeDb() {
  const rows: Row[] = [];
  let seq = 0;

  const matches = (row: Row, where: unknown) =>
    Object.entries((where ?? {}) as Record<string, unknown>).every(
      ([key, value]) => (row as unknown as Record<string, unknown>)[key] === value
    );

  const delegate: ProjectDb["sizingProject"] = {
    async count({ where }) {
      return rows.filter((r) => matches(r, where)).length;
    },
    async findMany({ where, take }) {
      const filtered = rows.filter((r) => matches(r, where));
      return filtered.slice(0, typeof take === "number" ? take : 100);
    },
    async findFirst({ where }) {
      return rows.find((r) => matches(r, where)) ?? null;
    },
    async create({ data }) {
      const now = new Date();
      const row = { id: `p${++seq}`, createdAt: now, updatedAt: now, ...data } as Row;
      rows.push(row);
      return row;
    },
    async update({ where, data }) {
      const index = rows.findIndex((r) => r.id === where.id);
      rows[index] = { ...rows[index], ...data, updatedAt: new Date() } as Row;
      return rows[index];
    },
  };

  return { db: { sizingProject: delegate } as ProjectDb, rows };
}

const inputWithDau = (dau: number) => ({
  ...defaultAssessmentInput(),
  concurrency: { ...defaultAssessmentInput().concurrency, dau, peakConcurrentUsers: 0 },
});

describe("saved projects", () => {
  it("creates a project with normalized input and derived metrics", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", {
      name: "  My sizing  ",
      input: { concurrency: { dau: 5000, peakConcurrentPercent: 10 } },
    });
    expect(project.name).toBe("My sizing");
    expect(project.input.concurrency.dau).toBe(5000);
    expect(project.peakConcurrentUsers).toBe(500);
    expect(project.currency).toBe("USD");
    expect(project.cpuCores).toBeGreaterThan(0);
  });

  it("falls back to the project name when no name is given", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", { input: inputWithDau(100) });
    expect(project.name).toBe(defaultAssessmentInput().project.projectName);
  });

  it("lists only the caller's active projects", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    await store.create("user-1", { name: "Mine", input: inputWithDau(100) });
    await store.create("user-2", { name: "Theirs", input: inputWithDau(100) });
    const mine = await store.list("user-1");
    expect(mine).toHaveLength(1);
    expect(mine[0].name).toBe("Mine");
  });

  it("refuses to read another user's project", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", { name: "Mine", input: inputWithDau(100) });
    await expect(store.get("user-2", project.id)).rejects.toBeInstanceOf(ProjectNotFoundError);
  });

  it("recomputes metrics when the input is updated", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", { name: "Mine", input: inputWithDau(5000) });
    const updated = await store.update("user-1", project.id, { input: inputWithDau(50_000) });
    expect(updated.peakConcurrentUsers).toBe(5_000);
    expect(updated.peakConcurrentUsers).toBeGreaterThan(project.peakConcurrentUsers);
  });

  it("refuses to update another user's project", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", { name: "Mine", input: inputWithDau(100) });
    await expect(store.update("user-2", project.id, { name: "Hijack" })).rejects.toBeInstanceOf(
      ProjectNotFoundError
    );
  });

  it("archives instead of deleting", async () => {
    const { db, rows } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", { name: "Mine", input: inputWithDau(100) });
    await store.archive("user-1", project.id);
    expect(rows[0].status).toBe("ARCHIVED");
    expect(await store.list("user-1")).toHaveLength(0);
    await expect(store.get("user-1", project.id)).rejects.toBeInstanceOf(ProjectNotFoundError);
  });

  it("duplicates a project with a copy suffix", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", { name: "Baseline", input: inputWithDau(1000) });
    const copy = await store.duplicate("user-1", project.id);
    expect(copy.id).not.toBe(project.id);
    expect(copy.name).toBe("Baseline (copy)");
    expect(copy.input.concurrency.dau).toBe(1000);
  });

  it("enforces the per-user project limit", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    for (let i = 0; i < MAX_PROJECTS_PER_USER; i++) {
      await store.create("user-1", { name: `P${i}`, input: inputWithDau(100) });
    }
    await expect(
      store.create("user-1", { name: "Overflow", input: inputWithDau(100) })
    ).rejects.toBeInstanceOf(ProjectLimitError);
  });

  it("does not count another user's projects toward the limit", async () => {
    const { db } = makeDb();
    const store = createProjectStore(db);
    for (let i = 0; i < MAX_PROJECTS_PER_USER; i++) {
      await store.create("user-2", { name: `P${i}`, input: inputWithDau(100) });
    }
    const project = await store.create("user-1", { name: "First", input: inputWithDau(100) });
    expect(project.name).toBe("First");
  });

  it("reports corrupt stored input instead of silently defaulting", async () => {
    const { db, rows } = makeDb();
    const store = createProjectStore(db);
    const project = await store.create("user-1", { name: "Mine", input: inputWithDau(100) });
    rows[0].inputJson = "not-json";
    await expect(store.get("user-1", project.id)).rejects.toThrow(/not valid JSON/);
  });
});
