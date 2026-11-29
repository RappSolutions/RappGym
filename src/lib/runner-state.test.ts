import { describe, expect, it } from "vitest";
import { completedStepKeys, emptyRunnerState, lapMinutes, logSectionHeaders, parseRunnerState, remainingLapMinutes, nextRunnerStep, runnerStepKey, getLapProgress } from "./runner-state";
import { workoutSteps } from "./circuit";

describe("runner recovery", () => {
  it("restores cursor, skipped steps, inputs and timing after a reload", () => {
    const state = { ...emptyRunnerState(), cursor: "exercise:3", fromIdx: 4, skipped: ["exercise:1"], lapStartedAt: 1000, lapKey: "main:2", loads: [["exercise", "20"]], reps: [["exercise", 10]] };
    expect(parseRunnerState(JSON.stringify(state))).toEqual(state);
  });
  it("ignores malformed storage", () => expect(parseRunnerState("broken")).toEqual(emptyRunnerState()));
});
describe("out-of-order runner completion", () => {
  const rows = [1, 2, 3, 4].map((id) => ({ id: String(id), sets: 2, phase: "main" }));
  const steps = workoutSteps(rows, true);
  function transition(index: number, keys: string[], circuit = true, plan = steps) {
    const current = plan[index];
    if (!current) throw new Error("Missing test step");
    return nextRunnerStep(plan, current, new Set(keys), circuit);
  }
  it("1 → 3 → 4 returns to 2 without announcing lap completion", () => {
    const result = transition(3, ["1:1", "3:1", "4:1"]);
    expect(result.next && runnerStepKey(result.next)).toBe("2:1");
    expect(result.lapComplete).toBe(false);
  });
  it("announces lap completion only after 2 is also completed", () => {
    const result = transition(1, ["1:1", "2:1", "3:1", "4:1"]);
    expect(result.lapComplete).toBe(true);
    expect(result.next && runnerStepKey(result.next)).toBe("1:2");
    expect(result.complete).toBe(false);
  });
  it("returns to a missing set in an earlier lap before leaving the phase", () => {
    const result = transition(7, steps.filter((s) => runnerStepKey(s) !== "2:1").map(runnerStepKey));
    expect(result.next && runnerStepKey(result.next)).toBe("2:1");
    expect(result.phaseComplete).toBe(false);
    expect(result.complete).toBe(false);
  });
  it("cannot finish outro while an earlier phase contains unfinished work", () => {
    const plan = workoutSteps([...rows, { id: "outro", sets: 1, phase: "outro" }], true);
    const result = transition(8, plan.filter((s) => runnerStepKey(s) !== "2:1").map(runnerStepKey), true, plan);
    expect(result.next && runnerStepKey(result.next)).toBe("2:1");
    expect(result.complete).toBe(false);
  });
  it("finishes without outro only when every set in every lap is completed", () => {
    expect(transition(7, steps.map(runnerStepKey)).complete).toBe(true);
    expect(transition(7, steps.map(runnerStepKey)).next).toBeNull();
  });
  it("linear mode also returns to earlier unfinished sets", () => {
    const plan = workoutSteps(rows, false);
    const result = transition(7, plan.filter((s) => runnerStepKey(s) !== "2:1").map(runnerStepKey), false, plan);
    expect(result.next && runnerStepKey(result.next)).toBe("2:1");
    expect(result.complete).toBe(false);
  });
});
describe("lap progress", () => {
  const steps = workoutSteps([
    ...[1, 2, 3, 4].map((id) => ({ id: String(id), sets: 2, phase: "main" })),
    { id: "outro", sets: 1, phase: "outro" },
  ], true);
  it("treats 0 of 4 as unstarted", () => {
    expect(getLapProgress(steps, new Set(), "main", 1)).toEqual({ done: 0, total: 4, status: "unstarted" });
  });
  it("counts one completed set as partial", () => {
    expect(getLapProgress(steps, new Set(["2:1"]), "main", 1)).toEqual({ done: 1, total: 4, status: "partial" });
  });
  it("counts 3 of 4 despite out-of-order completion and excludes other laps and phases", () => {
    expect(getLapProgress(steps, new Set(["1:1", "3:1", "4:1", "2:2", "outro:1"]), "main", 1)).toEqual({ done: 3, total: 4, status: "partial" });
  });
  it("treats 4 of 4 as completed", () => {
    expect(getLapProgress(steps, new Set(["1:1", "2:1", "3:1", "4:1"]), "main", 1)).toEqual({ done: 4, total: 4, status: "completed" });
  });
  it("never treats an empty lap as completed", () => {
    expect(getLapProgress(steps, new Set(steps.map(runnerStepKey)), "main", 3)).toEqual({ done: 0, total: 0, status: "unstarted" });
  });
});
describe("lap timing", () => {
  it("includes exercise one, from actual lap start to completion", () => expect(lapMinutes(0, 660000)).toBe(11));
  it("never invents an unknown start", () => expect(lapMinutes(null, 660000)).toBeNull());
  it("two remaining 11-minute laps plus one minute rest each means 24 minutes", () => expect(remainingLapMinutes([11], 2, false)).toBe(24));
  it("never gives a spontaneous workout a fictional finish estimate", () => expect(remainingLapMinutes([11], 2, true)).toBeNull());
});
describe("factual set positions", () => {
  const steps = workoutSteps([{ id: "row", exercise_id: "exercise", code: "MB5", phase: "main", sets: 3 }], true);
  it("logging set 2 does not turn skipped set 1 into a completed set", () => {
    expect([...completedStepKeys(steps, [{ exercise_id: "exercise", code: "MB5", phase: "main", set_number: 2, sets: 1 }])]).toEqual(["row:2"]);
  });
  it("allocates legacy completed repeats only in memory", () => {
    const logs = [{ exercise_id: "exercise", code: "MB5", phase: "main", set_number: null, sets: 2 }];
    expect([...completedStepKeys(steps, logs)]).toEqual(["row:1", "row:2"]);
    expect(logs[0]?.set_number).toBeNull();
  });
});
describe("log section boundaries", () => {
  it("infers display-only circuit laps from individual repeats without modifying historical facts", () => {
    const rows = ["A", "B", "A", "B"].map((code, i) => ({ code, phase: "main", lap: null, sets: 1, created_at: `2026-11-22T10:0${i}:00Z` }));
    expect(logSectionHeaders(rows, true)).toEqual([{ phase: null, lap: 1, estimated: true }, null, { phase: null, lap: 2, estimated: true }, null]);
    expect(rows.map((r) => r.lap)).toEqual([null, null, null, null]);
    expect(logSectionHeaders(rows, false)).toEqual([null, null, null, null]);
  });
  it("never infers laps from aggregated imported sets", () => {
    const rows = ["A", "B", "A"].map((code, i) => ({ code, phase: "main", lap: null, sets: 3, created_at: `2026-11-22T10:0${i}:00Z` }));
    expect(logSectionHeaders(rows, true)).toEqual([null, null, null]);
  });
  it("omits a single phase and lap", () => expect(logSectionHeaders([{ phase: "main", lap: 1 }])).toEqual([null]));
  it("marks the first entry of each lap without repeating phase labels", () => expect(logSectionHeaders([{ phase: "main", lap: 1 }, { phase: "main", lap: 1 }, { phase: "main", lap: 2 }])).toEqual([{ phase: null, lap: 1 }, null, { phase: null, lap: 2 }]));
  it("shows multiple phases, leaving unknown historical laps unknown", () => expect(logSectionHeaders([{ phase: "intro", lap: null }, { phase: "main", lap: null }])).toEqual([{ phase: "intro", lap: null }, { phase: "main", lap: null }]));
});