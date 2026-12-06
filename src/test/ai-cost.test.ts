import { describe, expect, it } from "vitest";
import { aiCostUsd, imageCostUsd, estimateUsage, DEFAULT_USAGE } from "@/lib/ai-cost";

describe("AI cost", () => {
  it("prices input and output tokens separately", () => {
    const lovable = { input_usd_per_mtoken: 1.25, output_usd_per_mtoken: 10 };
    expect(aiCostUsd(lovable, 1_000_000, 0)).toBe(1.25);
    expect(aiCostUsd(lovable, 0, 1_000_000)).toBe(10);
  });
  it("uses the chosen provider/model prices, not Lovable defaults", () => {
    expect(aiCostUsd({ input_usd_per_mtoken: 2, output_usd_per_mtoken: 8 }, 500_000, 250_000)).toBe(3);
  });
  it("prices an image from its selected model", () => {
    expect(imageCostUsd({ image_usd_per_image: 0.15 })).toBe(0.15);
    expect(imageCostUsd({ image_usd_per_image: 0.04 })).toBe(0.04);
  });
  it("rejects missing prices rather than treating them as free", () => {
    expect(() => aiCostUsd({ input_usd_per_mtoken: null, output_usd_per_mtoken: 1 }, 1, 1)).toThrow();
    expect(() => imageCostUsd({ image_usd_per_image: null })).toThrow();
  });
  it("estimates from earlier runs of the same mode only", () => {
    const past = [{ mode: "plan", inputTokens: 1000, outputTokens: 2000 }, { mode: "plan", inputTokens: 3000, outputTokens: 4000 }, { mode: "summary", inputTokens: 9, outputTokens: 9 }];
    expect(estimateUsage("plan", past)).toEqual({ input: 2000, output: 3000 });
  });
  it("falls back to defaults without history", () => {
    expect(estimateUsage("summary", [])).toEqual(DEFAULT_USAGE.summary);
  });
});
