import { appConfig } from "@/config";
import type { Exercise, LogEntry } from "@/lib/gym";
import { completedEntries } from "@/lib/workout-suggestions";
import { rowTonnage } from "@/lib/tonnage";

const DAY = 86_400_000;
const toDay = (iso: string) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY);
/** Monday-based week index. 1970-01-01 was a Thursday. */
const weekOf = (day: number) => Math.floor((day + 3) / 7);

export function dashboardStats(log: LogEntry[], exercises: Exercise[], today: string) {
  log = completedEntries(log);
  const t = toDay(today);
  const dates = [...new Set(log.map((e) => e.date))].sort();
  const days = dates.map(toDay);
  const last = dates.at(-1) ?? null;
  const weeks = new Set(days.map(weekOf));
  let streak = 0;
  let w = weekOf(t);
  if (!weeks.has(w)) w -= 1;
  while (weeks.has(w)) { streak++; w--; }
  const catOf = new Map(exercises.map((e) => [e.code, e.category_id]));
  /** Keyed by category_id. */
  const perCategory30 = new Map<string, number>();
  const codes30 = new Set<string>();
  let volume30 = 0;
  for (const e of log) {
    const d = toDay(e.date);
    if (d > t - appConfig.stats.dashboard.recentWindowDays && d <= t) {
      const c = catOf.get(e.code) ?? "";
      perCategory30.set(c, (perCategory30.get(c) ?? 0) + (e.sets ?? 1));
      codes30.add(e.code);
      volume30 += rowTonnage(e);
    }
  }
  const workoutsLast28 = days.filter((d) => d > t - appConfig.stats.dashboard.averageWindowWeeks * 7 && d <= t).length;
  return {
    workoutsThisWeek: days.filter((d) => weekOf(d) === weekOf(t)).length,
    workoutsLast28,
    avgPerWeek4: workoutsLast28 / appConfig.stats.dashboard.averageWindowWeeks,
    volume30: Math.round(volume30),
    activeExercises30: codes30.size,
    lastDate: last,
    daysSinceLast: last ? t - toDay(last) : null,
    weekStreak: streak,
    perCategory30,
    recentDates: dates.slice(-3).reverse(),
  };
}
