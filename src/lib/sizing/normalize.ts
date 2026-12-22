import { defaultAssessmentInput } from "./defaults";
import type { AssessmentInput } from "./types";

type PlainObject = Record<string, unknown>;

const isPlainObject = (value: unknown): value is PlainObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Merges an untrusted patch over a known-good base.
 *
 * Rules:
 * - Missing or null values fall back to the base value.
 * - Numbers are coerced; a non-finite result falls back to the base.
 * - Booleans and strings are coerced.
 * - Arrays are replaced wholesale (the caller owns the row shape).
 * - Nested objects merge key by key.
 *
 * This is intentionally permissive: the engine clamps and warns, so the job
 * here is to guarantee a complete, correctly typed object, not to reject.
 */
function mergeValue<T>(base: T, patch: unknown): T {
  if (patch === undefined || patch === null) return base;

  if (typeof base === "number") {
    const n = typeof patch === "number" ? patch : Number(patch);
    return (Number.isFinite(n) ? n : base) as T;
  }
  if (typeof base === "boolean") {
    return (typeof patch === "boolean" ? patch : base) as T;
  }
  if (typeof base === "string") {
    return (typeof patch === "string" ? patch : base) as T;
  }
  if (Array.isArray(base)) {
    return (Array.isArray(patch) ? patch : base) as T;
  }
  if (isPlainObject(base)) {
    if (!isPlainObject(patch)) return base;
    const out: PlainObject = { ...base };
    for (const key of Object.keys(base)) {
      out[key] = mergeValue((base as PlainObject)[key], patch[key]);
    }
    return out as T;
  }
  return base;
}

/**
 * Produces a complete, safe `AssessmentInput` from an untrusted partial.
 * The default project supplies every required field.
 */
export function normalizeAssessmentInput(patch: unknown): AssessmentInput {
  const base = defaultAssessmentInput();
  return mergeValue(base, patch);
}

/**
 * Returns the list of fields that were supplied by the caller. Used to tell a
 * user which numbers are their own versus inherited defaults.
 */
export function suppliedFields(patch: unknown, base = defaultAssessmentInput()): string[] {
  if (!isPlainObject(patch)) return [];
  const out: string[] = [];
  const walk = (prefix: string, source: PlainObject, reference: PlainObject) => {
    for (const key of Object.keys(source)) {
      const value = source[key];
      const path = prefix ? `${prefix}.${key}` : key;
      if (isPlainObject(value) && isPlainObject(reference[key])) {
        walk(path, value, reference[key] as PlainObject);
      } else if (value !== undefined && value !== null) {
        out.push(path);
      }
    }
  };
  walk("", patch, base as unknown as PlainObject);
  return out;
}
