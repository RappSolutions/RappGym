/** Languages with a locale file, in DB sort_order (rows from public_languages, already sorted); locale files without a DB row last. */
export function orderLanguages<L extends string>(supported: readonly L[], rows: readonly { code: string }[]): L[] {
  const fromDb = rows.map((r) => r.code).filter((c): c is L => (supported as readonly string[]).includes(c));
  return [...new Set(fromDb), ...supported.filter((l) => !fromDb.includes(l))];
}
