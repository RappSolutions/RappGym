import { describe, expect, it } from "vitest";
import { dashboardStats } from "@/lib/dashboard";
import type { Exercise, LogEntry } from "@/lib/gym";

const e = (date: string, code: string, sets: number, reps: number, load = "10") => ({ date, code, sets, reps, load }) as LogEntry;
const ex = [{ code: "PU1", category_id: "c-push", category: "Push" }, { code: "LE1", category_id: "c-legs", category: "Legs" }] as Exercise[];
const log = [e("2026-11-03", "PU1", 4, 10), e("2026-11-10", "LE1", 2, 12), e("2026-11-14", "PU1", 1, 8)];

describe("dashboardStats", () => {
  const s = dashboardStats(log, ex, "2026-11-15");
  it("sums 30-day volume as sets × reps × kg", () => expect(s.volume30).toBe(400 + 240 + 80));
  it("averages workouts per week over 4 weeks", () => expect(s.avgPerWeek4).toBe(0.75));
  it("counts unique exercise codes over 30 days", () => expect(s.activeExercises30).toBe(2));
  it("counts workouts this Monday-based week", () => expect(s.workoutsThisWeek).toBe(2));
  it("counts days since last workout", () => expect(s.daysSinceLast).toBe(1));
  it("counts consecutive weeks with workouts", () => expect(s.weekStreak).toBe(2));
  it("splits sets by category over 30 days", () => expect(s.perCategory30.get("c-push")).toBe(5));
});
