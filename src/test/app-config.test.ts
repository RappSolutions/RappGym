import { describe, expect, it } from "vitest";
import { appConfig } from "@/config";

describe("app config brand palette", () => {
  it("holds the four brand colours", () => {
    expect(appConfig.brand.colors).toEqual({
      background: "#0063FF",
      around: "#0042AD",
      highlight: "#FFFF00",
      white: "#FFFFFF",
    });
  });

  it("derives the category fallback colour from the brand background in lowercase", () => {
    expect(appConfig.stats.categoryFallbackColor).toBe("#0063ff");
  });
});

describe("app config AI plan defaults", () => {
  it("defaults an empty plan request to one workout over one day", () => {
    expect(appConfig.ai.planDefaults).toEqual({ workoutCount: 1, periodDays: 1, sessionMinutes: 45 });
  });
});
