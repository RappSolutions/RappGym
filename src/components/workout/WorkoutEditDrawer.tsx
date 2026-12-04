import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { LogDatePicker } from "@/components/workout/LogDatePicker";
import { useLanguage } from "@/lib/i18n";
import { workoutDetailsPatch } from "@/lib/workout-details";

export type EditableWorkout = { id: string; title: string; date?: string | null; completed: boolean };

/** Shared name/date drawer for a workout header; the date field only appears for unfinished workouts with a date. */
export function WorkoutEditDrawer({ workout, onClose, readOnly }: { workout: EditableWorkout | null; onClose: () => void; readOnly?: boolean }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (workout) { setTitle(workout.title); setDate(workout.date ?? ""); } }, [workout?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const showDate = !!workout && !workout.completed && workout.date != null;
  const patch = workout ? workoutDetailsPatch({ title, date: showDate ? date : null, completed: workout.completed }) : null;
  async function save() {
    if (readOnly || !workout || !patch) return;
    setBusy(true);
    const { error } = await supabase.from("workouts").update(patch).eq("id", workout.id);
    setBusy(false);
    if (error) { toast.error(t("workoutEdit.couldNotSave")); return; }
    onClose();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["log"] }),
      queryClient.invalidateQueries({ queryKey: ["workout-suggestions"] }),
    ]);
  }
  return (
    <Drawer open={!!workout} onOpenChange={(o) => { if (!o && !busy) onClose(); }}>
      <DrawerContent>
        <div className="mx-auto w-full max-w-md space-y-3 px-4 pb-8">
          <DrawerHeader className="px-0"><DrawerTitle className="font-display text-2xl">{t("workoutEdit.title")}</DrawerTitle><DrawerDescription className="sr-only">{t("workoutEdit.title")}</DrawerDescription></DrawerHeader>
          <div className="space-y-1">
            <Label htmlFor="workout-edit-title">{t("common.name")}</Label>
            <Input id="workout-edit-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void save(); }} />
          </div>
          {showDate && <div className="space-y-1"><Label htmlFor="log-date">{t("common.date")}</Label><LogDatePicker value={date} onChange={setDate} /></div>}
          <Button className="w-full" disabled={readOnly || busy || !patch} onClick={() => void save()}>{t("common.save")}</Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
