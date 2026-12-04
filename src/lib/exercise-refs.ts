import type { Tables } from "@/integrations/supabase/types";

export type Translation = { language_code: string; name: string; instructions?: string };
export type ExerciseCategory = Tables<"exercise_categories"> & { translations: Translation[] };
export type ExerciseEquipment = Tables<"exercise_equipment"> & { translations: Translation[] };

/** Exercise read with its category/equipment joined through the real FKs. */
export const EXERCISE_SELECT = "*, translations:exercise_translations(language_code,name,instructions), cat:exercise_categories(name,code_prefix,color,sort_order,translations:category_translations(language_code,name)), eq:exercise_equipment(name,translations:equipment_translations(language_code,name))";

type Joined = Tables<"exercises"> & {
  translations?: Translation[];
  cat?: Pick<ExerciseCategory, "name" | "code_prefix" | "color" | "sort_order" | "translations"> | null;
  eq?: Pick<ExerciseEquipment, "name" | "translations"> | null;
};
export type ExerciseRow = Tables<"exercises"> & { translations: Translation[]; category: string; equipment: string; category_color: string; category_sort: number; category_translations: Translation[]; equipment_translations: Translation[] };

/** Category and equipment names come from the FK rows; base names are English, other languages live in FK-linked translation rows. */
export function normalizeExercise(row: Joined): ExerciseRow {
  const { cat, eq, ...rest } = row;
  return {
    ...rest,
    translations: row.translations ?? [],
    category: cat?.name ?? "",
    equipment: eq?.name ?? "",
    category_color: cat?.color ?? "",
    category_sort: cat?.sort_order ?? 9999,
    category_translations: cat?.translations ?? [],
    equipment_translations: eq?.translations ?? [],
  };
}

/** Next free code for a category prefix, e.g. PU1..PU10 -> PU11; prefixes are read from the database. */
export function nextExerciseCode(prefix: string, codes: readonly string[]): string {
  const p = prefix.trim().toUpperCase();
  const re = new RegExp(`^${p.replace(/[^A-Z]/g, "")}(\\d+)$`);
  let max = 0;
  for (const c of codes) {
    const m = re.exec(c.toUpperCase());
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${p}${max + 1}`;
}

/** Next free number within a category (max + 1); the prefix itself always comes from the category. */
export function nextCodeNumber(categoryId: string, exercises: readonly { id: string; category_id: string; code_number: number }[], exceptId?: string): number {
  return exercises.reduce((m, e) => (e.category_id === categoryId && e.id !== exceptId ? Math.max(m, e.code_number) : m), 0) + 1;
}

/** Resolve relational translation rows, falling back to the English base per field. */
export function translated(translations: readonly Translation[] | null | undefined, language: string, key: "name" | "instructions", base: string): string {
  if (language === "en") return base;
  const value = translations?.find((row) => row.language_code === language)?.[key];
  return value?.trim() ? value : base;
}
