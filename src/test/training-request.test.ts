import { describe, expect, it } from "vitest";
import { normalizeTrainingPlan, planFormPrefill, planStartDate, plannedWorkoutDate, reconcilePlanCounts, selectedSessionMinutes, trainingRequestSchema, trainingResultSections } from "@/lib/training-request";
import { appConfig } from "@/config";
import type { TrainingInsights } from "@/lib/training-insights-schema";

const suggestion = { code: "DB-EX", phase: "main" as const, sets: 2, reps: 12, load: "15", reason: "" };
const insights = { summary: "", weightDevelopment: "", setDevelopment: "", recommendation: "", answer: "", exercises: [suggestion], goalNotes: "", caution: "", workouts: [0, 2, 4, 6].map((dayOffset) => ({ title: "", focus: "", dayOffset, exercises: [suggestion] })) } satisfies TrainingInsights;
const request = trainingRequestSchema.parse({ mode: "plan", workoutCount: 4, periodDays: 7, question: "Ge mig fyra nya pass med bra blandning under 7 dagar", purpose: "Skidåkning" });

describe("Personal training requests", () => {
  it("analysis results do not include next-workout proposals", () => {
    expect(trainingResultSections("summary")).toEqual({ analysis: true, plan: false });
  });
  it("workout planning results do not include completed-training analysis", () => {
    expect(trainingResultSections("plan")).toEqual({ analysis: false, plan: true });
  });
  it("carries the four-workout seven-day request and purpose unchanged", () => {
    expect(request).toMatchObject({ workoutCount: 4, periodDays: 7, question: "Ge mig fyra nya pass med bra blandning under 7 dagar", purpose: "Skidåkning" });
    expect(normalizeTrainingPlan(insights, request, ["DB-EX"]).workouts).toHaveLength(4);
  });
  it("rejects a plan that does not contain the requested four workouts", () => {
    expect(() => normalizeTrainingPlan({ ...insights, workouts: insights.workouts.slice(0, 3) }, request, ["DB-EX"])).toThrow("invalid-plan");
  });
  it("keeps the last workout inside the seven-day period", () => {
    expect(() => normalizeTrainingPlan({ ...insights, workouts: insights.workouts.map((workout, index) => index === 3 ? { ...workout, dayOffset: 7 } : workout) }, request, ["DB-EX"])).toThrow("invalid-plan");
  });
  it("only includes exercises supplied by the database", () => {
    const extra = { ...suggestion, code: "invented" };
    const output = normalizeTrainingPlan({ ...insights, workouts: insights.workouts.map((workout) => ({ ...workout, exercises: [extra, suggestion] })) }, request, ["DB-EX"]);
    expect(output.workouts.flatMap((workout) => workout.exercises.map((exercise) => exercise.code))).toEqual(["DB-EX", "DB-EX", "DB-EX", "DB-EX"]);
  });
  it("starts the plan on the chosen start date", () => {
    const r = trainingRequestSchema.parse({ mode: "plan", startDate: "2026-12-01" });
    expect(plannedWorkoutDate(planStartDate(r, "2026-11-16"), 2)).toBe("2026-12-03");
    expect(planStartDate(trainingRequestSchema.parse({ mode: "plan" }), "2026-11-16")).toBe("2026-11-16");
  });
  it("formats workout dates as ISO 8601 across year boundaries", () => {
    expect(plannedWorkoutDate("2026-12-30", 6)).toBe("2027-01-05");
  });
  it("retains summary requests without creating a multi-workout plan", () => {
    expect(normalizeTrainingPlan(insights, trainingRequestSchema.parse({}), ["DB-EX"]).workouts).toEqual([]);
  });
  it("plans workouts without a free-text question", () => {
    const bare = trainingRequestSchema.parse({ mode: "plan" });
    expect(bare).toMatchObject({ mode: "plan", question: "", workoutCount: null, periodDays: null });
    expect(normalizeTrainingPlan(insights, bare, ["DB-EX"]).workouts).toHaveLength(4);
  });
});
import { normalizeTrainingPlan as normalizeLong } from "@/lib/training-request";
import { describe as d2, expect as e2, it as i2 } from "vitest";
d2("long sessions", () => {
  i2("keeps more than 5 exercises so long sessions can fill the requested time", () => {
    const ex = Array.from({ length: 10 }, (_, i) => ({ code: `X${i}`, phase: "main" as const, sets: 4, reps: 10, load: "", reason: "" }));
    const out = normalizeLong(
      { summary: "", weightDevelopment: "", setDevelopment: "", recommendation: "", exercises: [], answer: "", goalNotes: "", caution: "", workouts: [{ title: "A", dayOffset: 0, focus: "", exercises: ex }] },
      { mode: "plan", question: "", workoutCount: 1, periodDays: 1, sessionMinutes: 75, purpose: "", startDate: null },
      ex.map((e) => e.code),
    );
    e2(out.workouts[0]?.exercises).toHaveLength(10);
  });
});

