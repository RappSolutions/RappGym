import { useEffect, useRef } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { useStopwatchDraft } from "@/hooks/use-stopwatch-draft";

export function formatStopwatch(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Tenths-of-a-second digit (display only; persisted values stay whole seconds). */
export function stopwatchTenths(ms: number) {
  return Math.floor((ms % 1000) / 100);
}

/** mm:ss stopwatch; reports whole elapsed seconds. Pause keeps accumulated time, reset returns 0. */
export function Stopwatch({ storageKey, onElapsed }: { storageKey: string; onElapsed: (seconds: number) => void }) {
  const { t } = useLanguage();
  const { ms, running, ready, toggle, reset } = useStopwatchDraft(storageKey);
  const cb = useRef(onElapsed);
  cb.current = onElapsed;
  useWakeLock(running);
  const secs = Math.floor(ms / 1000);
  useEffect(() => { if (ready) cb.current(secs); }, [secs, ready]);
  return (
    <div className="@container rounded-lg border px-3 py-2" data-testid="stopwatch">
      <div className="flex items-center gap-2">
      <span className="shrink-0 font-mono text-3xl font-bold tabular-nums" aria-live="off" data-testid="stopwatch-time">{formatStopwatch(ms)}<span className="hidden text-lg font-normal text-muted-foreground @min-[17rem]:inline" data-testid="stopwatch-tenths">.{stopwatchTenths(ms)}</span></span>
      <Button type="button" variant="outline" className="h-10 min-w-24 flex-1" disabled={!ready} onClick={toggle} aria-label={running ? t("stopwatch.stop") : t("stopwatch.start")}>{running ? <Pause /> : <Play />}</Button>
      <Button type="button" variant="outline" size="icon" className="size-10 shrink-0" onClick={reset} disabled={ms === 0} aria-label={t("stopwatch.reset")}><RotateCcw /></Button>
      </div>
    </div>
  );
}
