import { describe, it, expect } from "vitest";
import {
  normalizeAssessmentInput,
  suppliedFields,
  runAssessment,
  defaultAssessmentInput,
  buildArchitecture,
  toJson,
  toBoqCsv,
  toSummaryCsv,
  toExcelHtml,
  toReportHtml,
} from "@/lib/sizing";
import type { AssessmentInput } from "@/lib/sizing";

// ------------------------------------------------------------------ normalize

describe("normalizeAssessmentInput", () => {
  it("returns a complete input from an empty patch", () => {
    const input = normalizeAssessmentInput({});
    expect(input.project.projectName).toBeTruthy();
    expect(input.concurrency.dau).toBeGreaterThan(0);
    expect(input.environments.length).toBeGreaterThan(0);
  });

  it("returns defaults for non-object input", () => {
    expect(normalizeAssessmentInput(null).project.projectName).toBe(
      defaultAssessmentInput().project.projectName
    );
    expect(normalizeAssessmentInput("nonsense").concurrency.dau).toBe(
      defaultAssessmentInput().concurrency.dau
    );
  });

  it("coerces numeric strings", () => {
    const input = normalizeAssessmentInput({ concurrency: { dau: "5000" } });
    expect(input.concurrency.dau).toBe(5000);
  });

  it("ignores non-finite numbers and keeps the default", () => {
    const base = defaultAssessmentInput().concurrency.dau;
    expect(normalizeAssessmentInput({ concurrency: { dau: "abc" } }).concurrency.dau).toBe(base);
    expect(normalizeAssessmentInput({ concurrency: { dau: Infinity } }).concurrency.dau).toBe(base);
  });

  it("keeps unspecified nested fields from the default", () => {
    const input = normalizeAssessmentInput({ concurrency: { dau: 1000 } });
    const base = defaultAssessmentInput();
    expect(input.concurrency.peakConcurrentPercent).toBe(base.concurrency.peakConcurrentPercent);
    expect(input.cpu.cpuMsPerRequest).toBe(base.cpu.cpuMsPerRequest);
  });

  it("replaces arrays wholesale", () => {
    const input = normalizeAssessmentInput({
      environments: [{ kind: "production", computeShare: 1, storageShare: 1, enabled: true }],
    });
    expect(input.environments).toHaveLength(1);
  });

  it("ignores an array supplied for a non-array field", () => {
    const base = defaultAssessmentInput().concurrency.dau;
    expect(normalizeAssessmentInput({ concurrency: { dau: [1, 2] } }).concurrency.dau).toBe(base);
  });

  it("accepts a full valid input unchanged", () => {
    const full = defaultAssessmentInput();
    full.concurrency.dau = 4242;
    expect(normalizeAssessmentInput(full).concurrency.dau).toBe(4242);
  });
});

describe("suppliedFields", () => {
  it("lists nested paths that the caller provided", () => {
    const fields = suppliedFields({ concurrency: { dau: 10 }, pricing: { currency: "INR" } });
    expect(fields).toContain("concurrency.dau");
    expect(fields).toContain("pricing.currency");
  });

  it("returns an empty list for non-object input", () => {
    expect(suppliedFields(null)).toEqual([]);
  });
});

// -------------------------------------------------------------------- exports

const referenceInput = (over: Partial<AssessmentInput> = {}): AssessmentInput => ({
  ...defaultAssessmentInput(),
  ...over,
});

