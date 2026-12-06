import i18next from "i18next";
import { appConfig } from "@/config/app-config";
import sv from "@/locales/sv.json";
import { z } from "zod";

const localeFiles = import.meta.glob<{ default: typeof sv }>("../locales/*.json", { eager: true });
export const resources = Object.fromEntries(Object.entries(localeFiles).map(([path, module]) => [path.split("/").at(-1)?.replace(/\.json$/, "") ?? "", { translation: module.default }]));
export const supportedLanguages = Object.keys(resources);
export type Language = Extract<keyof typeof resources, string>;
export const defaultLanguage = appConfig.language.default;
export const languageCodeSchema = z.string().regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/);

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: typeof sv };
  }
}

/** Single app-wide i18next instance; English is the fallback language (sv.json still types the keys). */
export const i18n = i18next.createInstance();
void i18n.init({
  resources,
  defaultNS: "translation",
  lng: defaultLanguage,
  fallbackLng: "en",
  supportedLngs: [...supportedLanguages],
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});
/** Use BCP 47 codes directly; preserve British English and Swedish conventions. */
const localeOverrides: Record<string, string> = { en: "en-GB", sv: "sv-SE" };
export const intlLocale = (language: Language): string => localeOverrides[language] ?? new Intl.Locale(language).maximize().baseName.replace(/-[A-Z][a-z]{3}/, "");
export const englishLanguageName = (language: string): string => new Intl.DisplayNames(["en"], { type: "language" }).of(language) ?? language;
