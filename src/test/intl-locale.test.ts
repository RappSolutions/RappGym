import { describe, expect, it } from "vitest";
import { ENGLISH_LANGUAGE_NAME, INTL_LOCALE, supportedLanguages } from "@/lib/i18n-core";
import { formatTonnage } from "@/lib/tonnage";

describe("intl locale map", () => {
  it("maps every supported language", () => {
    expect(INTL_LOCALE).toEqual({ en: "en-GB", sv: "sv-SE", de: "de-DE", fr: "fr-FR", es: "es-ES", fi: "fi-FI" });
    expect(Object.keys(ENGLISH_LANGUAGE_NAME).sort()).toEqual([...supportedLanguages].sort());
    expect(ENGLISH_LANGUAGE_NAME.fi).toBe("Finnish");
  });
  it("formats tonnage with the UI language decimal separator", () => {
    expect(formatTonnage(14200, "de")).toBe("14,2 t");
    expect(formatTonnage(14200, "en")).toBe("14.2 t");
  });
});
