import { describe, expect, it } from "vitest";
import sv from "@/locales/sv.json";
import en from "@/locales/en.json";
import { i18n, defaultLanguage, resources, supportedLanguages } from "@/lib/i18n-core";

const flat = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const leaves = (o: object, p = ""): [string, unknown][] => Object.entries(o).flatMap(([k, v]): [string, unknown][] =>
  typeof v === "object" && v ? leaves(v, `${p}${k}.`) : [[`${p}${k}`, v]]);
const tokens = (s: string, pattern: RegExp) => (s.match(pattern) ?? []).sort();

describe("locale resources", () => {
  it("defaults to English when no language is supplied", () => {
    expect(defaultLanguage).toBe("en");
    expect(i18n.options.lng).toBe("en");
    expect(i18n.resolvedLanguage).toBe("en");
  });
  it("registers every locale file automatically", () => {
    expect(supportedLanguages.length).toBeGreaterThan(0);
    expect(Object.keys(resources)).toEqual([...supportedLanguages]);
  });
  it("English has exactly the same keys as Swedish", () => {
    expect(flat(en).sort()).toEqual(flat(sv).sort());
  });
  for (const language of supportedLanguages) {
    it(`${language} preserves English keys, value types, interpolation and markup`, () => {
      const locale = resources[language]?.translation ?? {};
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
  for (const language of supportedLanguages) {
    it(`interpolates ${language} from its own resource`, () => {
      const source = resources[language]?.translation;
      if (!source) throw new Error(`Missing locale ${language}`);
      const t = i18n.getFixedT(language, "translation");
      expect(t("nav.tabs.workout")).toBe(source.nav.tabs.workout);
      expect(t("userView.viewing", { name: "Alex" })).toBe(source.userView.viewing.replace("{{name}}", "Alex"));
    });
  }
});
