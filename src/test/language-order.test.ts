import { describe, expect, it } from "vitest";
import { orderLanguages } from "@/lib/language-order";
describe("orderLanguages", () => {
  it("follows DB sort_order, skips DB rows without locale file, appends locale files without DB row", () => {
    expect(orderLanguages(["en", "sv", "de"] as const, [{ code: "sv" }, { code: "fi" }, { code: "en" }])).toEqual(["sv", "en", "de"]);
  });
});
