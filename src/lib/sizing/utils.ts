export const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, n));

export const round = (n: number, dp = 2): number => {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
};

export const roundUp = (n: number): number => Math.ceil(n);

export const toNumber = (value: unknown, fallback: number): number => {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

/** Format a number for a trace line without trailing noise. */
export const n = (value: number, dp = 2): string =>
  round(value, dp).toLocaleString("en-US", { maximumFractionDigits: dp });
