// Pure rules for editing a workout header (name + planned date).
export type WorkoutDetailsInput = { title: string; date?: string | null; completed: boolean };

/** Builds the workouts update; the date is plan data and is only changed on unfinished workouts. */
export function workoutDetailsPatch({ title, date, completed }: WorkoutDetailsInput): { title: string; scheduled_date?: string } | null {
  const name = title.trim();
  if (!name) return null;
  if (completed || !date) return { title: name };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { title: name, scheduled_date: date };
}
