import { describe, expect, it } from "vitest";
import { groupByMonth, monthLogSummary } from "@/lib/month-groups";
describe("groupByMonth", () => {
  it("groups by YYYY-MM keeping order", () => {
    expect(groupByMonth(["2026-12-05", "2026-12-01", "2026-11-30"], (d) => d)).toEqual([{ month: "2026-12", items: ["2026-12-05", "2026-12-01"] }, { month: "2026-11", items: ["2026-11-30"] }]);
  });
  it("month summary counts workouts", () => {
    expect(monthLogSummary([{ entries: [] }, { entries: [] }]).workouts).toBe(2);
  });
});
