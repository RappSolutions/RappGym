import { tonnageSummary } from "./tonnage";

/** Groups items by ISO month (YYYY-MM) of their ISO date, keeping input order within and between months. */
export function groupByMonth<T>(items: readonly T[], dateOf: (item: T) => string): { month: string; items: T[] }[] {
  const out: { month: string; items: T[] }[] = [];
  for (const item of items) {
    const month = dateOf(item).slice(0, 7);
    const last = out[out.length - 1];
    if (last?.month === month) last.items.push(item);
    else out.push({ month, items: [item] });
  }
  return out;
}

type Entries = Parameters<typeof tonnageSummary>[0];
/** Month totals for Logg: workout groups, summed duration minutes and tonnage kg. */
export function monthLogSummary(groups: readonly { entries: Entries }[]) {
  return groups.reduce((s, g) => { const x = tonnageSummary(g.entries); return { workouts: s.workouts + 1, minutes: s.minutes + x.minutes, kg: s.kg + x.kg }; }, { workouts: 0, minutes: 0, kg: 0 });
}
