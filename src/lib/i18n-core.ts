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
/** BCP 47 locale per UI language for Intl number and date formatting. */
export const INTL_LOCALE: Record<Language, string> = { en: "en-GB", sv: "sv-SE", de: "de-DE", fr: "fr-FR", es: "es-ES", fi: "fi-FI" };
export const intlLocale = (language: Language): string => INTL_LOCALE[language];
/** English language names for AI prompts; independent of the UI translation files. */
export const ENGLISH_LANGUAGE_NAME: Record<Language, string> = { en: "English", sv: "Swedish", de: "German", fr: "French", es: "Spanish", fi: "Finnish" };
/** Language for bilingual content and server calls: Swedish stays Swedish, every other UI language uses the English base. */
export const contentLanguage = (language: Language): "sv" | "en" => (language === "sv" ? "sv" : "en");