describe("exports", () => {
  it("serialises a result to valid JSON", () => {
    const r = runAssessment(referenceInput());
    expect(() => JSON.parse(toJson(r))).not.toThrow();
  });

  it("writes a BOQ CSV with a header and one row per item", () => {
    const r = runAssessment(referenceInput());
    const lines = toBoqCsv(r).split("\r\n");
    expect(lines[0]).toContain("Category");
    expect(lines).toHaveLength(r.boq.length + 1);
  });

  it("escapes quotes inside CSV values", () => {
    const r = runAssessment(referenceInput());
    r.boq[0].item = 'Server "A"';
    expect(toBoqCsv(r)).toContain('"Server ""A"""');
  });

  it("writes a summary CSV with the headline numbers", () => {
    const r = runAssessment(referenceInput());
    const csv = toSummaryCsv(r);
    expect(csv).toContain("Peak concurrent users");
    expect(csv).toContain("Three-year cost");
  });

  it("produces an Excel workbook with every section", () => {
    const html = toExcelHtml(runAssessment(referenceInput()));
    for (const section of ["Traffic", "Compute", "Database", "Storage", "Bandwidth", "Cost"]) {
      expect(html).toContain(section);
    }
  });

  it("produces a report containing all 21 sections", () => {
    const html = toReportHtml(runAssessment(referenceInput()));
    for (let i = 1; i <= 21; i++) {
      expect(html).toContain(`>${i}. `);
    }
  });

  it("escapes HTML in user-supplied project fields", () => {
    const r = runAssessment(
      referenceInput({ project: { ...defaultAssessmentInput().project, projectName: "<script>x</script>" } })
    );
    const html = toReportHtml(r);
    expect(html).not.toContain("<script>x</script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

// ------------------------------------------------------------ architecture

describe("architecture", () => {
  it("always includes the edge, ingress, application and data layers", () => {
    const titles = buildArchitecture(runAssessment(referenceInput())).map((l) => l.title);
    expect(titles).toEqual(["Edge", "Ingress", "Application", "Data", "Operations"]);
  });

  it("shows a replica node only when replicas exist", () => {
    const withReplica = runAssessment(
      referenceInput({ ha: { mode: "multi-az", availabilityTargetPercent: 99.9 } })
    );
    const withoutReplica = runAssessment(
      referenceInput({ ha: { mode: "single", availabilityTargetPercent: 99.5 } })
    );
    const has = (r: ReturnType<typeof runAssessment>) =>
      buildArchitecture(r).some((l) => l.nodes.some((n) => n.label === "Database Replica"));
    expect(has(withReplica)).toBe(true);
    expect(has(withoutReplica)).toBe(false);
  });

  it("reflects the sized instance count in the application layer", () => {
    const r = runAssessment(referenceInput());
    const appLayer = buildArchitecture(r).find((l) => l.title === "Application")!;
    expect(appLayer.nodes[0].detail).toContain(String(r.ha.totalInstances));
  });
});

// -------------------------------------------------------- reference scenarios

const scenario = (users: number, requestsPerUserPerMin = 2) => {
  const base = defaultAssessmentInput();
  return runAssessment({
    ...base,
    concurrency: {
      ...base.concurrency,
      dau: users,
      mau: users * 3,
      registeredUsers: users * 10,
      peakConcurrentUsers: 0,
      peakConcurrentPercent: 10,
    },
    rps: { ...base.rps, requestsPerUserPerMin },
  });
};

describe("reference scenarios", () => {
  const sizes = [100, 500, 5_000, 10_000, 50_000, 100_000];

  it("produces finite, ordered results at every reference size", () => {
    for (const users of sizes) {
      const r = scenario(users);
      expect(r.concurrency.peakConcurrentUsers).toBeGreaterThan(0);
      expect(r.cpu.requiredCores).toBeGreaterThan(0);
      expect(r.ha.totalInstances).toBeGreaterThanOrEqual(1);
      expect(Number.isFinite(r.cost.monthlyUsd)).toBe(true);
    }
  });

  it("scales infrastructure monotonically with users", () => {
    const results = sizes.map((u) => scenario(u));
    for (let i = 1; i < results.length; i++) {
      expect(results[i].rps.peakRps).toBeGreaterThanOrEqual(results[i - 1].rps.peakRps);
      expect(results[i].cpu.requiredCores).toBeGreaterThanOrEqual(results[i - 1].cpu.requiredCores);
      expect(results[i].cost.monthlyUsd).toBeGreaterThanOrEqual(results[i - 1].cost.monthlyUsd);
    }
  });

  it("sizes a 10,000 RPS API platform without collapsing", () => {
    const base = defaultAssessmentInput();
    const r = runAssessment({
      ...base,
      concurrency: { ...base.concurrency, dau: 100_000, peakConcurrentUsers: 0, peakConcurrentPercent: 50 },
      rps: { ...base.rps, requestsPerUserPerMin: 2, peakTrafficMultiplier: 3 },
      cpu: { ...base.cpu, cpuMsPerRequest: 10 },
    });
    expect(r.rps.peakRps).toBeGreaterThan(1_000);
    expect(r.cpu.requiredCores).toBeGreaterThan(0);
  });

  it("handles a 100 TB storage requirement without overflow", () => {
    const base = defaultAssessmentInput();
    const r = runAssessment({
      ...base,
      storage: { ...base.storage, initialDbGb: 100_000, dailyDataGrowthGb: 1 },
    });
    expect(r.storage.dbGb).toBeGreaterThanOrEqual(100_000);
    expect(Number.isFinite(r.storage.year5Gb)).toBe(true);
  });
});
