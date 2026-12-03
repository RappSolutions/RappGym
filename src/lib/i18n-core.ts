import i18next from "i18next";
import en from "@/locales/en.json";
import sv from "@/locales/sv.json";

export const resources = { en: { translation: en }, sv: { translation: sv } } as const;
export const supportedLanguages = ["en", "sv"] as const;
export type Language = (typeof supportedLanguages)[number];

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
  lng: "sv",
  fallbackLng: "en",
  supportedLngs: [...supportedLanguages],
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});
