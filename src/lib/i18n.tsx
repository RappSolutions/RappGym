import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { i18n, supportedLanguages, type Language } from "./i18n-core";
import type { Exercise } from "./gym";
import type { Json } from "@/integrations/supabase/types";
import { translated } from "./exercise-refs";
import { Button } from "@/components/ui/button";
import { ChevronDown, Languages } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";

export type { Language } from "./i18n-core";
const LanguageContext = createContext<{ language: Language; setLanguage: (v: Language) => void }>({ language: "sv", setLanguage: () => {} });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("sv");
  useEffect(() => { const stored = localStorage.getItem("gym-language"); const match = supportedLanguages.find((l) => l === stored); if (match) setLanguageState(match); }, []);
  useEffect(() => { document.documentElement.lang = language; void i18n.changeLanguage(language); }, [language]);
  const setLanguage = (v: Language) => { localStorage.setItem("gym-language", v); setLanguageState(v); };
  return <LanguageContext.Provider value={{ language, setLanguage }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  const t = i18n.getFixedT(context.language);
  return { ...context, t, localize: (ex: Exercise) => localizeExercise(ex, context.language), refName: (row: { name: string; translations?: Json }) => refName(row, context.language) };
}
/** Base fields are English; every other language is read from translations[language]. */
export function localizeExercise(ex: Exercise, language: Language): Exercise {
  return {
    ...ex,
    name: translated(ex.translations, language, "name", ex.name),
    instructions: translated(ex.translations, language, "instructions", ex.instructions),
    category: translated(ex.category_translations, language, "name", ex.category),
    equipment: translated(ex.equipment_translations, language, "name", ex.equipment),
  };
}
/** Localized name of a category or equipment row. */
export function refName(row: { name: string; translations?: Json }, language: Language): string {
  return translated(row.translations, language, "name", row.name);
}
/** Native language names and flag assets; add one entry per supported language. */
// Flags are embedded SVG artwork: one mechanism, no managed assets or remote fetches.
const flagSvg = (artwork: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16">${artwork}</svg>`)}`;
const languageMeta: Record<Language, { name: string; flag: string }> = {
  en: { name: "English", flag: flagSvg('<clipPath id="u"><path d="M0 0h24v16H0z"/></clipPath><g clip-path="url(#u)"><path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="3.2" d="M0 0l24 16M24 0L0 16"/><path stroke="#c8102e" stroke-width="1.6" d="M0 0l24 16M24 0L0 16"/><path stroke="#fff" stroke-width="5.3" d="M12 0v16M0 8h24"/><path stroke="#c8102e" stroke-width="3.2" d="M12 0v16M0 8h24"/></g>') },
  sv: { name: "Svenska", flag: flagSvg('<path fill="#006aa7" d="M0 0h24v16H0z"/><path fill="#fecc00" d="M7 0h3v16H7z"/><path fill="#fecc00" d="M0 6.5h24v3H0z"/>') },
  de: { name: "Deutsch", flag: flagSvg('<path fill="#ffce00" d="M0 0h24v16H0z"/><path fill="#000" d="M0 0h24v5.333H0z"/><path fill="#d00" d="M0 5.333h24v5.334H0z"/>') },
  fr: { name: "Français", flag: flagSvg('<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#002654" d="M0 0h8v16H0z"/><path fill="#ed2939" d="M16 0h8v16h-8z"/>') },
  es: { name: "Español", flag: flagSvg('<path fill="#aa151b" d="M0 0h24v16H0z"/><path fill="#f1bf00" d="M0 4h24v8H0z"/>') },
  fi: { name: "Suomi", flag: flagSvg('<path fill="#fff" d="M0 0h24v16H0z"/><path fill="#003580" d="M6.5 0h4.5v16H6.5z"/><path fill="#003580" d="M0 5.75h24v4.5H0z"/>') },
};
function Flag({ value }: { value: Language }) {
  return <img src={languageMeta[value].flag} alt="" aria-hidden="true" width={24} height={16} className="h-4 w-6 shrink-0 rounded-[2px] object-fill" />;
}
function LanguageItems() {
  const { language, setLanguage } = useLanguage();
  return <DropdownMenuRadioGroup value={language} onValueChange={(v) => { const m = supportedLanguages.find((l) => l === v); if (m) setLanguage(m); }}>{supportedLanguages.map((l) => <DropdownMenuRadioItem key={l} value={l} className="h-11 gap-2"><Flag value={l} />{languageMeta[l].name}</DropdownMenuRadioItem>)}</DropdownMenuRadioGroup>;
}
/** Standalone language dropdown (scales to any number of languages). */
export function LanguagePicker() {
  const { language, t } = useLanguage();
  return <DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" aria-label={t("i18n.language")} className="h-10 shrink-0 gap-2 px-2"><Flag value={language} /><span className="text-sm">{languageMeta[language].name}</span><ChevronDown className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><LanguageItems /></DropdownMenuContent></DropdownMenu>;
}
/** Language submenu row for use inside another DropdownMenu. */
export function LanguageMenuSub() {
  const { language, t } = useLanguage();
  return <DropdownMenuSub><DropdownMenuSubTrigger className="h-12 gap-2"><Languages className="size-4" /><span className="flex-1">{t("i18n.language")}</span><Flag value={language} /><span className="text-xs text-muted-foreground">{languageMeta[language].name}</span></DropdownMenuSubTrigger><DropdownMenuSubContent><LanguageItems /></DropdownMenuSubContent></DropdownMenuSub>;
}
