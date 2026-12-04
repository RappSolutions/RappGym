import { describe, expect, it } from "vitest";
import { englishLanguageName, intlLocale, supportedLanguages } from "@/lib/i18n-core";
import { formatTonnage } from "@/lib/tonnage";

describe("intl locale map", () => {
  it("maps every supported language", () => {
    expect(["en", "sv", "de", "fr", "es", "fi"].map(intlLocale)).toEqual(["en-GB", "sv-SE", "de-DE", "fr-FR", "es-ES", "fi-FI"]);
    for (const language of supportedLanguages) expect(englishLanguageName(language)).toBeTruthy();
    expect(englishLanguageName("fi")).toBe("Finnish");
    expect(intlLocale("it")).toBe("it-IT");
  });
  it("formats tonnage with the UI language decimal separator", () => {
    expect(formatTonnage(14200, "de")).toBe("14,2 t");
    expect(formatTonnage(14200, "en")).toBe("14.2 t");
  });
});