import { parseStoredInsights } from "@/lib/training-insights-schema";
describe("stored AI history", () => {
  it("defaults exercises saved before phases existed to main and drops retired warmup text", () => {
    const old = { summary: "", weightDevelopment: "", setDevelopment: "", recommendation: "", exercises: [], answer: "", goalNotes: "", caution: "", workouts: [{ title: "A", dayOffset: 0, focus: "", warmup: "5 min", cooldown: "", exercises: [{ code: "X1", sets: 1, reps: 1, load: "", reason: "" }] }] };
    expect(parseStoredInsights(old).workouts[0]?.exercises[0]?.phase).toBe("main");
  });
  it("carries the AI phase into planned rows", async () => {
    const { suggestionRows } = await import("@/lib/workout-suggestions");
    const rows = suggestionRows([{ code: "MO1", phase: "intro", sets: 1, reps: 300, load: "", reason: "" }, { code: "RX1", phase: "outro", sets: 1, reps: 300, load: "", reason: "" }]);
    expect(rows.map((r) => r.phase)).toEqual(["intro", "outro"]);
  });
});

describe("planFormPrefill", () => {
  const d = { workoutCount: 1, periodDays: 1, sessionMinutes: 45 };
  it("uses config defaults without earlier plan requests", () => {
    expect(planFormPrefill([{ mode: "summary" }], d)).toEqual({ workoutCount: "1", periodDays: "1", sessionMinutes: "45" });
  });
  it("uses the newest plan request", () => {
    const rows = [{ mode: "summary" }, { mode: "plan", workoutCount: 5, periodDays: 6, sessionMinutes: 60 }, { mode: "plan", workoutCount: 2, periodDays: 2, sessionMinutes: 30 }];
    expect(planFormPrefill(rows, d)).toEqual({ workoutCount: "5", periodDays: "6", sessionMinutes: "60" });
  });
});

describe("plan field reconciliation", () => {
  it("raises days to match an increased workout count", () => {
    expect(reconcilePlanCounts("5", "3", "workoutCount")).toEqual({ workoutCount: "5", periodDays: "5" });
  });
  it("lowers workouts to match decreased days", () => {
    expect(reconcilePlanCounts("5", "2", "periodDays")).toEqual({ workoutCount: "2", periodDays: "2" });
  });
  it("keeps compatible counts and optional empty fields unchanged", () => {
    expect(reconcilePlanCounts("3", "7", "workoutCount")).toEqual({ workoutCount: "3", periodDays: "7" });
    expect(reconcilePlanCounts("", "2", "periodDays")).toEqual({ workoutCount: "", periodDays: "2" });
    expect(reconcilePlanCounts("3", "", "workoutCount")).toEqual({ workoutCount: "3", periodDays: "" });
  });
  it("offers only the seven approved session lengths including 120 minutes", () => {
    expect(appConfig.ai.sessionMinutesOptions).toEqual([15, 30, 45, 60, 75, 90, 120]);
    expect(selectedSessionMinutes("120", appConfig.ai.sessionMinutesOptions)).toBe("120");
  });
  it("leaves unsupported prefilled lengths unselected", () => {
    expect(selectedSessionMinutes("100", appConfig.ai.sessionMinutesOptions)).toBe("");
    expect(selectedSessionMinutes("45", appConfig.ai.sessionMinutesOptions)).toBe("45");
  });
});
