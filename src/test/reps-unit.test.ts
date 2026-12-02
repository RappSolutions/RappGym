import { describe, expect, it } from "vitest";
import { secondsToUnit } from "@/lib/reps-unit";
import { formatStopwatch } from "@/components/workout/Stopwatch";

describe("stopwatch to result", () => {
  it("stores seconds as-is", () => expect(secondsToUnit(75, "sec")).toBe(75));
  it("rounds minutes, minimum 1", () => { expect(secondsToUnit(150, "min")).toBe(3); expect(secondsToUnit(10, "min")).toBe(1); });
  it("formats mm:ss", () => expect(formatStopwatch(65_900)).toBe("01:05"));
});
