import i18next from "i18next";
import en from "@/locales/en.json";
import sv from "@/locales/sv.json";
import de from "@/locales/de.json";
import fr from "@/locales/fr.json";
import es from "@/locales/es.json";
import fi from "@/locales/fi.json";

export const resources = {
  en: { translation: en },
  sv: { translation: sv },
  de: { translation: de },
  fr: { translation: fr },
  es: { translation: es },
  fi: { translation: fi },
} as const;
export const supportedLanguages = ["en", "sv", "de", "fr", "es", "fi"] as const;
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
/** Language for bilingual content and server calls: Swedish stays Swedish, every other UI language uses the English base. */
export const contentLanguage = (language: Language): "sv" | "en" => (language === "sv" ? "sv" : "en");
