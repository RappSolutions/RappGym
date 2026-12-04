import { useEffect, useRef, useState } from "react";
import { clearStopwatchDraft, pruneStopwatchDrafts, readStopwatchDraft, STOPWATCH_CHANGED, stopwatchMilliseconds, writeStopwatchDraft, type StopwatchDraft } from "@/lib/stopwatch-draft";

const empty = (): StopwatchDraft => ({ acc: 0, since: null, updatedAt: Date.now() });

export function useStopwatchDraft(storageKey: string) {
  const [draft, setDraft] = useState<StopwatchDraft>({ acc: 0, since: null, updatedAt: 0 });
  const [now, setNow] = useState(0);
  const [ready, setReady] = useState(false);
  const current = useRef(draft);
  useEffect(() => {
    const restored = readStopwatchDraft(storageKey) ?? empty();
    current.current = restored;
    setDraft(restored);
    setNow(Date.now());
    setReady(true);
    const reset = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== storageKey) return;
      const next = empty();
      current.current = next;
      setDraft(next);
      setNow(Date.now());
    };
    window.addEventListener(STOPWATCH_CHANGED, reset);
    const cleanup = window.setInterval(() => pruneStopwatchDrafts(), 60_000);
    return () => {
      window.removeEventListener(STOPWATCH_CHANGED, reset);
      window.clearInterval(cleanup);
    };
  }, [storageKey]);
  useEffect(() => {
    if (draft.since === null) return;
    const tick = () => setNow(Date.now());
    const interval = window.setInterval(tick, 100);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [draft.since]);
  const toggle = () => {
    const n = Date.now();
    const previous = current.current;
    const next: StopwatchDraft = previous.since === null
      ? { ...previous, since: n, updatedAt: n }
      : { acc: stopwatchMilliseconds(previous, n), since: null, updatedAt: n };
    // Persist synchronously on the action, not an effect or an unmount handler.
    writeStopwatchDraft(storageKey, next);
    current.current = next;
    setDraft(next);
    setNow(n);
  };
  return { ms: stopwatchMilliseconds(draft, now), running: draft.since !== null, ready, toggle, reset: () => clearStopwatchDraft(storageKey) };
}