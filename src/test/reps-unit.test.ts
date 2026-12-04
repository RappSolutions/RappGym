import { describe, expect, it } from "vitest";
import { secondsToUnit } from "@/lib/reps-unit";
import { formatStopwatch } from "@/components/workout/Stopwatch";

describe("stopwatch to result", () => {
  it("stores seconds as-is", () => expect(secondsToUnit(75, "sec")).toBe(75));
  it("floors minutes with 5 s grace", () => {
    for (const [sec, min] of [[0, 0], [54, 0], [55, 1], [114, 1], [115, 2], [174, 2], [175, 3]] as const) expect(secondsToUnit(sec, "min")).toBe(min);
  });
  it("uses configured grace", () => expect(secondsToUnit(50, "min", 10)).toBe(1));
  it("formats mm:ss", () => expect(formatStopwatch(65_900)).toBe("01:05"));
});

import { stopwatchTenths } from "@/components/workout/Stopwatch";
describe("stopwatchTenths", () => {
  it("returns the tenths digit", () => expect(stopwatchTenths(65_390)).toBe(3));
});
