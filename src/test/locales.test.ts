import { describe, expect, it } from "vitest";
import sv from "@/locales/sv.json";
import en from "@/locales/en.json";
import { i18n, resources, supportedLanguages } from "@/lib/i18n-core";

const flat = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const leaves = (o: object, p = ""): [string, unknown][] => Object.entries(o).flatMap(([k, v]): [string, unknown][] =>
  typeof v === "object" && v ? leaves(v, `${p}${k}.`) : [[`${p}${k}`, v]]);
const tokens = (s: string, pattern: RegExp) => (s.match(pattern) ?? []).sort();

describe("locale resources", () => {
  it("registers all six supported languages", () => {
    expect(supportedLanguages).toEqual(["en", "sv", "de", "fr", "es", "fi"]);
    expect(Object.keys(resources)).toEqual([...supportedLanguages]);
  });
  it("English has exactly the same keys as Swedish", () => {
    expect(flat(en).sort()).toEqual(flat(sv).sort());
  });
  for (const language of supportedLanguages) {
    it(`${language} preserves English keys, value types, interpolation and markup`, () => {
      const locale = resources[language].translation;
      expect(flat(locale).sort()).toEqual(flat(en).sort());
      const values = Object.fromEntries(leaves(locale));
      for (const [key, source] of leaves(en)) {
        const value = values[key];
        expect(typeof value, key).toBe(typeof source);
        if (typeof source === "string" && typeof value === "string") {
          expect(value.trim().length, key).toBeGreaterThan(0);
          expect(tokens(value, /\{\{[^}]+\}\}/g), key).toEqual(tokens(source, /\{\{[^}]+\}\}/g));
          expect(tokens(value, /<\/?[^>]+>/g), key).toEqual(tokens(source, /<\/?[^>]+>/g));
        }
      }
    });
  }
  it("interpolates and resolves per language", () => {
    expect(i18n.getFixedT("sv")("nav.tabs.workout")).toBe("Pass");
    expect(i18n.getFixedT("en")("nav.tabs.workout")).toBe("Workouts");
  });
  it.each([
    ["de", "Trainingseinheiten", "Sprache", "Ansicht für Alex", "Runde 2/3"],
    ["fr", "Séances", "Langue", "Vue de Alex", "Tour 2/3"],
    ["es", "Entrenamientos", "Idioma", "Viendo a Alex", "Vuelta 2/3"],
    ["fi", "Harjoitukset", "Kieli", "Käyttäjän Alex näkymä", "Kierros 2/3"],
  ] as const)("resolves and interpolates %s without falling back to English", (language, workout, label, viewing, lap) => {
    const t = i18n.getFixedT(language);
    expect(t("nav.tabs.workout")).toBe(workout);
    expect(t("i18n.language")).toBe(label);
    expect(t("userView.viewing", { name: "Alex" })).toBe(viewing);
    expect(t("circuitRunner.lap", { v0: 2, laps: 3 })).toBe(lap);
  });
});
