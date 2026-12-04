/** Local drafts only: never write training facts from a ticking clock. */
export type StopwatchDraft = { acc: number; since: number | null; updatedAt: number };
export const STOPWATCH_TTL_MS = 24 * 60 * 60 * 1000;
export const STOPWATCH_CHANGED = "rappgym-stopwatch-changed";
const PREFIX = "rappgym-stopwatch:";

export function stopwatchKey(actorId: string, userId: string, workoutId: string, rowId: string, set: number) {
  return PREFIX + JSON.stringify([actorId, userId, workoutId, rowId, set]);
}

function parse(raw: string | null, now: number): StopwatchDraft | null {
  try {
    const d = JSON.parse(raw ?? "null") as StopwatchDraft | null;
    if (!d || !Number.isFinite(d.acc) || d.acc < 0 ||
      !(d.since === null || (Number.isFinite(d.since) && d.since >= 0)) ||
      !Number.isFinite(d.updatedAt) || now - d.updatedAt >= STOPWATCH_TTL_MS) return null;
    return d;
  } catch { return null; }
}

export function pruneStopwatchDrafts(now = Date.now()) {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key?.startsWith(PREFIX) && !parse(localStorage.getItem(key), now)) localStorage.removeItem(key);
    }
  } catch { /* Storage can be unavailable; the in-memory clock still works. */ }
}

export function readStopwatchDraft(key: string, now = Date.now()): StopwatchDraft | null {
  pruneStopwatchDrafts(now);
  try { return parse(localStorage.getItem(key), now); } catch { return null; }
}

export function stopwatchMilliseconds(draft: Pick<StopwatchDraft, "acc" | "since">, now = Date.now()) {
  return draft.acc + (draft.since === null ? 0 : Math.max(0, now - draft.since));
}

export function writeStopwatchDraft(key: string, draft: StopwatchDraft) {
  pruneStopwatchDrafts(draft.updatedAt);
  try { localStorage.setItem(key, JSON.stringify(draft)); } catch { /* In-memory fallback. */ }
}

/** Used only after successful confirmation, or explicit reset. */
export function clearStopwatchDraft(key: string) {
  try { localStorage.removeItem(key); } catch { /* In-memory fallback. */ }
  window.dispatchEvent(new CustomEvent(STOPWATCH_CHANGED, { detail: key }));
}