import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { useWakeLock } from "@/hooks/use-wake-lock";

export function formatStopwatch(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** mm:ss stopwatch; reports whole elapsed seconds. Pause keeps accumulated time, reset returns 0. */
export function Stopwatch({ onElapsed }: { onElapsed: (seconds: number) => void }) {
  const { t } = useLanguage();
  const [acc, setAcc] = useState(0);
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const cb = useRef(onElapsed);
  cb.current = onElapsed;
  useWakeLock(since !== null);
  useEffect(() => {
    if (since === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [since]);
  const ms = acc + (since !== null ? Math.max(0, now - since) : 0);
  const secs = Math.floor(ms / 1000);
  useEffect(() => { cb.current(secs); }, [secs]);
  const toggle = () => {
    const n = Date.now();
    if (since === null) { setNow(n); setSince(n); }
    else { setAcc(acc + n - since); setSince(null); }
  };
  const reset = () => { setSince(null); setAcc(0); setNow(0); };
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2" data-testid="stopwatch">
      <span className="min-w-0 font-mono text-3xl font-bold tabular-nums" aria-live="off" data-testid="stopwatch-time">{formatStopwatch(ms)}</span>
      <div className="flex shrink-0 gap-1">
        <Button type="button" variant="outline" className="h-10 w-24 shrink-0" onClick={toggle} aria-label={since === null ? t("stopwatch.start") : t("stopwatch.stop")}>{since === null ? <Play /> : <Pause />}</Button>
        <Button type="button" variant="outline" size="icon" className="size-10" onClick={reset} disabled={ms === 0} aria-label={t("stopwatch.reset")}><RotateCcw /></Button>
      </div>
    </div>
  );
}
