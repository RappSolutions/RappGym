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
