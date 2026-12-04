import { describe, expect, it } from "vitest";
import { workoutDetailsPatch } from "@/lib/workout-details";

describe("workoutDetailsPatch", () => {
  it("changes name and date on an unfinished workout", () => {
    expect(workoutDetailsPatch({ title: " Ben ", date: "2026-12-05", completed: false })).toEqual({ title: "Ben", scheduled_date: "2026-12-05" });
  });
  it("never changes the date of a completed workout", () => {
    expect(workoutDetailsPatch({ title: "Ben", date: "2026-12-05", completed: true })).toEqual({ title: "Ben" });
  });
  it("rejects an empty name and a non-ISO date", () => {
    expect(workoutDetailsPatch({ title: "  ", date: "2026-12-05", completed: false })).toBeNull();
    expect(workoutDetailsPatch({ title: "Ben", date: "05/12/2026", completed: false })).toBeNull();
  });
});
