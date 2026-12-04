import { appConfig } from "@/config";
import { useServerFn } from "@tanstack/react-start";
import { notifyWorkoutCompleted } from "@/lib/admin-notify.functions";
import { useUserView } from "@/lib/user-view";
import { confirmDialog } from "@/components/shared/ConfirmHost";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ExerciseImages } from "@/components/exercises/ExerciseImages";
import { InstructionText } from "@/components/exercises/InstructionText";
import { RatingPicker } from "@/components/exercises/RatingPicker";
import { ExercisePickList } from "@/components/exercises/ExercisePickList";
import { EffortRuler } from "@/components/workout/EffortRuler";
import { DEFAULT_EFFORT, effortPhrase, type Effort } from "@/lib/effort";
import { Minus, Plus, Check, ListOrdered, Trash2, Undo2, Settings, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useLanguage } from "@/lib/i18n";
import { exercisesQuery, lastByCode, logQuery, suggestionsQuery, todayISO } from "@/lib/gym";
import { gymEquipmentQuery, exercisesAtLocation } from "@/lib/exercise-locations";
import { adjustLoad, defaultPlannedSets, workoutSteps, PHASES, type Phase } from "@/lib/circuit";
import { addPlannedExercise, finishWorkout, applyPlacement, orderedRows, removePlannedRow } from "@/lib/workout-edit";
import { emptyRunnerState, parseRunnerState, lapMinutes, remainingLapMinutes, completedStepKeys, nextRunnerStep, getLapProgress, type RunnerState } from "@/lib/runner-state";
import { AdminExerciseEdit } from "@/components/exercises/AdminExerciseEdit";
import { repsUnit, secondsToUnit } from "@/lib/reps-unit";
import { Stopwatch } from "@/components/workout/Stopwatch";
import { clearStopwatchDraft, readStopwatchDraft, stopwatchKey, stopwatchMilliseconds } from "@/lib/stopwatch-draft";
import { SortablePlan } from "@/components/workout/SortablePlan";
import { FinishFlag } from "@/components/workout/FinishFlag";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Guided runner for one workout. Rows and completed sets are read live, so exercises can be added, reordered and removed mid-workout. */
export function CircuitRunner({ workoutId, onClose, onFinished }: { workoutId: string; onClose: () => void; onFinished?: (id: string) => void }) {
  const notifyCompleted = useServerFn(notifyWorkoutCompleted);
  const { t, localize } = useLanguage();
  const { readOnly, view } = useUserView();
  const qc = useQueryClient();
  const { data: allExercises = [] } = useQuery(exercisesQuery);
  const { data: log = [] } = useQuery(logQuery);
  const { data: suggestions = [], isLoading: suggestionsLoading } = useQuery(suggestionsQuery);
  const { data: links = [] } = useQuery(gymEquipmentQuery);
  const { data: workout, isError: workoutError } = useQuery({
    queryKey: ["workout", workoutId],
    queryFn: async () => {
      const { data, error } = await supabase.from("workouts").select("id,title,is_circuit,gym_id,is_spontaneous,started_at,completed_at").eq("id", workoutId).single();
      if (error) throw error;
      return data;
    },
  });
  const rows = useMemo(() => orderedRows(suggestions.filter((r) => r.workout_id === workoutId)), [suggestions, workoutId]);
  useEffect(() => { if (workoutError || workout?.completed_at) onClose(); }, [workoutError, workout?.completed_at]);
  const doneRows = useMemo(() => log.filter((e) => e.workout_id === workoutId), [log, workoutId]);
  const doneByCode = useMemo(() => { const m = new Map<string, number>(); for (const e of doneRows) m.set(e.code, (m.get(e.code) ?? 0) + Math.max(1, e.sets ?? 1)); return m; }, [doneRows]);
  const circuit = workout?.is_circuit ?? true;
  const allSteps = useMemo(() => workoutSteps(rows, circuit), [rows, circuit]);
  const doneKeys = useMemo(() => completedStepKeys(allSteps, doneRows), [allSteps, doneRows]);
  const [runtime, setRuntime] = useState<RunnerState>(emptyRunnerState);
  const [restored, setRestored] = useState(false);
  const [effort, setEffort] = useState<Effort>(DEFAULT_EFFORT);
  const storageKey = `rappgym-run:${view?.actorId}:${view?.userId}:${workoutId}`;
  useEffect(() => { setRuntime(parseRunnerState(sessionStorage.getItem(storageKey))); setRestored(true); }, [storageKey]);
  useEffect(() => { if (restored) sessionStorage.setItem(storageKey, JSON.stringify(runtime)); }, [runtime, restored, storageKey]);
  const steps = useMemo(() => allSteps.filter((s) => !doneKeys.has(`${s.row.id}:${s.set}`)), [allSteps, doneKeys]);
  const keyOf = (s: { row: { id: string }; set: number }) => `${s.row.id}:${s.set}`;
  const { cursor, fromIdx } = runtime;
  const setCursor = (cursor: string | null) => setRuntime((v) => ({ ...v, cursor, pause: null }));
  const remainingKeys = useMemo(() => new Set(steps.map(keyOf)), [steps]);
  const step = (cursor ? allSteps.find((s) => keyOf(s) === cursor) : undefined)
    ?? allSteps.find((s, i) => i > fromIdx && remainingKeys.has(keyOf(s))) ?? steps[0];
  const stepIdx = step ? allSteps.findIndex((s) => keyOf(s) === keyOf(step)) : -1;
  const jumpPhase = (ph: Phase) => {
    const inPhase = allSteps.filter((s) => s.phase === ph);
    const target = inPhase.find((s) => remainingKeys.has(keyOf(s))) ?? inPhase[0];
    setRuntime((v) => ({ ...v, cursor: target ? keyOf(target) : null, fromIdx: allSteps.findIndex((s) => s.phase === ph) - 1, pause: null }));
  };
  const total = allSteps.length;
  const doneCount = doneKeys.size;
  const laps = Math.max(0, ...allSteps.filter((s) => s.phase === (step?.phase ?? "main")).map((s) => s.lap));
  const phases = PHASES.filter((ph) => allSteps.some((s) => s.phase === ph));
  const phaseDone = (ph: Phase) => allSteps.filter((s) => s.phase === ph).every((s) => doneKeys.has(keyOf(s)));
  const last = useMemo(() => lastByCode(log), [log]);
  const loads = useMemo(() => new Map(runtime.loads), [runtime.loads]);
  const reps = useMemo(() => new Map(runtime.reps), [runtime.reps]);
  const [busy, setBusy] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState<string | null>(null);
  const catOf = (code: string) => allExercises.find((e) => e.code === code)?.category_color;
  const pickable = exercisesAtLocation(allExercises.filter((e) => e.is_active), links, workout?.gym_id ?? null);
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["log"] }), qc.invalidateQueries({ queryKey: ["workout-suggestions"] })]);
  const starting = useRef(false);
  useEffect(() => {
    if (!workout || readOnly || starting.current || workout.started_at || workout.completed_at || doneRows.length) return;
    starting.current = true;
    void supabase.from("workouts").update({ started_at: new Date().toISOString() }).eq("id", workoutId).is("started_at", null)
      .then(({ error }) => { if (error) toast.error(t("common.couldNotSaveTryAgain")); else void qc.invalidateQueries({ queryKey: ["workout", workoutId] }); });
  }, [workout, readOnly, doneRows.length, workoutId, qc, t]);
  const activeLapKey = step ? `${step.phase}:${step.lap}` : null;
  useEffect(() => {
    if (!restored || !activeLapKey || runtime.pause || !workout || runtime.lapKey === activeLapKey) return;
    setRuntime((v) => ({ ...v, lapKey: activeLapKey, lapStartedAt: v.lapKey === null && doneRows.length === 0 ? (workout.started_at ? Date.parse(workout.started_at) : Date.now()) : Date.now(), durations: v.lapKey?.split(":")[0] === step?.phase ? v.durations : [] }));
  }, [activeLapKey, restored, runtime.pause, runtime.lapKey, workout, doneRows.length, step?.phase]);
  const activeBlip = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { activeBlip.current?.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" }); }, [cursor, stepIdx]);

  async function close(finished: boolean) {
    if (readOnly) { onClose(); return; }
    if (finished) {
      await finishWorkout(workoutId, true);
      void notifyCompleted().catch(() => undefined);
      sessionStorage.removeItem(storageKey);
    }
    await Promise.all([refresh(), qc.invalidateQueries({ queryKey: ["accepted-ai-workouts"] })]);
    if (finished) onFinished?.(workoutId);
    onClose();
  }
  const endWorkout = () => run(async () => {
    if (doneCount < total || !doneRows.length) {
      if (!await confirmDialog(t("circuitRunner.endConfirm"))) return;
    }
    if (doneRows.length) await close(true);
    else { await finishWorkout(workoutId, false); sessionStorage.removeItem(storageKey); await refresh(); onClose(); }
  });

  const r = step?.row;
  const clockKey = stopwatchKey(view?.actorId ?? "", view?.userId ?? "", workoutId, r?.id ?? "", step?.set ?? 1);
  const load = r ? loads.get(r.id) ?? doneRows.find((e) => e.code === r.code)?.load ?? r.load ?? "" : "";
  const setLoad = (load: string) => r && setRuntime((v) => ({ ...v, loads: [...new Map(v.loads).set(r.id, load)] }));
  const rep = r ? reps.get(r.id) ?? r.reps ?? 10 : 10;
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => { setElapsed(0); }, [clockKey]);
  const timed = elapsed > 0;
  const setRep = (rep: number) => r && setRuntime((v) => ({ ...v, reps: [...new Map(v.reps).set(r.id, Math.max(0, rep))] }));

  async function run(fn: () => Promise<unknown>) {
    if (readOnly || busy) return;
    setBusy(true);
    try { await fn(); } catch { toast.error(t("common.couldNotSaveTryAgain")); } finally { setBusy(false); }
  }

  const logStep = () => run(async () => {
    if (!step || !r || doneKeys.has(keyOf(step))) return;
    const endedAt = Date.now();
    const clock = readStopwatchDraft(clockKey, endedAt);
    const seconds = clock ? Math.floor(stopwatchMilliseconds(clock, endedAt) / 1000) : elapsed;
    const { error } = await supabase.from("log_entries").insert({ code: r.code, exercise_id: r.exercise_id, sets: 1, reps: seconds > 0 ? secondsToUnit(seconds, repsUnit(rawEx)) : rep, load, date: todayISO(), gym_id: r.gym_id, status: "completed", workout_id: workoutId, phase: step.phase, lap: circuit ? step.lap : null, set_number: step.set, note: step.set === 1 ? r.note : null, effort });
    if (error) throw error;
    clearStopwatchDraft(clockKey);
    setEffort(DEFAULT_EFFORT);
    setElapsed(0);
    const result = nextRunnerStep(allSteps, step, new Set([...doneKeys, keyOf(step)]), circuit);
    const minutes = lapMinutes(runtime.lapStartedAt, endedAt);
    await refresh();
    setRuntime((v) => ({ ...v, cursor: result.next ? keyOf(result.next) : null, fromIdx: stepIdx, skipped: [],
      pause: circuit && result.lapComplete && !result.complete ? { phase: step.phase, lap: step.lap, endedAt, minutes } : null,
      durations: circuit && result.lapComplete && minutes !== null ? [...v.durations, minutes] : v.durations }));
  });

  const undo = () => run(async () => {
    const latest = [...doneRows].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    if (!latest) return;
    if (!await confirmDialog(t("circuitRunner.undoLastSet", { code: latest.code }))) return;
    const { error } = await supabase.from("log_entries").delete().eq("id", latest.id).eq("status", "completed");
    if (error) throw error;
    setRuntime((v) => ({ ...v, cursor: null, fromIdx: -1, pause: null }));
    await refresh();
  });

  const stepEntry = step ? doneRows.find((e) => e.code === step.row.code && e.phase === step.phase && e.set_number === step.set && (!circuit || e.lap === null || e.lap === step.lap)) : undefined;
  const undoStep = () => run(async () => {
    if (!stepEntry || !await confirmDialog(t("circuitRunner.undoLastSet", { code: stepEntry.code }))) return;
    const { error } = await supabase.from("log_entries").delete().eq("id", stepEntry.id).eq("status", "completed");
    if (error) throw error;
    await refresh();
  });

  const saveTitle = () => {
    const v = title?.trim();
    setTitle(null);
    if (!v || v === workout?.title) return;
    void run(async () => { const { error } = await supabase.from("workouts").update({ title: v }).eq("id", workoutId); if (error) throw error; await qc.invalidateQueries({ queryKey: ["workout", workoutId] }); await refresh(); toast.success(t("circuitRunner.nameSaved")); });
  };

  const rawEx = r ? allExercises.find((e) => e.code === r.code) : undefined;
  const ex = rawEx ? localize(rawEx) : undefined;
  const nameByCode = useMemo(() => { const m = new Map<string, string>(); for (const e of allExercises) m.set(e.code, localize(e).name); return m; }, [allExercises, localize]);
  const lapNos = [...new Set(allSteps.filter((s) => s.phase === step?.phase).map((s) => s.lap))];
  const visibleSteps = allSteps.filter((s) => s.phase === step?.phase && (!circuit || s.lap === step.lap));
  const complete = total > 0 && allSteps.every((s) => doneKeys.has(keyOf(s))) && !cursor && !adding;
  const pause = !complete && runtime.pause && allSteps.filter((s) => s.phase === runtime.pause?.phase && s.lap === runtime.pause?.lap).every((s) => doneKeys.has(keyOf(s))) ? runtime.pause : null;
  const effortPhrases = t("effort.fun", { returnObjects: true }) as Record<Effort, string[]>;
  const effortButtonText = effortPhrase(step ? keyOf(step) : workoutId, effort, effortPhrases[effort], t(`effort.l${effort}`));
  const pausedLaps = Math.max(1, ...allSteps.filter((s) => s.phase === pause?.phase).map((s) => s.lap));
  const estimate = pause ? remainingLapMinutes(runtime.durations, pausedLaps - pause.lap, workout?.is_spontaneous ?? false) : null;
  function continueLap() {
    setRuntime((v) => ({ ...v, pause: null, lapStartedAt: Date.now(), lapKey: activeLapKey, durations: pause?.phase === step?.phase ? v.durations : [] }));
  }
  const showExercisePicker = adding || (workout?.is_spontaneous === true && !suggestionsLoading && rows.length === 0);
  const phaseRows = rows.filter((row) => (row.phase ?? "main") === (step?.phase ?? "main"));
  const rowSets = step ? allSteps.filter((s) => s.row.id === step.row.id) : [];
  const progressMenu = circuit ? (lapNos.length > 1 ? <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-xs" aria-label={t("circuitRunner.laps")}>
        {t("circuitRunner.lap", { v0: step?.lap ?? 1, laps })}<ChevronDown className="size-3.5" aria-hidden />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {lapNos.map((lap) => {
        const progress = getLapProgress(allSteps, doneKeys, step?.phase ?? "main", lap);
        const suffix = progress.status === "completed" ? " ✓" : progress.status === "partial" ? ` (${progress.done}/${progress.total})` : "";
        return <DropdownMenuItem key={lap} onSelect={() => { const first = allSteps.find((s) => s.phase === step?.phase && s.lap === lap); if (first) setCursor(keyOf(first)); }}>
          {t("circuitRunner.lap", { v0: lap, laps })}{suffix}
        </DropdownMenuItem>;
      })}
    </DropdownMenuContent>
  </DropdownMenu> : null) : (step && rowSets.length > 1 ? <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="outline" size="sm" className="h-8 shrink-0 gap-1 px-2 text-xs" aria-label={t("circuitRunner.setsMenu")}>
        {t("circuitRunner.setOf", { v0: step.set, sets: rowSets.length })}<ChevronDown className="size-3.5" aria-hidden />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {rowSets.map((s) => <DropdownMenuItem key={keyOf(s)} onSelect={() => setCursor(keyOf(s))}>
        {t("circuitRunner.setOf", { v0: s.set, sets: rowSets.length })}{doneKeys.has(keyOf(s)) ? " ✓" : ""}
      </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu> : null);
  if (!restored) return null;
  return (
    <Drawer open onOpenChange={(o) => { if (!o) void close(false); }}>
      <DrawerContent>
        <div className="mx-auto max-h-[85vh] w-full max-w-md space-y-3 overflow-y-auto px-4 pb-8 phone-landscape:max-h-[92dvh] phone-landscape:max-w-none phone-landscape:px-6">
          <DrawerHeader className="space-y-2 px-0">
            <div className="flex items-center gap-1"><Input disabled={readOnly} aria-label={t("circuitRunner.workoutName")} value={title ?? workout?.title ?? ""} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} className="h-9 flex-1 border-transparent px-1 text-sm font-semibold shadow-none" />
              {phases.length <= 1 && progressMenu}
              <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="size-9 shrink-0" aria-label={t("circuitRunner.settings")} title={t("circuitRunner.settings")}><Settings className="size-4" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel className="flex items-center justify-between gap-3 font-normal"><span>{t("common.runAsCircuit")}</span><Switch checked={circuit} disabled={readOnly || busy} onCheckedChange={(value) => void run(async () => { const { error } = await supabase.from("workouts").update({ is_circuit: value }).eq("id", workoutId); if (error) throw error; await qc.invalidateQueries({ queryKey: ["workout", workoutId] }); })} /></DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setListOpen((v) => !v)}><ListOrdered className="size-4" />{t("circuitRunner.exercisesInWorkout")}</DropdownMenuItem>
                  <DropdownMenuItem disabled={readOnly} onSelect={() => setAdding((v) => !v)}><Plus className="size-4" />{t("common.addExercise")}</DropdownMenuItem>
                  {doneRows.length > 0 && <DropdownMenuItem disabled={readOnly || busy} onSelect={() => void undo()}><Undo2 className="size-4" />{t("circuitRunner.undoLastSet2")}</DropdownMenuItem>}
                </DropdownMenuContent></DropdownMenu>
              <Button variant="ghost" size="icon" className="size-9 shrink-0" disabled={readOnly || busy} aria-label={t("circuitRunner.endWorkout")} title={t("circuitRunner.endWorkout")} onClick={() => void endWorkout()}><FinishFlag className="size-5" /></Button></div>
            <DrawerTitle className="sr-only">{workout?.title ?? t("circuitRunner.workoutName")}</DrawerTitle>
            <DrawerDescription className="sr-only">{`${doneCount}/${total}`}</DrawerDescription>
            {phases.length > 1 && <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1 text-xs" aria-label={t("phase.phases")}>
                {phases.map((ph) => <Button key={ph} variant={step?.phase === ph ? "secondary" : "ghost"} size="sm" className="px-2" aria-pressed={step?.phase === ph} onClick={() => jumpPhase(ph)}>{phaseDone(ph) && step?.phase !== ph ? "✓ " : ""}{t(`phase.${ph}`)}</Button>)}
              </div>
              {progressMenu}
            </div>}
            {total > 0 && <div className="flex gap-1.5 overflow-x-auto px-1.5 py-1.5" aria-label={t("circuitRunner.exercisesInWorkout")}>
              {circuit ? visibleSteps.map((s) => {
                const isDone = doneKeys.has(keyOf(s));
                const isCurrent = step && keyOf(s) === keyOf(step);
                const name = nameByCode.get(s.row.code) ?? s.row.code;
                return <Button variant="outline" size="sm" ref={isCurrent ? activeBlip : undefined} key={keyOf(s)} aria-label={`${name} · ${s.row.code} · ${s.lap}`} aria-current={isCurrent ? "step" : undefined} title={`${s.row.code} · ${name}`} onClick={() => setCursor(keyOf(s))} data-category={catOf(s.row.code)} className={`category-theme relative min-w-10 shrink-0 border-category-ink bg-category-fill px-2 text-category-on-fill ${isCurrent ? "ring-2 ring-foreground" : isDone ? "" : "opacity-60"}`}>{s.row.code}{isDone ? <Check aria-hidden className="absolute -right-1 -top-1 size-3.5 rounded-full bg-background p-0.5 text-foreground" /> : null}</Button>;
              }) : phaseRows.map((row) => {
                const own = allSteps.filter((s) => s.row.id === row.id);
                const doneN = own.filter((s) => doneKeys.has(keyOf(s))).length;
                const isCurrent = step?.row.id === row.id;
                const name = nameByCode.get(row.code) ?? row.code;
                const target = own.find((s) => !doneKeys.has(keyOf(s))) ?? own[0];
                return <Button variant="outline" size="sm" ref={isCurrent ? activeBlip : undefined} key={row.id} aria-label={`${name} · ${row.code} · ${doneN}/${own.length}`} aria-current={isCurrent ? "step" : undefined} title={`${row.code} · ${name} · ${doneN}/${own.length}`} onClick={() => target && setCursor(keyOf(target))} data-category={catOf(row.code)} className={`category-theme relative min-w-10 shrink-0 border-category-ink bg-category-fill px-2 text-category-on-fill ${isCurrent ? "ring-2 ring-foreground" : doneN > 0 ? "" : "opacity-60"}`}>{row.code}
                  {doneN > 0 && doneN === own.length ? <Check aria-hidden data-testid="blip-done" className="absolute -right-1 -top-1 size-3.5 rounded-full bg-background p-0.5 text-foreground" />
                    : doneN > 0 ? <span aria-hidden data-testid="blip-partial" className="absolute -right-1 -top-1 flex size-3.5 items-center justify-center rounded-full bg-background"><span className="size-2.5 rounded-full border border-foreground" style={{ background: `conic-gradient(currentColor ${(doneN / own.length) * 360}deg, transparent 0)` }} /></span> : null}
                </Button>;
              })}
            </div>}
          </DrawerHeader>

          {showExercisePicker && <ExercisePickList exercises={pickable} disabled={readOnly || busy} spontaneous={workout?.is_spontaneous ?? false} title={t(workout?.is_spontaneous ? (rows.length === 0 ? "circuitRunner.chooseFirstExercise" : "circuitRunner.addNextExercise") : "common.addExercise")} onPick={(e, ph) => void run(async () => { await addPlannedExercise(workoutId, e.code, rows, workout?.gym_id ?? null, last.get(e.code)?.load ?? "", defaultPlannedSets({ spontaneous: workout?.is_spontaneous ?? false, circuit, laps, phase: ph }), last.get(e.code)?.reps ?? 10, ph); await refresh(); if (workout?.is_spontaneous) setRuntime((v) => ({ ...v, pause: null, cursor: null, fromIdx: -1 })); setAdding(false); toast.success(`${e.code} ${t("circuitRunner.added")}`); })} />}

          {listOpen && rows.length > 0 && <div className="rounded-md border text-sm">
            <div className="flex items-center justify-between border-b px-2 py-1"><span className="text-xs font-semibold text-muted-foreground">{t("circuitRunner.exercisesInWorkout")}</span><Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setListOpen(false)}><Check className="size-3.5" />{t("common.doneSorting")}</Button></div>
            <SortablePlan rows={rows} disabled={readOnly || busy} onPlace={(u) => void run(async () => { await applyPlacement(u); await refresh(); })}
              renderHeader={(p, empty) => <p className={`border-b bg-muted/50 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground ${empty ? "opacity-50" : ""}`}>{t(`phase.${p}`)}</p>}
              renderRow={(row, handle) => { const doneSets = doneByCode.get(row.code) ?? 0;
              return <div data-category={catOf(row.code)} className="category-theme flex items-center gap-2 border-l-4 border-category-fill py-1 pl-0 pr-1">{handle}
                <span className="w-10 font-bold text-category-ink">{row.code}</span>
                <span className="flex-1 truncate">{localize(allExercises.find((e) => e.code === row.code) ?? { code: row.code, name: row.code } as never).name}</span>
                <span className="tabular-nums text-xs text-muted-foreground">{Math.min(doneSets, row.sets)}/{row.sets}</span>
                <Button variant="ghost" size="icon" className="size-8 text-destructive" disabled={readOnly || busy} aria-label={t("common.remove")} onClick={async () => { if (await confirmDialog(t("circuitRunner.removeFromTheWorkoutLogged", { code: row.code }))) void run(async () => { await removePlannedRow(row.id); await refresh(); }); }}><Trash2 className="size-4" /></Button>
              </div>; }} />
          </div>}

          {pause && <section className="space-y-3 border-y py-6 text-center" aria-live="polite">
            <Check className="mx-auto size-9 text-primary" />
            <h2 className="text-2xl font-bold">{workout?.is_spontaneous ? t("circuitRunner.currentDone") : t("circuitRunner.lapDone", { lap: pause.lap, laps: pausedLaps })}</h2>
            {pause.minutes !== null && <p>{t("circuitRunner.lapTime", { minutes: Math.max(1, Math.round(pause.minutes)) })}</p>}
            {estimate !== null && <p className="text-sm text-muted-foreground">{t("circuitRunner.remainingTime", { minutes: estimate, phase: t(`phase.${pause.phase}`) })}</p>}
            {workout?.is_spontaneous ? <div className="grid gap-2">
              <Button disabled={readOnly || busy || adding} onClick={() => { setListOpen(false); setAdding(true); }}><Plus className="size-4" />{t("circuitRunner.addNextExercise")}</Button>
              {step && <Button variant="outline" onClick={continueLap}>{step.phase === pause.phase ? t("circuitRunner.nextLap", { lap: step.lap }) : t("circuitRunner.nextPhase", { phase: t(`phase.${step.phase}`) })}</Button>}
              <Button variant={step ? "ghost" : "outline"} disabled={readOnly || busy} onClick={() => void endWorkout()}><FinishFlag className="size-4" />{t("circuitRunner.endWorkout")}</Button>
            </div> : step && <Button onClick={continueLap}>{step.phase === pause.phase ? t("circuitRunner.nextLap", { lap: step.lap }) : t("circuitRunner.nextPhase", { phase: t(`phase.${step.phase}`) })}</Button>}
          </section>}
          {r && !pause && <div className="space-y-3">
            <div className="space-y-3"><div><p className="flex items-center gap-1 font-bold text-primary">{r.code}<AdminExerciseEdit exercise={rawEx} /></p><p className="flex items-start justify-between gap-2 text-xl font-bold"><span className="min-w-0">{ex?.name ?? r.code}</span>{rawEx && <RatingPicker exerciseId={rawEx.id} />}</p>{r.note && <p className="text-sm text-muted-foreground">{r.note}</p>}</div>
            {ex && <ExerciseImages exercise={ex} wide />}
            {ex?.instructions && <InstructionText text={ex.instructions} className="text-sm" />}
            </div><div className="space-y-3">
            <fieldset disabled={readOnly} className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><p className="text-sm font-medium">{t("common.weightKg")}</p>
                <div className="flex items-center gap-1"><Button variant="outline" size="icon" className="size-10 shrink-0" aria-label="-5 kg" onClick={() => setLoad(adjustLoad(load, -appConfig.workout.loadStepKg))}><Minus /></Button><Input inputMode="decimal" value={load} onChange={(e) => setLoad(e.target.value)} className="h-10 min-w-0 px-1 text-center text-lg font-bold" /><Button variant="outline" size="icon" className="size-10 shrink-0" aria-label="+5 kg" onClick={() => setLoad(adjustLoad(load, appConfig.workout.loadStepKg))}><Plus /></Button></div></div>
              <div className="space-y-1"><p className="text-sm font-medium">{t(`repsUnitLong.${repsUnit(rawEx)}`)}</p>
                <div className="flex items-center gap-1"><Button variant="outline" size="icon" className="size-10 shrink-0" aria-label="-1" disabled={timed} onClick={() => setRep(rep - appConfig.workout.repStep)}><Minus /></Button><Input inputMode="numeric" aria-label={t(`repsUnitLong.${repsUnit(rawEx)}`)} readOnly={timed} value={rep} onChange={(e) => setRep(Number(e.target.value) || 0)} className="h-10 min-w-0 px-1 text-center text-lg font-bold" /><Button variant="outline" size="icon" className="size-10 shrink-0" aria-label="+1" disabled={timed} onClick={() => setRep(rep + appConfig.workout.repStep)}><Plus /></Button></div></div>
            </fieldset>
            {repsUnit(rawEx) !== "reps" && !(step && doneKeys.has(keyOf(step))) && <Stopwatch key={clockKey} storageKey={clockKey} onElapsed={setElapsed} />}
            {step && doneKeys.has(keyOf(step)) ? <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
              <Check className="size-5 text-primary" /><span className="flex-1 font-semibold">{t("circuitRunner.doneResult", { reps: stepEntry?.reps ?? "", load: stepEntry?.load ? ` @ ${stepEntry.load} kg` : "" })}</span>
              {stepEntry && <Button variant="outline" size="sm" disabled={readOnly || busy} onClick={() => void undoStep()}><Undo2 className="size-4" />{t("circuitRunner.undoSet")}</Button>}
            </div> : <div className="space-y-2"><EffortRuler value={effort} onChange={setEffort} disabled={readOnly || busy} />
              <Button className="h-12 w-full min-w-0 whitespace-normal text-base leading-tight" disabled={readOnly || busy} onClick={() => void logStep()}><Check /><span>{t("circuitRunner.done")} – {effortButtonText}</span></Button>
            </div>}
          </div></div>}
          {complete && <section className="space-y-4 border-y py-8 text-center" aria-live="polite">
            <FinishFlag className="mx-auto size-12 text-primary" />
            <h2 className="text-2xl font-bold">{t("circuitRunner.workoutComplete")}</h2>
            <p className="text-sm text-muted-foreground">{t("circuitRunner.workoutCompleteSets", { count: doneRows.length })}</p>
            <Button className="h-14 w-full text-lg" disabled={readOnly || busy} onClick={() => void endWorkout()}><FinishFlag className="size-5" />{t("circuitRunner.finishWorkout")}</Button>
            <Button variant="ghost" size="sm" disabled={readOnly || busy} onClick={() => { setListOpen(false); setAdding(true); }}><Plus className="size-4" />{t("circuitRunner.addAnotherExercise")}</Button>
          </section>}
          {!r && !complete && total > 0 && <p className="text-sm text-muted-foreground">{t("circuitRunner.allSetsDoneAddThe")}</p>}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
