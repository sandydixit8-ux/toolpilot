import type { ConcurrencyInput, ConcurrencyOutput } from "../types";
import { clamp, n, round } from "../utils";

const MINUTES_PER_DAY = 24 * 60;

/**
 * Converts audience numbers into concurrency, and projects it forward.
 *
 * Registered users are never treated as concurrent users. Peak concurrency is
 * either supplied directly or derived from DAU and a peak percentage.
 */
export function calculateConcurrency(input: ConcurrencyInput): ConcurrencyOutput {
  const steps: ConcurrencyOutput["steps"] = [];
  const assumptions: ConcurrencyOutput["assumptions"] = [];
  const warnings: string[] = [];

  const sessionsPerDay = input.sessionsPerDay > 0 ? input.sessionsPerDay : 1;
  const peakPercent = clamp(input.peakConcurrentPercent, 0.01, 100);

  const activeSessions = Math.round(input.dau * sessionsPerDay);

  const peakConcurrentUsers =
    input.peakConcurrentUsers > 0
      ? Math.round(input.peakConcurrentUsers)
      : Math.max(1, Math.round((input.dau * peakPercent) / 100));

  const avgConcurrentUsers = Math.max(
    0,
    (activeSessions * input.avgSessionDurationMin) / MINUTES_PER_DAY
  );

  const growth = input.annualGrowthPercent / 100;
  const projections = {
    year1: round(peakConcurrentUsers * (1 + growth), 0),
    year3: round(peakConcurrentUsers * (1 + growth) ** 3, 0),
    year5: round(peakConcurrentUsers * (1 + growth) ** 5, 0),
  };

  steps.push({
    label: "Active sessions per day",
    formula: `DAU × sessions per day = ${n(input.dau, 0)} × ${n(sessionsPerDay, 1)}`,
    result: `${n(activeSessions, 0)} sessions`,
  });
  steps.push({
    label: "Average concurrent users",
    formula: `sessions × session minutes ÷ 1,440 = ${n(activeSessions, 0)} × ${n(input.avgSessionDurationMin, 1)} ÷ 1,440`,
    result: `${n(avgConcurrentUsers)} users`,
  });
  steps.push({
    label: "Peak concurrent users",
    formula:
      input.peakConcurrentUsers > 0
        ? "user-provided"
        : `DAU × peak % = ${n(input.dau, 0)} × ${n(peakPercent, 1)}%`,
    result: `${n(peakConcurrentUsers, 0)} users`,
  });
  steps.push({
    label: "Peak concurrency in 1 / 3 / 5 years",
    formula: `peak × (1 + ${n(input.annualGrowthPercent, 1)}%)^years`,
    result: `${n(projections.year1, 0)} / ${n(projections.year3, 0)} / ${n(projections.year5, 0)} users`,
  });

  assumptions.push({
    label: "Peak concurrency",
    value:
      input.peakConcurrentUsers > 0
        ? "entered directly"
        : `${n(peakPercent, 1)}% of daily active users`,
    risk: input.peakConcurrentUsers > 0 ? "Low" : "Medium",
    note: "Peak concurrency drives CPU and bandwidth. Replace the percentage with a measured value from analytics as soon as you have one.",
  });
  assumptions.push({
    label: "Sessions per active user",
    value: n(sessionsPerDay, 1),
    risk: "Low",
    note: "Multiple short sessions per day raise the session count but lower average concurrency per session.",
  });

  if (input.dau > input.registeredUsers) {
    warnings.push("Daily active users exceed registered users. Check that both values are correct.");
  }
  if (input.mau < input.dau) {
    warnings.push("Monthly active users are lower than daily active users, which is not possible. Check both values.");
  }
  if (input.peakConcurrentUsers > input.dau) {
    warnings.push("Peak concurrent users exceed daily active users. Check both values.");
  }
  if (input.annualGrowthPercent > 100) {
    warnings.push("Growth above 100% per year is aggressive for planning; consider an autoscaling policy instead of pre-buying capacity.");
  }

  return {
    activeSessions,
    avgConcurrentUsers: round(avgConcurrentUsers, 2),
    peakConcurrentUsers,
    projections,
    steps,
    assumptions,
    warnings,
  };
}
